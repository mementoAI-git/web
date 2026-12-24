import { useId } from "react";
import "./error-art.css";

/**
 * Illustrations for the error pages, drawn like the Swift dock's art: glossy objects with soft
 * shadows. 404 is the Topics compass searching, its needle swinging; the crash page is the
 * Stories photo torn and held together with a plaster.
 */

/** A compass whose needle keeps swinging, looking for the page, on a dotted trail that runs out. */
export function LostCompassArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  // Reduced motion: the needle rests instead of swinging.
  const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return (
    <svg viewBox="0 0 220 170" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6D58A" />
          <stop offset=".5" stopColor="#C9963A" />
          <stop offset="1" stopColor="#8E6421" />
        </linearGradient>
        <radialGradient id={`${id}-face`} cx=".45" cy=".35" r=".7">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E7ECF3" />
        </radialGradient>
        <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* The trail it followed, ending in the open. */}
      <path
        className="error-art-trail"
        d="M14 150c18-4 30-14 44-12s20 14 34 10"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 9"
      />
      <path d="M180 34c4-7 15-6 15 2 0 6-7 6-7 12" stroke="#FD661A" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="188" cy="57" r="2.4" fill="#FD661A" />

      <g transform="translate(118 86)">
        <ellipse cx="0" cy="66" rx="44" ry="7" fill="#000" opacity=".12" />
        <rect x="-8" y="-64" width="16" height="13" rx="5" fill={`url(#${id}-rim)`} />
        <circle r="56" fill={`url(#${id}-rim)`} />
        <circle r="46" fill={`url(#${id}-face)`} stroke="#7A5418" strokeWidth="1.2" />
        <g stroke="#5B6474" strokeLinecap="round">
          <path d="M0-38v8M0 30v8M-38 0h8M30 0h8" strokeWidth="3.5" />
          <path d="M-27-27l4 4M23 23l4 4M27-27l-4 4M-23 23l-4 4" strokeWidth="2" />
        </g>
        <g transform={still ? "rotate(20)" : undefined}>
          {still ? null : (
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-28;46;30;-60;-28"
              keyTimes="0;0.35;0.55;0.8;1"
              calcMode="spline"
              keySplines=".45 0 .25 1;.45 0 .25 1;.45 0 .25 1;.45 0 .25 1"
              dur="3.6s"
              repeatCount="indefinite"
            />
          )}
          <path d="M0 0l19-29-11 34z" fill="#E8453C" />
          <path d="M0 0l19-29-27 25z" fill="#FF7067" />
          <path d="M0 0l-19 29 11-34z" fill="#2F3A56" />
        </g>
        <circle r="5" fill="#C9963A" stroke="#7A5418" strokeWidth="1.2" />
        <ellipse cx="-9" cy="-24" rx="32" ry="17" fill={`url(#${id}-gloss)`} opacity=".7" />
      </g>
    </svg>
  );
}

/** Two photos, the front one torn across and held with a plaster. */
export function TornPhotoArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 220 170" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4B3B78" />
          <stop offset=".55" stopColor="#E86A3A" />
          <stop offset="1" stopColor="#FFC46B" />
        </linearGradient>
        <linearGradient id={`${id}-sky2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8FB6E8" />
          <stop offset="1" stopColor="#D9E8F7" />
        </linearGradient>
        <linearGradient id={`${id}-plaster`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7D9B5" />
          <stop offset="1" stopColor="#E9BE8E" />
        </linearGradient>
        <clipPath id={`${id}-left`}>
          <path d="M-40-60H6l-8 18 10 14-9 16 9 14-8 18 6 40h-46z" />
        </clipPath>
        <clipPath id={`${id}-right`}>
          <path d="M6-60h44v140H6l-6-40 8-18-9-14 9-16-10-14z" />
        </clipPath>
      </defs>

      <ellipse cx="110" cy="140" rx="60" ry="6" fill="#000" opacity=".12" />

      {/* The photo behind, tilted the other way. */}
      <g transform="translate(86 80) rotate(-11)">
        <rect x="-38" y="-48" width="76" height="90" rx="5" fill="#000" opacity=".1" transform="translate(1.5 4)" />
        <rect x="-38" y="-48" width="76" height="90" rx="5" fill="#FBFAF6" stroke="#D9D4C8" strokeWidth="1.4" />
        <rect x="-30" y="-40" width="60" height="54" fill={`url(#${id}-sky2)`} />
        <path d="M-30 0c11-8 22-6 31 0s20 3 29-3v17h-60z" fill="#6E9A6A" />
      </g>

      {/* The front photo, in two pieces. */}
      <g transform="translate(126 78) rotate(7)">
        <rect x="-40" y="-50" width="80" height="94" rx="5" fill="#000" opacity=".16" transform="translate(1.5 5)" />
        <g className="error-art-piece-left" clipPath={`url(#${id}-left)`}>
          <PhotoFace sky={`url(#${id}-sky)`} />
        </g>
        <g className="error-art-piece-right" clipPath={`url(#${id}-right)`}>
          <PhotoFace sky={`url(#${id}-sky)`} />
        </g>
        {/* The plaster across the tear. */}
        <g transform="translate(4 -6) rotate(-24)">
          <rect x="-26" y="-9" width="52" height="18" rx="9" fill={`url(#${id}-plaster)`} stroke="#C99A68" strokeWidth="1" />
          <rect x="-9" y="-6" width="18" height="12" rx="3" fill="#F3CDA2" />
          <g fill="#C99A68">
            <circle cx="-18" cy="-3" r="1" />
            <circle cx="-18" cy="3" r="1" />
            <circle cx="18" cy="-3" r="1" />
            <circle cx="18" cy="3" r="1" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function PhotoFace({ sky }: { sky: string }) {
  return (
    <>
      <rect x="-40" y="-50" width="80" height="94" rx="5" fill="#fff" stroke="#D9D4C8" strokeWidth="1.4" />
      <rect x="-32" y="-42" width="64" height="58" fill={sky} />
      <circle cx="8" cy="-2" r="9" fill="#FFE3A3" />
      <path d="M-32 4c11-8 20-9 31-4s20 3 33-4v20h-64z" fill="#3A2A4E" />
      <path d="M-20 31h30" stroke="#9B958A" strokeWidth="2.6" strokeLinecap="round" />
    </>
  );
}
