import { MapPin, Mic, ShieldAlert, Sparkles, Users, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { UserRole } from "../api/types";
import { HalftoneSkyBanner } from "../components/layout/HalftoneSkyBanner";
import { PixelAvatar } from "../components/ui/PixelAvatar";
import { PixelButton, PixelCard } from "../components/ui/PixelPrimitives";
import type { CampusId } from "../data/campuses";

interface LandingPageProps {
  activeCampusId: CampusId;
  onNavigate: (path: string) => void;
  onQuickDemo: (email: string, campusId: CampusId) => Promise<void>;
  currentUserRole?: UserRole;
}

export function LandingPage({
  activeCampusId,
  onNavigate,
  onQuickDemo,
  currentUserRole
}: LandingPageProps) {
  const { t } = useTranslation();

  const reportTarget =
    currentUserRole === "STUDENT"
      ? "/report"
      : currentUserRole === "WARDEN"
      ? "/triage"
      : currentUserRole === "STAFF"
      ? "/maintenance"
      : "/login";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <HalftoneSkyBanner className="p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 bg-pastel-yellow border-2 border-ink rounded-full px-3.5 py-1 shadow-pixel-sm font-display text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {t("landing.eyebrow")}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight pixel-outline-text">
              {t("landing.heroTitle")}
            </h1>

            <p className="bg-white/95 border-2 border-ink rounded-xl p-5 shadow-pixel text-base text-ink max-w-2xl leading-relaxed">
              {t("landing.heroSubtitle")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PixelButton
                variant="yellow"
                size="lg"
                onClick={() => onNavigate(reportTarget)}
              >
                {t("landing.ctaStart")}
              </PixelButton>
              <PixelButton
                variant="white"
                size="lg"
                onClick={() => onQuickDemo("kaustubh@siskanri.edu", activeCampusId)}
              >
                {t("landing.ctaDemo")}
              </PixelButton>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <PixelCard tone="yellow" className="col-span-1 p-5">
              <h3 className="font-display text-base font-bold uppercase text-ink mb-2">
                {t("landing.bentoUrgentTitle")}
              </h3>
              <p className="text-[15px] text-ink leading-relaxed">
                {t("landing.bentoUrgentDesc")}
              </p>
            </PixelCard>

            <PixelCard tone="white" className="col-span-1 p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex -space-x-2">
                  <PixelAvatar avatarId="side-coder" size={32} />
                  <PixelAvatar avatarId="hoodie-ops" size={32} />
                  <PixelAvatar avatarId="cap-warden" size={32} />
                </div>
                <MapPin className="w-4 h-4 text-skyhalftone shrink-0" />
              </div>
              <h3 className="font-display text-base font-bold uppercase text-ink mb-1.5">
                {t("landing.bentoCampusTitle")}
              </h3>
              <p className="text-[15px] text-ink-muted leading-relaxed">
                {t("landing.bentoCampusDesc")}
              </p>
            </PixelCard>

            <PixelCard tone="pink" className="col-span-2 p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-display text-base font-bold uppercase flex items-center gap-2 text-ink">
                  <Mic className="w-4 h-4 shrink-0" /> {t("landing.bentoVoiceTitle")}
                </h3>
                <span className="font-display text-xs bg-white border border-ink px-2.5 py-0.5 rounded font-bold">
                  READY
                </span>
              </div>
              <p className="text-[15px] text-ink leading-relaxed">
                {t("landing.bentoVoiceDesc")}
              </p>
            </PixelCard>
          </div>
        </div>
      </HalftoneSkyBanner>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <PixelCard
          tone="white"
          interactive
          onClick={() => onQuickDemo("kaustubh@siskanri.edu", activeCampusId)}
          className="p-6"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-blue border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <Users className="w-5 h-5" />
            </span>
            <span className="font-display text-xs border border-ink bg-cream-100 px-2.5 py-0.5 rounded font-bold">
              STUDENT
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-ink mb-1.5">
            {t("landing.bentoStudentsTitle")}
          </h3>
          <p className="text-[15px] text-ink-muted mb-4">{t("landing.bentoStudentsDesc")}</p>
          <span className="text-sm font-bold text-skyhalftone underline">Open Student View →</span>
        </PixelCard>

        <PixelCard
          tone="white"
          interactive
          onClick={() => onQuickDemo("warden@siskanri.edu", activeCampusId)}
          className="p-6"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-yellow border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <span className="font-display text-xs border border-ink bg-cream-100 px-2.5 py-0.5 rounded font-bold">
              WARDEN
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-ink mb-1.5">
            {t("landing.bentoWardensTitle")}
          </h3>
          <p className="text-[15px] text-ink-muted mb-4">{t("landing.bentoWardensDesc")}</p>
          <span className="text-sm font-bold text-skyhalftone underline">Open Warden View →</span>
        </PixelCard>

        <PixelCard
          tone="white"
          interactive
          onClick={() => onQuickDemo("ramesh.staff@siskanri.edu", activeCampusId)}
          className="p-6"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="w-10 h-10 rounded-lg bg-pastel-mint border-2 border-ink flex items-center justify-center shadow-pixel-sm">
              <Wrench className="w-5 h-5" />
            </span>
            <span className="font-display text-xs border border-ink bg-cream-100 px-2.5 py-0.5 rounded font-bold">
              STAFF
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-ink mb-1.5">
            {t("landing.bentoStaffTitle")}
          </h3>
          <p className="text-[15px] text-ink-muted mb-4">{t("landing.bentoStaffDesc")}</p>
          <span className="text-sm font-bold text-skyhalftone underline">Open Technician View →</span>
        </PixelCard>
      </section>
    </div>
  );
}
