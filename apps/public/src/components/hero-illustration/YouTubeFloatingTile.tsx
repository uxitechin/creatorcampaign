import React from 'react';

/**
 * Rounded sketch-style floating tile with the official YouTube red play icon.
 * Floats independently via `.cs-hero-yt-float` (4.8s staggered ease-in-out).
 */
export function YouTubeFloatingTile() {
  return (
    <div
      data-illustration-layer="youtube-tile"
      className="cs-hero-yt-float pointer-events-none absolute right-[8%] top-[8%] z-20 w-[15%] min-w-[48px] max-w-[86px] aspect-square"
    >
      <svg viewBox="0 0 96 96" aria-hidden="true" className="h-full w-full overflow-visible">
        {/* Soft peach hand-drawn sketch offset shadow */}
        <rect x="13" y="14" width="76" height="76" rx="20" fill="#F8D8C6" />
        <g stroke="#25211E" strokeWidth="1.1" opacity="0.26" strokeLinecap="round">
          <line x1="22" y1="88" x2="28" y2="93" />
          <line x1="36" y1="88" x2="42" y2="93" />
          <line x1="50" y1="88" x2="56" y2="93" />
          <line x1="64" y1="88" x2="70" y2="93" />
        </g>

        {/* Warm cream rounded tile frame */}
        <rect
          x="7"
          y="7"
          width="76"
          height="76"
          rx="20"
          fill="#FFF8EF"
          stroke="#25211E"
          strokeWidth="2.6"
        />

        {/* Official YouTube rounded play tile */}
        <rect
          x="16"
          y="25"
          width="58"
          height="40"
          rx="12"
          fill="#FF0000"
          stroke="#25211E"
          strokeWidth="1.7"
        />

        {/* White centered play triangle */}
        <path
          d="M39.5 36.5 L55.5 45 L39.5 53.5 Z"
          fill="#FFFFFF"
          stroke="#25211E"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
