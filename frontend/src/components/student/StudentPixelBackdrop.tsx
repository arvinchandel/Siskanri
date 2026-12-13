import type { CampusId } from "../../data/campuses";

function PixelSparkleSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="4" fill="#141416" />
      <rect x="7" y="11" width="2" height="4" fill="#141416" />
      <rect x="1" y="7" width="4" height="2" fill="#141416" />
      <rect x="11" y="7" width="4" height="2" fill="#141416" />
      <rect x="7" y="7" width="2" height="2" fill="#FACC15" />
    </svg>
  );
}

function PixelCampusSkylineSvg({ className = "w-56 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 64"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Horizon ground */}
      <rect x="0" y="60" width="160" height="4" fill="#141416" />
      {/* Left low hostel wing */}
      <rect x="8" y="34" width="38" height="26" fill="none" stroke="#141416" strokeWidth="2" />
      <rect x="14" y="40" width="5" height="5" fill="#141416" />
      <rect x="24" y="40" width="5" height="5" fill="#141416" />
      <rect x="34" y="40" width="5" height="5" fill="#141416" />
      <rect x="14" y="50" width="5" height="5" fill="#141416" />
      <rect x="34" y="50" width="5" height="5" fill="#141416" />
      {/* Center tall tower */}
      <rect x="52" y="16" width="52" height="44" fill="none" stroke="#141416" strokeWidth="2" />
      <rect x="64" y="10" width="28" height="6" fill="none" stroke="#141416" strokeWidth="2" />
      <rect x="77" y="2" width="2" height="8" fill="#141416" />
      <rect x="60" y="24" width="6" height="6" fill="#141416" />
      <rect x="75" y="24" width="6" height="6" fill="#141416" />
      <rect x="90" y="24" width="6" height="6" fill="#141416" />
      <rect x="60" y="36" width="6" height="6" fill="#141416" />
      <rect x="75" y="36" width="6" height="6" fill="#141416" />
      <rect x="90" y="36" width="6" height="6" fill="#141416" />
      <rect x="73" y="48" width="10" height="12" fill="#141416" />
      {/* Right tree + wing */}
      <rect x="110" y="28" width="34" height="32" fill="none" stroke="#141416" strokeWidth="2" />
      <rect x="118" y="36" width="5" height="5" fill="#141416" />
      <rect x="131" y="36" width="5" height="5" fill="#141416" />
      <rect x="118" y="46" width="5" height="5" fill="#141416" />
      <rect x="131" y="46" width="5" height="5" fill="#141416" />
      {/* Pixel cloud */}
      <rect x="18" y="12" width="16" height="4" fill="#141416" />
      <rect x="22" y="8" width="8" height="4" fill="#141416" />
    </svg>
  );
}

export function StudentPixelBackdrop({ activeCampusId }: { activeCampusId: CampusId }) {
  const coordStamp =
    activeCampusId === "chitkara-hp"
      ? "SYS.BADDI // 30.96°N"
      : "SYS.RAJPURA // 30.51°N";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle 24x24 architectural pixel dot-grid */}
      <div className="absolute inset-0 bg-student-dot-grid" />

      {/* 4 Outer Margin Registration Crosshairs & Micro-Copy */}
      <div className="hidden md:flex fixed top-24 left-4 items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#141416] opacity-25">
        <span className="font-bold text-xs">+</span>
        <span>SISKANRI // EDITORIAL OS</span>
      </div>
      <div className="hidden md:flex fixed top-24 right-4 items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#141416] opacity-25">
        <span>FRAME 16:9 · 1-BIT</span>
        <span className="font-bold text-xs">+</span>
      </div>
      <div className="hidden md:flex fixed bottom-3 left-4 items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#141416] opacity-25">
        <span className="font-bold text-xs">+</span>
        <span>{coordStamp}</span>
      </div>
      <div className="hidden md:flex fixed bottom-3 right-4 items-center gap-1.5 font-mono text-[10px] tracking-wider text-[#141416] opacity-25">
        <span>VER. 2.4</span>
        <span className="font-bold text-xs">+</span>
      </div>

      {/* Subtle drifting 1-bit pixel sparkles in outer margins */}
      <div className="hidden xl:block absolute top-36 left-7 opacity-[0.11] pixel-sparkle-drift">
        <PixelSparkleSvg className="w-5 h-5" />
      </div>
      <div
        className="hidden xl:block absolute top-64 right-8 opacity-[0.10] pixel-sparkle-drift"
        style={{ animationDelay: "2.5s" }}
      >
        <PixelSparkleSvg className="w-4 h-4" />
      </div>
      <div
        className="hidden xl:block absolute bottom-32 left-10 opacity-[0.09] pixel-sparkle-drift"
        style={{ animationDelay: "5s" }}
      >
        <PixelSparkleSvg className="w-4 h-4" />
      </div>

      {/* Faint dithered halftone gradient strip along bottom edge */}
      <div className="absolute bottom-0 inset-x-0 h-14 bg-pixel-dither-strip opacity-55" />

      {/* Delicate pixel-art campus skyline silhouette anchored bottom-right */}
      <div className="hidden lg:block absolute bottom-0 right-12 opacity-[0.09]">
        <PixelCampusSkylineSvg className="w-60 h-24" />
      </div>
    </div>
  );
}
