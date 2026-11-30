"""Environment configuration for the ATMOSYN backend."""

from functools import lru_cache
from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = Field(
        default="ATMOSYN API",
        validation_alias=AliasChoices("ATMOSYN_APP_NAME", "AIRWISE_APP_NAME"),
    )
    app_version: str = Field(
        default="1.0.0",
        validation_alias=AliasChoices("ATMOSYN_APP_VERSION", "AIRWISE_APP_VERSION"),
    )
    environment: str = Field(
        default="development",
        validation_alias=AliasChoices("ATMOSYN_ENVIRONMENT", "AIRWISE_ENVIRONMENT"),
    )
    log_level: str = Field(
        default="INFO",
        validation_alias=AliasChoices("ATMOSYN_LOG_LEVEL", "AIRWISE_LOG_LEVEL"),
    )
    api_v1_prefix: str = Field(
        default="/api/v1",
        validation_alias=AliasChoices("ATMOSYN_API_V1_PREFIX", "AIRWISE_API_V1_PREFIX"),
    )
    allowed_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        validation_alias=AliasChoices("ATMOSYN_ALLOWED_ORIGINS", "AIRWISE_ALLOWED_ORIGINS"),
    )
    default_location_id: str = Field(
        default="lagos-ng",
        validation_alias=AliasChoices(
            "ATMOSYN_DEFAULT_LOCATION_ID",
            "AIRWISE_DEFAULT_LOCATION_ID",
        ),
    )

    # Open-Meteo Air Quality API settings
    open_meteo_base_url: str = "https://air-quality-api.open-meteo.com/v1/air-quality"
    open_meteo_domains: str = "cams_global"
    open_meteo_timeout_seconds: float = 8.0
    open_meteo_cache_ttl_seconds: int = 300
    open_meteo_stale_max_age_seconds: int = 10800
    open_meteo_min_request_interval_ms: int = 200
    open_meteo_max_retries: int = 2
    open_meteo_retry_base_delay_seconds: float = 0.5
    open_meteo_retry_max_delay_seconds: float = 4.0
    open_meteo_batch_warm_enabled: bool = True
    open_meteo_forecast_hours: int = 24

    # Historical Air Quality Engine settings (separate from live 300s cache)
    history_db_path: str = Field(
        default="data/atmosyn_history.db",
        validation_alias=AliasChoices("ATMOSYN_HISTORY_DB_PATH", "AIRWISE_HISTORY_DB_PATH"),
    )
    history_cache_ttl_seconds: int = 1200
    history_refresh_max_age_seconds: int = 21600
    history_timeout_seconds: float = 12.0

    # Optional Turso / libSQL Cloud SQLite Persistence settings (Production on Render Free Tier)
    turso_database_url: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ATMOSYN_TURSO_DATABASE_URL", "TURSO_DATABASE_URL"),
    )
    turso_auth_token: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ATMOSYN_TURSO_AUTH_TOKEN", "TURSO_AUTH_TOKEN"),
    )
    turso_timeout_seconds: float = Field(
        default=8.0,
        validation_alias=AliasChoices(
            "ATMOSYN_TURSO_TIMEOUT_SECONDS",
            "TURSO_TIMEOUT_SECONDS",
        ),
    )

    # Google Gemini API settings (backend-only; never exposed to frontend or logs)
    gemini_api_key: str | None = Field(
        default=None,
        validation_alias=AliasChoices(
            "ATMOSYN_GEMINI_API_KEY",
            "GEMINI_API_KEY",
            "AIRWISE_GEMINI_API_KEY",
        ),
    )
    gemini_model: str = Field(
        default="gemini-3.5-flash-lite",
        validation_alias=AliasChoices("ATMOSYN_GEMINI_MODEL", "AIRWISE_GEMINI_MODEL"),
    )
    gemini_timeout_seconds: float = Field(
        default=15.0,
        validation_alias=AliasChoices(
            "ATMOSYN_GEMINI_TIMEOUT_SECONDS",
            "AIRWISE_GEMINI_TIMEOUT_SECONDS",
        ),
    )

    model_config = SettingsConfigDict(
        env_prefix="ATMOSYN_",
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        populate_by_name=True,
        extra="ignore",
    )

    @field_validator("api_v1_prefix")
    @classmethod
    def validate_prefix(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.startswith("/"):
            return f"/{cleaned}"
        return cleaned.rstrip("/")

    @field_validator("gemini_api_key", "turso_database_url", "turso_auth_token")
    @classmethod
    def normalize_optional_secret_or_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated allowed origins into a clean list."""
        origins = [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]
        return origins or ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
