import React from 'react';

/**
 * Hand-drawn editorial smartphone displaying CREATORS CAMPAIGN marketplace UI
 * (Food, Shopping, and Travel/Lifestyle campaign cards without any human figures or Interested CTA buttons).
 */
export function PhoneArtwork() {
  return (
    <svg
      viewBox="0 0 600 460"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <g transform="translate(286 234) rotate(-5) translate(-286 -234)">
        {/* Offset editorial hatch shadow beneath smartphone */}
        <rect
          x="196"
          y="74"
          width="190"
          height="332"
          rx="28"
          fill="#F8D8C6"
          opacity="0.88"
        />
        <g stroke="#25211E" strokeWidth="1.2" opacity="0.22" strokeLinecap="round">
          <line x1="202" y1="396" x2="216" y2="410" />
          <line x1="220" y1="398" x2="234" y2="412" />
          <line x1="238" y1="398" x2="252" y2="412" />
          <line x1="256" y1="398" x2="270" y2="412" />
          <line x1="274" y1="398" x2="288" y2="412" />
          <line x1="292" y1="398" x2="306" y2="412" />
          <line x1="310" y1="398" x2="324" y2="412" />
          <line x1="328" y1="398" x2="342" y2="412" />
          <line x1="346" y1="398" x2="360" y2="412" />
          <line x1="376" y1="362" x2="390" y2="376" />
          <line x1="376" y1="342" x2="390" y2="356" />
          <line x1="376" y1="322" x2="390" y2="336" />
        </g>

        {/* Main Smartphone Body */}
        <rect
          x="186"
          y="64"
          width="192"
          height="332"
          rx="28"
          fill="#FFF8EF"
          stroke="#25211E"
          strokeWidth="3"
        />
        {/* Subtle secondary hand-drawn sketch rim */}
        <rect
          x="190"
          y="68"
          width="184"
          height="324"
          rx="24"
          fill="none"
          stroke="#25211E"
          strokeWidth="1.1"
          opacity="0.32"
        />

        {/* Side hardware button lines */}
        <line x1="183" y1="126" x2="183" y2="152" stroke="#25211E" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="183" y1="164" x2="183" y2="188" stroke="#25211E" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="381" y1="142" x2="381" y2="180" stroke="#25211E" strokeWidth="2.6" strokeLinecap="round" />

        {/* Screen Canvas */}
        <rect
          x="198"
          y="80"
          width="168"
          height="300"
          rx="18"
          fill="#FFFDF9"
          stroke="#25211E"
          strokeWidth="1.8"
        />

        {/* Speaker notch */}
        <rect x="260" y="88" width="44" height="5" rx="2.5" fill="#25211E" />

        {/* CREATORS CAMPAIGN App Top Header */}
        <g id="phone-header">
          <rect x="208" y="103" width="22" height="22" rx="7" fill="#F15A24" stroke="#25211E" strokeWidth="1.5" />
          <text
            x="219"
            y="117.5"
            textAnchor="middle"
            fill="#FFF8EF"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            CC
          </text>
          <text
            x="235"
            y="117"
            fill="#25211E"
            fontSize="9.5"
            fontWeight="800"
            letterSpacing="-0.2"
            fontFamily="system-ui, sans-serif"
          >
            CREATORS CAMPAIGN
          </text>
          {/* Minimalist filter pill lines */}
          <rect x="208" y="132" width="66" height="9" rx="4.5" fill="#F8D8C6" />
          <rect x="280" y="132" width="42" height="9" rx="4.5" fill="#F1E4D8" />
          <rect x="328" y="132" width="28" height="9" rx="4.5" fill="#F15A24" opacity="0.24" />
        </g>

        {/* CARD 1: Food Promotion Thumbnail */}
        <g id="phone-card-food">
          <rect
            x="208"
            y="149"
            width="148"
            height="64"
            rx="11"
            fill="#FFF8EF"
            stroke="#25211E"
            strokeWidth="1.6"
          />
          {/* Food Thumbnail Illustration */}
          <rect x="215" y="156" width="42" height="50" rx="8" fill="#F8D8C6" stroke="#25211E" strokeWidth="1.3" />
          {/* Coffee Cup / Dish Sketch */}
          <path
            d="M227 177 H244 V191 C244 195 241 197 235.5 197 C230 197 227 195 227 191 Z"
            fill="#FFF8EF"
            stroke="#25211E"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M244 180 C248 180 248 188 244 188" fill="none" stroke="#25211E" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M232 171 C231 168 234 166 233 163" fill="none" stroke="#F15A24" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M238 171 C237 168 240 166 239 163" fill="none" stroke="#F15A24" strokeWidth="1.5" strokeLinecap="round" />

          {/* Campaign Details & Location Pin */}
          <rect x="265" y="159" width="78" height="6.5" rx="3.25" fill="#25211E" />
          <rect x="265" y="170" width="52" height="4.5" rx="2.25" fill="#8C7B70" />
          {/* Location Pin Glyph + City Bar */}
          <path
            d="M269 180 C267 180 265.5 181.6 265.5 183.6 C265.5 186.2 269 189.5 269 189.5 C269 189.5 272.5 186.2 272.5 183.6 C272.5 181.6 271 180 269 180 Z"
            fill="none"
            stroke="#F15A24"
            strokeWidth="1.4"
          />
          <rect x="276" y="182.5" width="38" height="4.5" rx="2.25" fill="#75665D" />
          {/* Price bar & simple arrow indicator */}
          <rect x="265" y="195" width="34" height="8" rx="4" fill="#F15A24" />
          <circle cx="342" cy="199" r="6" fill="#FFE6D9" stroke="#D9471E" strokeWidth="1.2" />
          <path d="M340 199 H344 M342.5 197 L344.5 199 L342.5 201" fill="none" stroke="#D9471E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* CARD 2: Shopping Promotion Thumbnail */}
        <g id="phone-card-shopping">
          <rect
            x="208"
            y="221"
            width="148"
            height="64"
            rx="11"
            fill="#FFF8EF"
            stroke="#25211E"
            strokeWidth="1.6"
          />
          {/* Shopping Tote Thumbnail */}
          <rect x="215" y="228" width="42" height="50" rx="8" fill="#F8D8C6" stroke="#25211E" strokeWidth="1.3" />
          <path
            d="M226 246 H246 L248 267 H224 Z"
            fill="#F15A24"
            stroke="#25211E"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M231 246 V241 C231 238 233 236 236 236 C239 236 241 238 241 241 V246"
            fill="none"
            stroke="#25211E"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Campaign Details & Location Pin */}
          <rect x="265" y="231" width="82" height="6.5" rx="3.25" fill="#25211E" />
          <rect x="265" y="242" width="58" height="4.5" rx="2.25" fill="#8C7B70" />
          <path
            d="M269 252 C267 252 265.5 253.6 265.5 255.6 C265.5 258.2 269 261.5 269 261.5 C269 261.5 272.5 258.2 272.5 255.6 C272.5 253.6 271 252 269 252 Z"
            fill="none"
            stroke="#F15A24"
            strokeWidth="1.4"
          />
          <rect x="276" y="254.5" width="42" height="4.5" rx="2.25" fill="#75665D" />
          <rect x="265" y="267" width="40" height="8" rx="4" fill="#D9471E" />
          <circle cx="342" cy="271" r="6" fill="#FFE6D9" stroke="#D9471E" strokeWidth="1.2" />
          <path d="M340 271 H344 M342.5 269 L344.5 271 L342.5 273" fill="none" stroke="#D9471E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* CARD 3: Travel / Lifestyle Promotion Thumbnail */}
        <g id="phone-card-travel">
          <rect
            x="208"
            y="293"
            width="148"
            height="64"
            rx="11"
            fill="#FFF8EF"
            stroke="#25211E"
            strokeWidth="1.6"
          />
          {/* Travel Horizon / Camera Frame Thumbnail */}
          <rect x="215" y="300" width="42" height="50" rx="8" fill="#F8D8C6" stroke="#25211E" strokeWidth="1.3" />
          <path
            d="M220 338 L231 322 L238 331 L244 325 L252 338 Z"
            fill="#FFF8EF"
            stroke="#25211E"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="243" cy="314" r="4.5" fill="#F15A24" stroke="#25211E" strokeWidth="1.3" />

          {/* Campaign Details & Location Pin */}
          <rect x="265" y="303" width="74" height="6.5" rx="3.25" fill="#25211E" />
          <rect x="265" y="314" width="48" height="4.5" rx="2.25" fill="#8C7B70" />
          <path
            d="M269 324 C267 324 265.5 325.6 265.5 327.6 C265.5 330.2 269 333.5 269 333.5 C269 333.5 272.5 330.2 272.5 327.6 C272.5 325.6 271 324 269 324 Z"
            fill="none"
            stroke="#F15A24"
            strokeWidth="1.4"
          />
          <rect x="276" y="326.5" width="36" height="4.5" rx="2.25" fill="#75665D" />
          <rect x="265" y="339" width="36" height="8" rx="4" fill="#F15A24" />
          <circle cx="342" cy="343" r="6" fill="#FFE6D9" stroke="#D9471E" strokeWidth="1.2" />
          <path d="M340 343 H344 M342.5 341 L344.5 343 L342.5 345" fill="none" stroke="#D9471E" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Bottom Home Indicator Bar */}
        <rect x="252" y="368" width="60" height="4" rx="2" fill="#25211E" opacity="0.7" />
      </g>
    </svg>
  );
}
