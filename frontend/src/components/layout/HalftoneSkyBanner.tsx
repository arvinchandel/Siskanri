import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export function HalftoneSkyBanner({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-halftone-sky border-2 border-ink rounded-2xl shadow-pixel-lg relative overflow-hidden ${className}`}
    >
      {/* Decorative retro pixel clouds overlay */}
      <svg
        className="pointer-events-none absolute top-4 right-8 w-36 opacity-25 hidden md:block"
        viewBox="0 0 120 48"
        shapeRendering="crispEdges"
      >
        <rect x="24" y="16" width="56" height="20" fill="#FFFFFF" />
        <rect x="36" y="6" width="32" height="14" fill="#FFFFFF" />
        <rect x="12" y="24" width="84" height="12" fill="#FFFFFF" />
      </svg>
      <div className="relative z-10">{children}</div>
    </section>
  );
}

export function IllustratedFooter({ onNavigate }: { onNavigate?: (path: string) => void }) {
  const { t } = useTranslation();

  return (
    <footer className="mt-16 border-t-2 border-ink bg-[#5C9CE6] text-ink relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-28 grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
        <div>
          <div className="inline-flex items-center gap-2 bg-cream-50 border-2 border-ink rounded-lg px-3 py-1.5 shadow-pixel-sm mb-3">
            <span className="inline-block w-3 h-3 bg-pastel-yellow border border-ink" />
            <span className="font-display font-bold text-sm">SISKANRI</span>
          </div>
          <p className="text-sm text-ink font-medium max-w-xs">
            {t("app.tagline")} — Accountable hostel repair triage with Whisper STT, Iris AI, and
            live priority scoring.
          </p>
        </div>

        <div>
          <h4 className="font-display text-xs uppercase tracking-wider mb-3 font-bold">Portals</h4>
          <ul className="space-y-1.5 text-sm font-medium">
            <li>
              <button type="button" onClick={() => onNavigate?.("/nearby")} className="hover:underline">
                Student Issue Feed
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate?.("/triage")} className="hover:underline">
                Warden Command Center
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate?.("/maintenance")} className="hover:underline">
                Maintenance Terminal
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-xs uppercase tracking-wider mb-3 font-bold">Architecture</h4>
          <ul className="space-y-1.5 text-sm font-medium">
            <li>FastAPI + Async SQLite/Postgres</li>
            <li>(I × S) + A Priority Engine</li>
            <li>Whisper Voice + Iris RAG</li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-xs uppercase tracking-wider mb-3 font-bold">Campus SLA</h4>
          <p className="text-sm font-medium">
            Every repaired ticket requires maintenance photo/note evidence + student confirmation before closing.
          </p>
        </div>
      </div>

      {/* Illustrated clouds + rolling green horizon */}
      <svg
        viewBox="0 0 1440 140"
        preserveAspectRatio="none"
        className="w-full h-24 sm:h-32 block -mt-16 relative z-0"
        aria-hidden="true"
      >
        <path
          d="M0,95 C140,40 280,65 360,88 C450,52 570,50 670,84 C770,40 940,35 1040,86 C1150,55 1310,60 1440,95 L1440,140 L0,140 Z"
          fill="#FBF7EA"
        />
        {/* Blue pixel tree */}
        <rect x="195" y="72" width="12" height="36" fill="#3D7CC9" />
        <circle cx="201" cy="64" r="24" fill="#4C8CD6" />
        <circle cx="182" cy="72" r="16" fill="#4C8CD6" />
        <circle cx="220" cy="72" r="16" fill="#4C8CD6" />
        {/* Warm red horizon shrubs */}
        <path
          d="M960,104 C990,82 1030,88 1060,102 C1090,80 1135,84 1165,100 C1210,75 1265,78 1310,102 L1440,98 L1440,115 L940,115 Z"
          fill="#E56F4B"
        />
        {/* Green campus meadow */}
        <path
          d="M0,105 C320,90 740,96 1440,102 L1440,140 L0,140 Z"
          fill="#7AA866"
          stroke="#1A1A1A"
          strokeWidth="2"
        />
      </svg>

      <div className="bg-[#7AA866] px-4 sm:px-6 pb-4 text-xs font-display flex flex-wrap items-center justify-between gap-2 text-ink">
        <span>© 2026 SISKANRI HOSTEL OPS</span>
        <span>BUILT WITH PIXEL-BRUTALIST ACCESSIBILITY</span>
      </div>
    </footer>
  );
}
