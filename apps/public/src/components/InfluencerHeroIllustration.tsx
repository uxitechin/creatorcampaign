'use client';

import React from 'react';
import { PhoneArtwork } from './hero-illustration/PhoneArtwork';
import { InstagramFloatingTile } from './hero-illustration/InstagramFloatingTile';
import { YouTubeFloatingTile } from './hero-illustration/YouTubeFloatingTile';
import { MegaphoneArtwork } from './hero-illustration/MegaphoneArtwork';
import { MegaphoneSoundWaves } from './hero-illustration/MegaphoneSoundWaves';

/**
 * Editorial hand-drawn sketch illustration representing creators discovering
 * promotional brand opportunities on CREATORS CAMPAIGN.
 * Pure object/UI composition with clean geometric outlines and zero CTA buttons.
 */
export function InfluencerHeroIllustration() {
  return (
    <div
      className="relative mx-auto w-full max-w-[560px]"
      role="img"
      aria-label="Hand-drawn sketch illustration of a central smartphone showing CREATORS CAMPAIGN Food, Shopping, and Travel campaign cards surrounded by floating Instagram and YouTube tiles and a stationary megaphone emitting animated sound waves."
    >
      <style>{`
        @keyframes cs-hero-ig-float {
          0%, 100% {
            transform: translate3d(0, 0px, 0) rotate(-3deg);
          }
          50% {
            transform: translate3d(0, -10px, 0) rotate(2.5deg);
          }
        }

        @keyframes cs-hero-yt-float {
          0%, 100% {
            transform: translate3d(0, 0px, 0) rotate(3deg);
          }
          50% {
            transform: translate3d(0, 9px, 0) rotate(-2.5deg);
          }
        }

        @keyframes cs-hero-wave-expand {
          0% {
            opacity: 0;
            transform: translate(10px, 2px) scale(0.72);
          }
          22% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            transform: translate(-14px, -3px) scale(1.16);
          }
        }

        .cs-hero-ig-float {
          will-change: transform;
          animation: cs-hero-ig-float 4s ease-in-out infinite;
        }

        .cs-hero-yt-float {
          will-change: transform;
          animation: cs-hero-yt-float 4.8s ease-in-out -1.9s infinite;
        }

        .cs-hero-wave {
          transform-origin: 431px 315px;
          will-change: transform, opacity;
          animation: cs-hero-wave-expand 1.8s ease-out infinite;
        }

        .cs-hero-wave-1 {
          animation-delay: 0s;
        }

        .cs-hero-wave-2 {
          animation-delay: 0.6s;
        }

        .cs-hero-wave-3 {
          animation-delay: 1.2s;
        }

        @media (prefers-reduced-motion: reduce) {
          .cs-hero-ig-float,
          .cs-hero-yt-float {
            animation: none;
            transform: none;
          }
          .cs-hero-wave {
            animation: none;
            opacity: 0.85;
            transform: none;
          }
        }
      `}</style>

      <div className="clay-card-sm relative aspect-[600/460] w-full overflow-hidden p-2 sm:p-3">
        {/* Layer 1 & 7: Static warm cream paper sketch background + supporting arrows/cards */}
        <svg
          viewBox="0 0 600 460"
          aria-hidden="true"
          data-illustration-layer="static-sketch-backdrop"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {/* Warm cream paper backdrop */}
          <rect x="10" y="10" width="580" height="440" rx="22" fill="#FFF8EF" />

          {/* Subtle sketch paper margin lines & notebook grid tick marks */}
          <g stroke="#25211E" strokeWidth="1" opacity="0.08" strokeLinecap="round">
            <line x1="28" y1="74" x2="572" y2="74" strokeDasharray="3 9" />
            <line x1="28" y1="406" x2="572" y2="406" strokeDasharray="3 9" />
            <line x1="24" y1="30" x2="48" y2="30" />
            <line x1="36" y1="22" x2="36" y2="38" />
          </g>

          {/* Soft Peach organic sketch washes behind key composition zones */}
          <path
            d="M148 394 C118 292, 134 114, 240 84 C328 59, 434 94, 444 216 C452 318, 412 398, 294 408 Z"
            fill="#F8D8C6"
            opacity="0.52"
          />
          <path
            d="M36 226 C26 196, 52 172, 92 176 C126 180, 144 202, 136 238 C128 266, 62 264, 36 226 Z"
            fill="#F8D8C6"
            opacity="0.55"
          />

          {/* Editorial cross-hatching strokes along paper edges */}
          <g stroke="#25211E" strokeWidth="1.2" opacity="0.2" strokeLinecap="round">
            <line x1="122" y1="398" x2="140" y2="412" />
            <line x1="136" y1="398" x2="154" y2="412" />
            <line x1="150" y1="398" x2="168" y2="412" />
            <line x1="406" y1="54" x2="420" y2="66" />
            <line x1="418" y1="54" x2="432" y2="66" />
          </g>

          {/* Supporting Curved Sketch Arrows connecting Instagram -> Smartphone & YouTube -> Smartphone */}
          {/* Instagram-to-Phone arrow */}
          <path
            d="M92 128 C96 176, 132 194, 178 188"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2.3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <path
            d="M170 180 L181 188 L171 196"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* YouTube-to-Phone arrow */}
          <path
            d="M498 134 C492 178, 452 192, 398 184"
            fill="none"
            stroke="#25211E"
            strokeWidth="2"
            strokeDasharray="5 6"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M406 176 L395 184 L405 192"
            fill="none"
            stroke="#25211E"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />

          {/* Supporting Mini Sketch Card (Lower-Left: Direct Apply Paper Note) */}
          <g transform="translate(36 276) rotate(-7)">
            <rect x="5" y="6" width="114" height="68" rx="12" fill="#F8D8C6" />
            <rect
              x="0"
              y="0"
              width="114"
              height="68"
              rx="12"
              fill="#FFF8EF"
              stroke="#25211E"
              strokeWidth="2.1"
            />
            <rect x="12" y="12" width="44" height="8" rx="4" fill="#F15A24" />
            <rect x="12" y="27" width="84" height="6" rx="3" fill="#25211E" opacity="0.82" />
            <rect x="12" y="38" width="60" height="5" rx="2.5" fill="#75665D" opacity="0.7" />
            {/* Simple checkmark application glyph */}
            <circle cx="20" cy="54" r="6" fill="#F8D8C6" stroke="#D9471E" strokeWidth="1.5" />
            <path
              d="M17.5 54 L19.5 56 L23 52"
              fill="none"
              stroke="#D9471E"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="31" y="51.5" width="44" height="5" rx="2.5" fill="#D9471E" opacity="0.75" />
          </g>

          {/* Supporting Curved Pencil Return Arrow (Lower-Left Note -> Phone) */}
          <path
            d="M112 362 C134 388, 168 386, 188 358"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M178 360 L190 355 L191 368"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Subtle Orange Pencil Accent Strokes (Paper Sketch Flair) */}
          <path
            d="M44 70 C62 62, 86 60, 108 64"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M482 414 C510 411, 538 408, 558 413"
            fill="none"
            stroke="#D9471E"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M362 46 C382 42, 398 44, 412 50"
            fill="none"
            stroke="#F15A24"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
        </svg>

        {/* Layer 2: Central Hand-Drawn Smartphone */}
        <PhoneArtwork />

        {/* Layer 3: Independently Floating Instagram Sketch Tile */}
        <InstagramFloatingTile />

        {/* Layer 4: Independently Floating YouTube Sketch Tile */}
        <YouTubeFloatingTile />

        {/* Layer 5: Stationary Hand-Drawn Megaphone */}
        <MegaphoneArtwork />

        {/* Layer 6: Animated Sound Waves Expanding from Megaphone Mouth */}
        <MegaphoneSoundWaves />
      </div>
    </div>
  );
}
