import { ArrowRight, Mic, ShieldAlert, Sparkles, Users, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { UserRole } from "../api/types";
import { HalftoneSkyBanner } from "../components/layout/HalftoneSkyBanner";
import { PixelAvatar } from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";

interface LandingPageProps {
  onNavigate: (path: string) => void;
  onQuickDemo: (email: string) => Promise<void>;
  currentUserRole?: UserRole;
}

export function LandingPage({ onNavigate, onQuickDemo, currentUserRole }: LandingPageProps) {
  const { t } = useTranslation();

  const portalTarget =
    currentUserRole === "WARDEN"
      ? "/triage"
      : currentUserRole === "STAFF"
      ? "/maintenance"
      : currentUserRole === "STUDENT"
      ? "/nearby"
      : "/login";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-8">
      {/* Hero Halftone Sky Banner + Bento Overlay */}
      <HalftoneSkyBanner className="p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 bg-pastel-yellow border-2 border-ink rounded-full px-3.5 py-1 shadow-pixel-sm font-display text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {t("landing.eyebrow")}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight pixel-outline-text">
              {t("landing.heroTitle")}
            </h1>

            <p className="bg-cream-50/95 border-2 border-ink rounded-xl p-4 shadow-pixel text-base sm:text-lg text-ink max-w-2xl">
              {t("landing.heroSubtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PixelButton
                variant="yellow"
                size="lg"
                onClick={() => onNavigate(portalTarget)}
              >
                {t("landing.ctaStart")}
                <ArrowRight className="w-4 h-4" />
              </PixelButton>
              <PixelButton
                variant="white"
                size="lg"
                onClick={() => onQuickDemo("kaustubh@siskanri.edu")}
              >
                {t("landing.ctaDemo")}
              </PixelButton>
            </div>
          </div>

          {/* Right Musmentor-style Bento Showcase */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            <PixelCard tone="yellow" className="col-span-1">
              <div className="font-arcade text-xl sm:text-2xl font-bold mb-1">(I×S)+A</div>
              <div className="font-display text-xs font-bold uppercase">{t("landing.statPriority")}</div>
              <p className="text-xs mt-2 text-ink-muted">
                Impact votes × severity weight + hourly age escalation.
              </p>
            </PixelCard>

            <PixelCard tone="cream" className="col-span-1">
              <div className="flex -space-x-2 mb-2">
                <PixelAvatar avatarId="side-coder" size={34} />
                <PixelAvatar avatarId="hoodie-ops" size={34} />
                <PixelAvatar avatarId="cap-warden" size={34} />
              </div>
              <div className="font-display text-xs font-bold">PIXEL AVATAR OPS</div>
              <p className="text-xs mt-1 text-ink-muted">
                10 Indian languages with consent-first state prompt.
              </p>
            </PixelCard>

            <PixelCard tone="pink" className="col-span-2">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-display text-xs font-bold uppercase flex items-center gap-1.5">
                  <Mic className="w-4 h-4" /> {t("landing.statVoice")}
                </span>
                <span className="font-mono text-[11px] bg-white border border-ink px-2 py-0.5 rounded font-bold">
                  READY
                </span>
              </div>
              <p className="text-xs">
                Speak in Hindi, Punjabi, Tamil, or English — Whisper extracts block, floor &amp; category
                while checking for duplicate tickets before submission.
              </p>
            </PixelCard>
          </div>
        </div>
      </HalftoneSkyBanner>

      {/* Role Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <PixelCard tone="cream" interactive onClick={() => onQuickDemo("kaustubh@siskanri.edu")}>
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-blue border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <Users className="w-5 h-5" />
            </span>
            <span className="font-mono text-xs border-2 border-ink bg-white px-2 py-0.5 rounded font-bold">
              ROLE: STUDENT
            </span>
          </div>
          <h3 className="font-display text-lg font-bold mb-1">{t("landing.bentoStudentsTitle")}</h3>
          <p className="text-sm text-ink-muted mb-4">{t("landing.bentoStudentsDesc")}</p>
          <span className="font-display text-xs font-bold underline">Demo as Kaustubh →</span>
        </PixelCard>

        <PixelCard tone="cream" interactive onClick={() => onQuickDemo("warden@siskanri.edu")}>
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-yellow border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <span className="font-mono text-xs border-2 border-ink bg-white px-2 py-0.5 rounded font-bold">
              ROLE: WARDEN
            </span>
          </div>
          <h3 className="font-display text-lg font-bold mb-1">{t("landing.bentoWardensTitle")}</h3>
          <p className="text-sm text-ink-muted mb-4">{t("landing.bentoWardensDesc")}</p>
          <span className="font-display text-xs font-bold underline">Demo as Warden →</span>
        </PixelCard>

        <PixelCard tone="cream" interactive onClick={() => onQuickDemo("ramesh.staff@siskanri.edu")}>
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-mint border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <Wrench className="w-5 h-5" />
            </span>
            <span className="font-mono text-xs border-2 border-ink bg-white px-2 py-0.5 rounded font-bold">
              ROLE: STAFF
            </span>
          </div>
          <h3 className="font-display text-lg font-bold mb-1">{t("landing.bentoStaffTitle")}</h3>
          <p className="text-sm text-ink-muted mb-4">{t("landing.bentoStaffDesc")}</p>
          <span className="font-display text-xs font-bold underline">Demo as Ramesh (Staff) →</span>
        </PixelCard>
      </section>
    </div>
  );
}
