import React from 'react';

/**
 * Hand-drawn orange sketch sound-wave lines originating directly from the
 * megaphone mouth (431, 315) and expanding/fading outward in a staggered loop.
 */
export function MegaphoneSoundWaves() {
  return (
    <svg
      viewBox="0 0 600 460"
      aria-hidden="true"
      data-illustration-layer="megaphone-sound-waves"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    >
      {/* Wave 1 (inner arc) */}
      <path
        className="cs-hero-wave cs-hero-wave-1"
        d="M412 292 C402 303, 400 318, 408 331"
        fill="none"
        stroke="#F15A24"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Wave 2 (middle staggered arc) */}
      <path
        className="cs-hero-wave cs-hero-wave-2"
        d="M401 280 C385 299, 383 324, 396 342"
        fill="none"
        stroke="#F15A24"
        strokeWidth="2.9"
        strokeLinecap="round"
      />
      {/* Wave 3 (outer dashed sketch accent arc) */}
      <path
        className="cs-hero-wave cs-hero-wave-3"
        d="M388 269 C367 294, 365 329, 383 353"
        fill="none"
        stroke="#D9471E"
        strokeWidth="2.5"
        strokeDasharray="16 6 22 0"
        strokeLinecap="round"
      />
    </svg>
  );
}
