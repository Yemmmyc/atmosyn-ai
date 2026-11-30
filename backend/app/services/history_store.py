"""Modular local SQLite persistence layer for ATMOSYN historical model records.

Uses Python standard-library `sqlite3` only (zero external database dependencies).
Stores records under `backend/data/atmosyn_history.db` (configurable via ATMOSYN_HISTORY_DB_PATH).

Design & Integrity Rules:
- Uniqueness key: (location_id, timestamp_utc, model_domain).
- Preserves UTC timestamp, original local timestamp, timezone, all 6 variables (with NULL preserved),
  source, retrieval_time, and classification ('historical_model').
- Deterministic connection lifecycle: `_open_connection()` always closes connections in `finally`;
  `_transaction()` commits on clean exit, rolls back on exception, and always closes.
- WAL mode (`PRAGMA journal_mode=WAL`, `PRAGMA synchronous=NORMAL`) is enabled once during
  controlled initialization with safe fallback if unsupported; `PRAGMA busy_timeout = 5000`
  is applied on every connection.
- Bounded per-path initialization striping prevents concurrent initialization races and avoids
  unnecessary repeated DDL without serializing ordinary reads/writes behind a global lock.
"""

from __future__ import annotations

import contextlib
import math
import sqlite3
import threading
from collections.abc import Iterable, Iterator, Sequence
from pathlib import Path
from typing import TYPE_CHECKING, Any, Protocol

import httpx

from app.core.logging_config import get_logger
from app.schemas.history import HistoricalHourlyRecord

if TYPE_CHECKING:
    from app.core.config import Settings

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
logger = get_logger(__name__)

DEFAULT_SQLITE_TIMEOUT_SECONDS: float = 5.0
DEFAULT_SQLITE_BUSY_TIMEOUT_MS: int = 5000
DEFAULT_TURSO_TIMEOUT_SECONDS: float = 8.0
TURSO_UPSERT_BATCH_SIZE: int = 50

# Bounded process-level initialization coordination:
# - `_INIT_STATE_LOCK` protects only the fast `_INITIALIZED_DB_PATHS` and `_INITIALIZED_TURSO_URLS` set check/update.
# - `_INIT_STRIPES` is a fixed 16-lock stripe table (never grows unboundedly, never replaced)
#   used strictly during first-time / post-deletion schema initialization, never for normal
#   reads or writes.
_INIT_STATE_LOCK = threading.Lock()
_INITIALIZED_DB_PATHS: set[Path] = set()
_INITIALIZED_TURSO_URLS: set[str] = set()
_INIT_STRIPES: tuple[threading.Lock, ...] = tuple(threading.Lock() for _ in range(16))


class HistoryStoreProtocol(Protocol):
    """Unified interface implemented by both local SQLiteHistoryStore and remote TursoHistoryStore."""

    def initialize(self) -> None: ...

    def check_health(self) -> bool: ...

    def upsert_records(
        self,
        location_id: str,
        records: Iterable[HistoricalHourlyRecord],
    ) -> int: ...

    def get_records(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> list[HistoricalHourlyRecord]: ...

    def get_latest_retrieval_time(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> str | None: ...


def _get_init_stripe(db_path: Path) -> threading.Lock:
    """Return the bounded stripe lock for initializing `db_path`."""
    return _INIT_STRIPES[hash(db_path) % len(_INIT_STRIPES)]


class HistoryStoreError(Exception):
    """Structured exception raised when SQLite historical persistence fails."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class SQLiteHistoryStore:
    """Lightweight SQLite store for persisted historical atmospheric model records."""

    def __init__(
        self,
        db_path: str | Path,
        *,
        busy_timeout_ms: int = DEFAULT_SQLITE_BUSY_TIMEOUT_MS,
    ) -> None:
        raw_path = Path(db_path)
        resolved = raw_path if raw_path.is_absolute() else (_BACKEND_ROOT / raw_path)
        self.db_path: Path = resolved.resolve()
        self.busy_timeout_ms: int = max(0, int(busy_timeout_ms))
        self._initialized = False

    def _connect(self) -> sqlite3.Connection:
        """Open a per-operation SQLite connection with row factory and explicit busy_timeout."""
        conn = sqlite3.connect(
            str(self.db_path),
            timeout=DEFAULT_SQLITE_TIMEOUT_SECONDS,
        )
        try:
            conn.row_factory = sqlite3.Row
            conn.execute(f"PRAGMA busy_timeout = {self.busy_timeout_ms}")
            return conn
        except Exception:
            conn.close()
            raise

    @contextlib.contextmanager
    def _open_connection(self) -> Iterator[sqlite3.Connection]:
        """Yield a SQLite connection and deterministically close it on exit or exception."""
        conn = self._connect()
        try:
            yield conn
        finally:
            conn.close()

    @contextlib.contextmanager
    def _transaction(self) -> Iterator[sqlite3.Connection]:
        """Yield a SQLite connection inside an atomic transaction and always close it."""
        with self._open_connection() as conn:
            try:
                yield conn
                conn.commit()
            except BaseException:
                try:
                    conn.rollback()
                except sqlite3.Error:
                    pass
                raise

    def _enable_wal_mode(self, conn: sqlite3.Connection) -> bool:
        """Attempt to enable WAL mode and NORMAL synchronous level during initialization."""
        try:
            row = conn.execute("PRAGMA journal_mode = WAL").fetchone()
            observed_mode = (
                str(row[0]).strip().lower()
                if row is not None and row[0] is not None
                else ""
            )
            if observed_mode != "wal":
                logger.warning(
                    "history_store_wal_unexpected_mode observed_mode=%s",
                    observed_mode or "unknown",
                )
                return False
            conn.execute("PRAGMA synchronous = NORMAL")
            return True
        except sqlite3.Error as exc:
            logger.warning(
                "history_store_wal_activation_failed exc_type=%s",
                type(exc).__name__,
            )
            return False

    def initialize(self) -> None:
        """Create parent directory, enable WAL when supported, and ensure schema/indexes exist."""
        stripe = _get_init_stripe(self.db_path)
        with stripe:
            with _INIT_STATE_LOCK:
                if self.db_path in _INITIALIZED_DB_PATHS and self.db_path.exists():
                    self._initialized = True
                    return
                _INITIALIZED_DB_PATHS.discard(self.db_path)

            try:
                self.db_path.parent.mkdir(parents=True, exist_ok=True)
                with self._open_connection() as conn:
                    self._enable_wal_mode(conn)
                    try:
                        conn.execute(
                            """
                            CREATE TABLE IF NOT EXISTS historical_air_quality (
                                location_id TEXT NOT NULL,
                                timestamp_utc TEXT NOT NULL,
                                model_domain TEXT NOT NULL,
                                local_time TEXT NOT NULL,
                                timezone TEXT NOT NULL,
                                us_aqi INTEGER,
                                pm2_5 REAL,
                                pm10 REAL,
                                no2 REAL,
                                o3 REAL,
                                so2 REAL,
                                source TEXT NOT NULL,
                                retrieval_time TEXT NOT NULL,
                                classification TEXT NOT NULL DEFAULT 'historical_model',
                                PRIMARY KEY (location_id, timestamp_utc, model_domain)
                            )
                            """
                        )
                        conn.execute(
                            """
                            CREATE INDEX IF NOT EXISTS idx_hist_aq_loc_ts
                            ON historical_air_quality (location_id, model_domain, timestamp_utc)
                            """
                        )
                        conn.execute(
                            """
                            CREATE INDEX IF NOT EXISTS idx_hist_aq_loc_local
                            ON historical_air_quality (location_id, model_domain, local_time)
                            """
                        )
                        conn.commit()
                    except BaseException:
                        try:
                            conn.rollback()
                        except sqlite3.Error:
                            pass
                        raise

                with _INIT_STATE_LOCK:
                    _INITIALIZED_DB_PATHS.add(self.db_path)
                self._initialized = True
            except (OSError, sqlite3.Error) as exc:
                logger.error(
                    "history_store_init_failed exc_type=%s",
                    type(exc).__name__,
                )
                raise HistoryStoreError(
                    f"Failed to initialize historical SQLite store: {type(exc).__name__}"
                ) from exc

    def check_health(self) -> bool:
        """Verify local SQLite store reachability without mutating data or leaking connections."""
        try:
            if self.db_path.exists():
                with self._open_connection() as conn:
                    conn.execute("SELECT 1").fetchone()
                return True

            # Avoid creating directories or an empty DB file during a read-only health check.
            if self.db_path.parent.exists() and not self.db_path.parent.is_dir():
                logger.warning(
                    "history_store_health_check_failed exc_type=NotADirectoryError"
                )
                return False

            with contextlib.closing(
                sqlite3.connect(":memory:", timeout=DEFAULT_SQLITE_TIMEOUT_SECONDS)
            ) as conn:
                conn.execute("SELECT 1").fetchone()
            return True
        except (OSError, sqlite3.Error) as exc:
            logger.warning(
                "history_store_health_check_failed exc_type=%s",
                type(exc).__name__,
            )
            return False

    def _ensure_initialized(self) -> None:
        if self._initialized and self.db_path.exists():
            return
        with _INIT_STATE_LOCK:
            if self.db_path in _INITIALIZED_DB_PATHS and self.db_path.exists():
                self._initialized = True
                return
        self.initialize()

    def upsert_records(
        self,
        location_id: str,
        records: Iterable[HistoricalHourlyRecord],
    ) -> int:
        """Insert or update historical hourly records using (location_id, timestamp_utc, model_domain)."""
        self._ensure_initialized()
        rows = [
            (
                location_id,
                rec.timestamp_utc,
                rec.model_domain,
                rec.local_time,
                rec.timezone,
                rec.us_aqi,
                rec.pm2_5,
                rec.pm10,
                rec.no2,
                rec.o3,
                rec.so2,
                rec.source,
                rec.retrieval_time,
                rec.classification,
            )
            for rec in records
        ]
        if not rows:
            return 0

        try:
            with self._transaction() as conn:
                conn.executemany(
                    """
                    INSERT INTO historical_air_quality (
                        location_id,
                        timestamp_utc,
                        model_domain,
                        local_time,
                        timezone,
                        us_aqi,
                        pm2_5,
                        pm10,
                        no2,
                        o3,
                        so2,
                        source,
                        retrieval_time,
                        classification
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(location_id, timestamp_utc, model_domain) DO UPDATE SET
                        local_time = excluded.local_time,
                        timezone = excluded.timezone,
                        us_aqi = excluded.us_aqi,
                        pm2_5 = excluded.pm2_5,
                        pm10 = excluded.pm10,
                        no2 = excluded.no2,
                        o3 = excluded.o3,
                        so2 = excluded.so2,
                        source = excluded.source,
                        retrieval_time = excluded.retrieval_time,
                        classification = excluded.classification
                    """,
                    rows,
                )
            return len(rows)
        except sqlite3.Error as exc:
            raise HistoryStoreError(
                f"Failed to upsert historical records into SQLite: {type(exc).__name__}"
            ) from exc

    def get_records(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> list[HistoricalHourlyRecord]:
        """Retrieve persisted historical records for a location within [start_utc, end_utc] inclusive."""
        self._ensure_initialized()
        try:
            with self._open_connection() as conn:
                cursor = conn.execute(
                    """
                    SELECT
                        timestamp_utc,
                        local_time,
                        timezone,
                        us_aqi,
                        pm2_5,
                        pm10,
                        no2,
                        o3,
                        so2,
                        source,
                        model_domain,
                        retrieval_time,
                        classification
                    FROM historical_air_quality
                    WHERE location_id = ?
                      AND model_domain = ?
                      AND timestamp_utc >= ?
                      AND timestamp_utc <= ?
                    ORDER BY timestamp_utc ASC
                    """,
                    (location_id, model_domain, start_utc, end_utc),
                )
                rows = cursor.fetchall()
        except sqlite3.Error as exc:
            raise HistoryStoreError(
                f"Failed to query historical records from SQLite: {type(exc).__name__}"
            ) from exc

        return [
            HistoricalHourlyRecord(
                classification="historical_model",
                timestamp_utc=row["timestamp_utc"],
                local_time=row["local_time"],
                timezone=row["timezone"],
                us_aqi=row["us_aqi"],
                pm2_5=row["pm2_5"],
                pm10=row["pm10"],
                no2=row["no2"],
                o3=row["o3"],
                so2=row["so2"],
                source=row["source"],
                model_domain=row["model_domain"],
                retrieval_time=row["retrieval_time"],
            )
            for row in rows
        ]

    def get_latest_retrieval_time(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> str | None:
        """Return the most recent retrieval_time ISO string among matching persisted records."""
        self._ensure_initialized()
        try:
            with self._open_connection() as conn:
                row = conn.execute(
                    """
                    SELECT MAX(retrieval_time) AS latest_retrieval
                    FROM historical_air_quality
                    WHERE location_id = ?
                      AND model_domain = ?
                      AND timestamp_utc >= ?
                      AND timestamp_utc <= ?
                    """,
                    (location_id, model_domain, start_utc, end_utc),
                ).fetchone()
                if row is None:
                    return None
                return row["latest_retrieval"]
        except sqlite3.Error as exc:
            raise HistoryStoreError(
                f"Failed to inspect persisted retrieval metadata: {type(exc).__name__}"
            ) from exc


_SCHEMA_DDL_STATEMENTS: tuple[str, ...] = (
    """
    CREATE TABLE IF NOT EXISTS historical_air_quality (
        location_id TEXT NOT NULL,
        timestamp_utc TEXT NOT NULL,
        model_domain TEXT NOT NULL,
        local_time TEXT NOT NULL,
        timezone TEXT NOT NULL,
        us_aqi INTEGER,
        pm2_5 REAL,
        pm10 REAL,
        no2 REAL,
        o3 REAL,
        so2 REAL,
        source TEXT NOT NULL,
        retrieval_time TEXT NOT NULL,
        classification TEXT NOT NULL DEFAULT 'historical_model',
        PRIMARY KEY (location_id, timestamp_utc, model_domain)
    )
    """,
    """
    CREATE INDEX IF NOT EXISTS idx_hist_aq_loc_ts
    ON historical_air_quality (location_id, model_domain, timestamp_utc)
    """,
    """
    CREATE INDEX IF NOT EXISTS idx_hist_aq_loc_local
    ON historical_air_quality (location_id, model_domain, local_time)
    """,
)


def normalize_turso_pipeline_url(database_url: str) -> str:
    """Normalize a Turso `libsql://` or `https://` database URL to its `/v2/pipeline` HTTP endpoint."""
    cleaned = database_url.strip().rstrip("/")
    if not cleaned:
        raise HistoryStoreError("Turso database URL cannot be empty.")

    if cleaned.startswith("libsql://"):
        cleaned = "https://" + cleaned[len("libsql://") :]
    elif not (cleaned.startswith("https://") or cleaned.startswith("http://")):
        raise HistoryStoreError(
            "Unsupported Turso database URL scheme; expected 'libsql://' or 'https://'."
        )

    if cleaned.endswith("/v2/pipeline"):
        return cleaned
    return f"{cleaned}/v2/pipeline"


def _encode_turso_arg(value: Any) -> dict[str, Any]:
    """Encode a Python scalar value into a typed Hrana v2 SQL argument object."""
    if value is None:
        return {"type": "null"}
    if isinstance(value, bool):
        return {"type": "integer", "value": "1" if value else "0"}
    if isinstance(value, int):
        return {"type": "integer", "value": str(value)}
    if isinstance(value, float):
        if not math.isfinite(value):
            return {"type": "null"}
        return {"type": "float", "value": value}
    return {"type": "text", "value": str(value)}


def _decode_turso_cell(cell: Any) -> Any:
    """Decode a typed Hrana v2 result cell (`null`, `integer`, `float`, `text`) to a Python value."""
    if not isinstance(cell, dict):
        return None
    cell_type = cell.get("type")
    if cell_type == "null" or cell_type is None:
        return None
    raw_val = cell.get("value")
    if raw_val is None:
        return None
    if cell_type == "integer":
        return int(raw_val)
    if cell_type == "float":
        return float(raw_val)
    return str(raw_val)


def clear_turso_init_cache() -> None:
    """Clear the process-level Turso schema initialization cache (used by unit tests)."""
    with _INIT_STATE_LOCK:
        _INITIALIZED_TURSO_URLS.clear()


class TursoHistoryStore:
    """Remote persistent SQLite/libSQL store backed by Turso's Hrana v2 HTTP Pipeline API.

    Uses ATMOSYN's existing `httpx` dependency (zero native binary extensions required),
    enforces parameterized queries, executes multi-row upserts in atomic pipeline transactions,
    and wraps all connection or protocol failures in `HistoryStoreError` without leaking tokens.
    """

    def __init__(
        self,
        database_url: str,
        auth_token: str,
        *,
        timeout_seconds: float = DEFAULT_TURSO_TIMEOUT_SECONDS,
        http_client: httpx.Client | None = None,
    ) -> None:
        self.pipeline_url: str = normalize_turso_pipeline_url(database_url)
        cleaned_token = auth_token.strip()
        if not cleaned_token:
            raise HistoryStoreError("Turso auth token cannot be empty.")
        self._auth_token: str = cleaned_token
        self.timeout_seconds: float = max(1.0, float(timeout_seconds))
        self._http_client: httpx.Client | None = http_client
        self._initialized: bool = False

    def _get_init_lock(self) -> threading.Lock:
        return _INIT_STRIPES[hash(self.pipeline_url) % len(_INIT_STRIPES)]

    def _execute_pipeline(
        self,
        statements: Sequence[tuple[str, Sequence[Any]]],
    ) -> list[dict[str, Any]]:
        """Execute a sequence of parameterized SQL statements in a single Turso `/v2/pipeline` POST."""
        requests_payload: list[dict[str, Any]] = []
        for sql, args in statements:
            stmt_obj: dict[str, Any] = {"sql": sql}
            if args:
                stmt_obj["args"] = [_encode_turso_arg(a) for a in args]
            requests_payload.append({"type": "execute", "stmt": stmt_obj})
        requests_payload.append({"type": "close"})

        headers = {
            "Authorization": f"Bearer {self._auth_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        timeout = httpx.Timeout(
            connect=min(5.0, self.timeout_seconds),
            read=self.timeout_seconds,
            write=5.0,
            pool=5.0,
        )

        try:
            if self._http_client is not None:
                response = self._http_client.post(
                    self.pipeline_url,
                    json={"requests": requests_payload},
                    headers=headers,
                    timeout=timeout,
                )
            else:
                with httpx.Client(timeout=timeout) as client:
                    response = client.post(
                        self.pipeline_url,
                        json={"requests": requests_payload},
                        headers=headers,
                    )
        except httpx.HTTPError as exc:
            logger.warning(
                "turso_history_store_http_failed exc_type=%s",
                type(exc).__name__,
            )
            raise HistoryStoreError(
                f"Failed to communicate with Turso history store: {type(exc).__name__}"
            ) from exc

        if response.status_code != 200:
            logger.warning(
                "turso_history_store_non_200 status_code=%d",
                response.status_code,
            )
            raise HistoryStoreError(
                f"Turso history store returned HTTP {response.status_code}."
            )

        try:
            payload = response.json()
        except ValueError as exc:
            raise HistoryStoreError(
                "Turso history store returned malformed JSON."
            ) from exc

        if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
            raise HistoryStoreError(
                "Turso history store response missing 'results' array."
            )

        execute_results: list[dict[str, Any]] = []
        for idx, item in enumerate(payload["results"]):
            if not isinstance(item, dict):
                raise HistoryStoreError(
                    f"Invalid pipeline result item at index {idx}."
                )
            if item.get("type") == "error":
                err_obj = item.get("error")
                err_msg = (
                    str(err_obj.get("message", "SQL execution error"))
                    if isinstance(err_obj, dict)
                    else "SQL execution error"
                )
                logger.warning("turso_history_store_sql_error index=%d", idx)
                raise HistoryStoreError(f"Turso SQL pipeline error: {err_msg}")

            resp_obj = item.get("response")
            if isinstance(resp_obj, dict) and resp_obj.get("type") == "execute":
                result_block = resp_obj.get("result")
                execute_results.append(
                    result_block if isinstance(result_block, dict) else {}
                )

        return execute_results

    def initialize(self) -> None:
        """Ensure `historical_air_quality` table and indexes exist in the remote Turso database."""
        lock = self._get_init_lock()
        with lock:
            with _INIT_STATE_LOCK:
                if self.pipeline_url in _INITIALIZED_TURSO_URLS:
                    self._initialized = True
                    return

            self._execute_pipeline([(ddl, ()) for ddl in _SCHEMA_DDL_STATEMENTS])

            with _INIT_STATE_LOCK:
                _INITIALIZED_TURSO_URLS.add(self.pipeline_url)
            self._initialized = True

    def _ensure_initialized(self) -> None:
        if self._initialized:
            return
        with _INIT_STATE_LOCK:
            if self.pipeline_url in _INITIALIZED_TURSO_URLS:
                self._initialized = True
                return
        self.initialize()

    def check_health(self) -> bool:
        """Verify remote Turso reachability and token validity via a read-only `SELECT 1` probe."""
        try:
            results = self._execute_pipeline([("SELECT 1", ())])
            return len(results) >= 1
        except HistoryStoreError:
            return False

    def upsert_records(
        self,
        location_id: str,
        records: Iterable[HistoricalHourlyRecord],
    ) -> int:
        """Atomically upsert historical hourly records into Turso in parameterized 50-row chunks."""
        self._ensure_initialized()
        rows = [
            (
                location_id,
                rec.timestamp_utc,
                rec.model_domain,
                rec.local_time,
                rec.timezone,
                rec.us_aqi,
                rec.pm2_5,
                rec.pm10,
                rec.no2,
                rec.o3,
                rec.so2,
                rec.source,
                rec.retrieval_time,
                rec.classification,
            )
            for rec in records
        ]
        if not rows:
            return 0

        statements: list[tuple[str, Sequence[Any]]] = [("BEGIN IMMEDIATE", ())]
        for start_idx in range(0, len(rows), TURSO_UPSERT_BATCH_SIZE):
            chunk = rows[start_idx : start_idx + TURSO_UPSERT_BATCH_SIZE]
            placeholders = ", ".join(
                ["(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"] * len(chunk)
            )
            flat_args: list[Any] = []
            for row_tuple in chunk:
                flat_args.extend(row_tuple)

            sql = f"""
                INSERT INTO historical_air_quality (
                    location_id,
                    timestamp_utc,
                    model_domain,
                    local_time,
                    timezone,
                    us_aqi,
                    pm2_5,
                    pm10,
                    no2,
                    o3,
                    so2,
                    source,
                    retrieval_time,
                    classification
                )
                VALUES {placeholders}
                ON CONFLICT(location_id, timestamp_utc, model_domain) DO UPDATE SET
                    local_time = excluded.local_time,
                    timezone = excluded.timezone,
                    us_aqi = excluded.us_aqi,
                    pm2_5 = excluded.pm2_5,
                    pm10 = excluded.pm10,
                    no2 = excluded.no2,
                    o3 = excluded.o3,
                    so2 = excluded.so2,
                    source = excluded.source,
                    retrieval_time = excluded.retrieval_time,
                    classification = excluded.classification
            """
            statements.append((sql, flat_args))
        statements.append(("COMMIT", ()))

        self._execute_pipeline(statements)
        return len(rows)

    def get_records(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> list[HistoricalHourlyRecord]:
        """Retrieve persisted historical records from Turso within [start_utc, end_utc] inclusive."""
        self._ensure_initialized()
        sql = """
            SELECT
                timestamp_utc,
                local_time,
                timezone,
                us_aqi,
                pm2_5,
                pm10,
                no2,
                o3,
                so2,
                source,
                model_domain,
                retrieval_time,
                classification
            FROM historical_air_quality
            WHERE location_id = ?
              AND model_domain = ?
              AND timestamp_utc >= ?
              AND timestamp_utc <= ?
            ORDER BY timestamp_utc ASC
        """
        results = self._execute_pipeline(
            [(sql, (location_id, model_domain, start_utc, end_utc))]
        )
        if not results:
            return []

        first_res = results[0]
        cols_raw = first_res.get("cols")
        rows_raw = first_res.get("rows")
        if not isinstance(cols_raw, list) or not isinstance(rows_raw, list):
            return []

        col_names = [
            str(col.get("name", "")) if isinstance(col, dict) else ""
            for col in cols_raw
        ]

        records: list[HistoricalHourlyRecord] = []
        for raw_row in rows_raw:
            if not isinstance(raw_row, list):
                continue
            decoded_map = {
                col_names[idx]: _decode_turso_cell(cell)
                for idx, cell in enumerate(raw_row)
                if idx < len(col_names)
            }
            records.append(
                HistoricalHourlyRecord(
                    classification="historical_model",
                    timestamp_utc=str(decoded_map["timestamp_utc"]),
                    local_time=str(decoded_map["local_time"]),
                    timezone=str(decoded_map["timezone"]),
                    us_aqi=decoded_map.get("us_aqi"),
                    pm2_5=decoded_map.get("pm2_5"),
                    pm10=decoded_map.get("pm10"),
                    no2=decoded_map.get("no2"),
                    o3=decoded_map.get("o3"),
                    so2=decoded_map.get("so2"),
                    source=str(decoded_map.get("source") or "open_meteo_cams_global"),
                    model_domain=str(decoded_map.get("model_domain") or model_domain),
                    retrieval_time=str(decoded_map["retrieval_time"]),
                )
            )
        return records

    def get_latest_retrieval_time(
        self,
        *,
        location_id: str,
        model_domain: str,
        start_utc: str,
        end_utc: str,
    ) -> str | None:
        """Return the most recent retrieval_time ISO string among matching records in Turso."""
        self._ensure_initialized()
        sql = """
            SELECT MAX(retrieval_time) AS latest_retrieval
            FROM historical_air_quality
            WHERE location_id = ?
              AND model_domain = ?
              AND timestamp_utc >= ?
              AND timestamp_utc <= ?
        """
        results = self._execute_pipeline(
            [(sql, (location_id, model_domain, start_utc, end_utc))]
        )
        if not results:
            return None
        rows_raw = results[0].get("rows")
        if not isinstance(rows_raw, list) or not rows_raw:
            return None
        first_row = rows_raw[0]
        if not isinstance(first_row, list) or not first_row:
            return None
        val = _decode_turso_cell(first_row[0])
        return str(val) if val is not None else None


def get_history_store(
    settings: Settings,
    *,
    http_client: httpx.Client | None = None,
) -> SQLiteHistoryStore | TursoHistoryStore:
    """Return TursoHistoryStore when Turso credentials are configured, else local SQLiteHistoryStore."""
    if settings.turso_database_url and settings.turso_auth_token:
        return TursoHistoryStore(
            database_url=settings.turso_database_url,
            auth_token=settings.turso_auth_token,
            timeout_seconds=settings.turso_timeout_seconds,
            http_client=http_client,
        )
    return SQLiteHistoryStore(settings.history_db_path)
