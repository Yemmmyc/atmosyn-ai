import React from "react";

interface AtmosynLogoProps {
  className?: string;
  size?: number;
}

/**
 * Distinctive ATMOSYN orbital atmospheric-ring emblem incorporating the letter A.
 * Styled in ATMOSYN's Deep Violet / Electric Violet / Arctic Cyan / Soft Lavender palette.
 */
export default function AtmosynLogo({
  className = "",
  size = 42,
}: AtmosynLogoProps) {
  return (
    <div
      data-testid="atmosyn-logo-mark"
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`relative rounded-xl bg-[#120F22] border border-[#8057E8]/50 flex items-center justify-center shadow-sm shrink-0 overflow-hidden ${className}`}
    >
      <svg
        width={size - 6}
        height={size - 6}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient
            id="atmosynVioletCyanGrad"
            x1="4"
            y1="4"
            x2="44"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#35D9F2" />
            <stop offset="52%" stopColor="#8057E8" />
            <stop offset="100%" stopColor="#B7A3F5" />
          </linearGradient>
          <linearGradient
            id="atmosynLetterGrad"
            x1="24"
            y1="9"
            x2="24"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F3F1FA" />
            <stop offset="100%" stopColor="#B7A3F5" />
          </linearGradient>
        </defs>

        <circle
          cx="24"
          cy="24"
          r="19"
          stroke="url(#atmosynVioletCyanGrad)"
          strokeWidth="2.2"
          strokeDasharray="88 16"
          strokeLinecap="round"
        />

        <ellipse
          cx="24"
          cy="25"
          rx="14.5"
          ry="6.5"
          transform="rotate(-18 24 25)"
          stroke="#35D9F2"
          strokeOpacity="0.7"
          strokeWidth="1.6"
        />

        <path
          d="M24 10.5L13.5 35.5H18.2L20.5 29.8H27.5L29.8 35.5H34.5L24 10.5ZM22 25.8L24 20.4L26 25.8H22Z"
          fill="url(#atmosynLetterGrad)"
        />

        <circle cx="38.2" cy="11.5" r="2.5" fill="#35D9F2" />
      </svg>
    </div>
  );
}
