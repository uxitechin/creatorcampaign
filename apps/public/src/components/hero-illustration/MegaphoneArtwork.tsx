import React from 'react';

/**
 * Stationary hand-drawn editorial megaphone on the lower-right representing
 * promotional opportunity broadcasting. Does not animate itself.
 */
export function MegaphoneArtwork() {
  return (
    <svg
      viewBox="0 0 600 460"
      aria-hidden="true"
      data-illustration-layer="megaphone-static"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    >
      {/* Subtle ground hatch anchor beneath megaphone */}
      <ellipse cx="496" cy="396" rx="52" ry="9" fill="#F8D8C6" opacity="0.9" />
      <g stroke="#25211E" strokeWidth="1.2" opacity="0.25" strokeLinecap="round">
        <line x1="454" y1="396" x2="466" y2="402" />
        <line x1="472" y1="396" x2="484" y2="402" />
        <line x1="490" y1="396" x2="502" y2="402" />
        <line x1="508" y1="396" x2="520" y2="402" />
      </g>

      {/* Megaphone angled upward-left from lower-right */}
      <g id="megaphone-body">
        {/* Handle grip */}
        <path
          d="M500 344 L512 382 C514 387 510 391 505 391 L497 391 C492 391 489 387 487 382 L478 349 Z"
          fill="#F8D8C6"
          stroke="#25211E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Trigger detail */}
        <path
          d="M482 356 C474 358 474 368 484 369"
          fill="none"
          stroke="#25211E"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Rear acoustic cap (deep orange) */}
        <path
          d="M530 330 L548 323 C556 320 562 329 558 339 L553 351 C550 356 544 358 537 355 L524 350 Z"
          fill="#D9471E"
          stroke="#25211E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Mid orange collar */}
        <path
          d="M494 316 L532 328 L525 352 L487 346 Z"
          fill="#F15A24"
          stroke="#25211E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Main wide megaphone cone */}
        <path
          d="M438 286 L496 315 L487 347 L424 344 Z"
          fill="#FFF8EF"
          stroke="#25211E"
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        {/* Coral orange inner cone stripe */}
        <path
          d="M446 293 L472 306 L466 344 L434 343 Z"
          fill="#F8D8C6"
          opacity="0.7"
        />
        {/* Underside editorial cross-hatching */}
        <g stroke="#25211E" strokeWidth="1.3" opacity="0.35" strokeLinecap="round">
          <line x1="436" y1="336" x2="444" y2="344" />
          <line x1="448" y1="335" x2="456" y2="344" />
          <line x1="460" y1="334" x2="468" y2="344" />
          <line x1="472" y1="334" x2="480" y2="344" />
        </g>

        {/* Horn open bell rim (facing upper-left around (431, 315)) */}
        <ellipse
          cx="431"
          cy="315"
          rx="11"
          ry="31"
          transform="rotate(14 431 315)"
          fill="#D9471E"
          stroke="#25211E"
          strokeWidth="2.6"
        />
        <ellipse
          cx="433"
          cy="315"
          rx="5.5"
          ry="17"
          transform="rotate(14 433 315)"
          fill="#25211E"
          opacity="0.88"
        />
        {/* Rim highlight stroke */}
        <path
          d="M424 295 C421 304 420 315 421 325"
          fill="none"
          stroke="#F15A24"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
