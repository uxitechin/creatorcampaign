import React from 'react';

/**
 * Rounded sketch-style floating tile with the official Instagram gradient camera icon.
 * Floats gently via the scoped `.cs-hero-ig-float` animation (4s ease-in-out).
 */
export function InstagramFloatingTile() {
  return (
    <div
      data-illustration-layer="instagram-tile"
      className="cs-hero-ig-float pointer-events-none absolute left-[7%] top-[9%] z-20 w-[14.5%] min-w-[46px] max-w-[84px] aspect-square"
    >
      <svg viewBox="0 0 96 96" aria-hidden="true" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="cs-ig-grad" cx="28%" cy="100%" r="128%">
            <stop offset="0%" stopColor="#FDF497" />
            <stop offset="12%" stopColor="#FD5949" />
            <stop offset="52%" stopColor="#D6249F" />
            <stop offset="92%" stopColor="#285AEB" />
          </radialGradient>
        </defs>

        {/* Soft peach hand-drawn sketch offset shadow */}
        <rect x="13" y="14" width="76" height="76" rx="20" fill="#F8D8C6" />
        <g stroke="#25211E" strokeWidth="1.1" opacity="0.26" strokeLinecap="round">
          <line x1="20" y1="88" x2="26" y2="93" />
          <line x1="34" y1="88" x2="40" y2="93" />
          <line x1="48" y1="88" x2="54" y2="93" />
          <line x1="62" y1="88" x2="68" y2="93" />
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

        {/* Official Instagram gradient badge */}
        <rect
          x="17"
          y="17"
          width="56"
          height="56"
          rx="15"
          fill="url(#cs-ig-grad)"
          stroke="#25211E"
          strokeWidth="1.6"
        />

        {/* White Instagram camera glyphs */}
        <rect
          x="26.5"
          y="26.5"
          width="37"
          height="37"
          rx="10.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
        />
        <circle
          cx="45"
          cy="45"
          r="9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.2"
        />
        <circle cx="56.2" cy="33.8" r="2.5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}
