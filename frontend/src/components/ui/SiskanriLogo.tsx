import { useId } from "react";

interface SiskanriMarkProps {
  size?: number;
  className?: string;
  withFrame?: boolean;
}

/**
 * Siskanri Brand Mark:
 * - Hostel gable & windows = shared campus living spaces
 * - Roof Checkmark-Wrench = repair accountability verified by students
 * - 4-point Bayer-dithered beacon star = priority clarity & resolved care
 */
export function SiskanriMark({
  size = 36,
  className = "",
  withFrame = false
}: SiskanriMarkProps) {
  const uid = useId().replace(/:/g, "");
  const densePat = `bayer-dense-${uid}`;
  const midPat = `bayer-mid-${uid}`;

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Siskanri Hostel Care emblem"
    >
      <defs>
        {/* 1-bit dense Bayer pixel-dot halftone */}
        <pattern id={densePat} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="2" height="2" fill="#111827" />
          <rect x="2" y="2" width="2" height="2" fill="#111827" />
        </pattern>
        {/* 1-bit open Bayer pixel-dot halftone */}
        <pattern id={midPat} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="1.5" height="1.5" fill="#111827" />
          <rect x="2" y="2" width="1.2" height="1.2" fill="#111827" />
        </pattern>
      </defs>

      {/* 4-Point Beacon Star above Roof Peak (1-bit halftone filled) */}
      <path
        d="M32 3 L34.5 10.5 L42 13 L34.5 15.5 L32 23 L29.5 15.5 L22 13 L29.5 10.5 Z"
        fill={`url(#${densePat})`}
        stroke="#111827"
        strokeWidth="1.6"
        strokeLinejoin="miter"
      />

      {/* Hostel Left Wall (Bayer-halftone shaded facade + dorm windows) */}
      <polygon
        points="12,30 32,40 32,57 12,47"
        fill="#F7F5EE"
        stroke="#111827"
        strokeWidth="2.4"
        strokeLinejoin="miter"
      />
      <polygon points="12,30 32,40 32,57 12,47" fill={`url(#${midPat})`} opacity="0.65" />

      {/* Hostel Right Wall (High-contrast cream facade + dorm windows + door) */}
      <polygon
        points="32,40 52,30 52,47 32,57"
        fill="#FFFFFF"
        stroke="#111827"
        strokeWidth="2.4"
        strokeLinejoin="miter"
      />
      <polygon points="32,48 52,38 52,47 32,57" fill={`url(#${midPat})`} opacity="0.45" />

      {/* Dorm Windows (Left wing) */}
      <polygon points="16,35 20,37 20,41 16,39" fill="#111827" />
      <polygon points="24,39 28,41 28,45 24,43" fill="#111827" />
      <polygon points="16,42 20,44 20,48 16,46" fill="#111827" />

      {/* Dorm Windows & Hostel Entryway (Right wing) */}
      <polygon points="36,41 40,39 40,43 36,45" fill="#111827" />
      <polygon points="44,37 48,35 48,39 44,41" fill="#111827" />
      <polygon points="38,48 43,45.5 43,51.5 38,54" fill="#111827" />

      {/* Isometric Pitched Roof (Shaded in 1-bit dense Bayer halftone) */}
      <polygon
        points="8,30 32,16 56,30 32,42"
        fill="#F7F5EE"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinejoin="miter"
      />
      <polygon points="32,16 56,30 32,42 20,36" fill={`url(#${densePat})`} opacity="0.85" />

      {/* Roof-Integrated Negative-Space Checkmark + Precision Wrench Head */}
      <path
        d="M23 28 L29.5 34.5 L42.5 21.5 A4.5 4.5 0 1 1 46 25 L31.5 39.5 C30.4 40.6 28.6 40.6 27.5 39.5 L19.5 31.5 Z"
        fill="#FFFFFF"
        stroke="#111827"
        strokeWidth="2.2"
        strokeLinejoin="miter"
      />
      {/* Open Wrench Jaw Bite */}
      <polygon points="43.5,20.5 47.5,18.5 45.5,22.5" fill="#111827" />
    </svg>
  );

  if (!withFrame) return svg;

  return (
    <span className="inline-flex items-center justify-center rounded-xl bg-cream-50 border-2 border-ink p-1 shadow-pixel-sm shrink-0">
      {svg}
    </span>
  );
}
