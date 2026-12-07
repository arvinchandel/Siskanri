import {
  Camera,
  CheckCircle2,
  Globe,
  Lock,
  MapPin,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Users,
  Wrench,
  XCircle
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCampusPulseQuery } from "../api/hooks";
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
  const { data: pulse } = useCampusPulseQuery();

  const fixedCount = pulse?.issues_fixed_this_month ?? 128;
  const avgHrs = pulse?.avg_resolution_hours ?? 4.8;
  const verifiedPct = pulse?.student_verified_rate ?? 94.2;
  const campusCount = pulse?.active_campuses ?? 2;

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

      {/* 1. Live Campus Pulse Bar (Social Proof) */}
      <section aria-label="Live Campus Pulse" className="bg-pastel-yellow border-2 border-ink rounded-2xl shadow-pixel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-ink">
            <span className="h-2.5 w-2.5 bg-pastel-mint border border-ink inline-block animate-pulse" />
            LIVE CAMPUS PULSE
          </span>
          <span className="font-mono text-xs font-bold bg-white border border-ink px-2.5 py-0.5 rounded shadow-pixel-sm">
            REAL-TIME MYSQL TELEMETRY
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border-2 border-ink rounded-xl p-3.5 shadow-pixel-sm">
            <div className="text-xs font-display font-bold uppercase text-ink-muted">
              Issues Fixed This Month
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1">
              {fixedCount}
            </div>
          </div>
          <div className="bg-white border-2 border-ink rounded-xl p-3.5 shadow-pixel-sm">
            <div className="text-xs font-display font-bold uppercase text-ink-muted">
              Avg Resolution Time
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1">
              {avgHrs} hrs
            </div>
          </div>
          <div className="bg-white border-2 border-ink rounded-xl p-3.5 shadow-pixel-sm">
            <div className="text-xs font-display font-bold uppercase text-ink-muted">
              Student-Verified Rate
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1">
              {verifiedPct}%
            </div>
          </div>
          <div className="bg-white border-2 border-ink rounded-xl p-3.5 shadow-pixel-sm">
            <div className="text-xs font-display font-bold uppercase text-ink-muted">
              Active Campuses
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-ink mt-1.5">
              {campusCount} (Rajpura &amp; Baddi)
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Step Visual Flow ("How Siskanri Works") */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="font-display text-xs font-bold uppercase tracking-wider bg-pastel-blue border border-ink px-2.5 py-0.5 rounded shadow-pixel-sm">
              4-STEP WORKFLOW
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
              How Siskanri Works
            </h2>
          </div>
          <p className="text-sm text-ink-muted max-w-md">
            Every complaint stays visible on one trackable record until you verify the fix.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              num: "01.",
              title: "Speak or Type",
              desc: "Log a complaint in English or your regional language.",
              icon: Mic,
              badgeBg: "bg-pastel-pink"
            },
            {
              num: "02.",
              title: "Floor Upvotes (+1)",
              desc: "Neighbors back up shared issues so urgent problems rise first.",
              icon: ThumbsUp,
              badgeBg: "bg-pastel-yellow"
            },
            {
              num: "03.",
              title: "Staff Fixes + Photo",
              desc: "Maintenance repairs it and uploads proof of work.",
              icon: Camera,
              badgeBg: "bg-pastel-blue"
            },
            {
              num: "04.",
              title: "You Confirm Closure",
              desc: "Tickets only close when you verify it's actually fixed.",
              icon: CheckCircle2,
              badgeBg: "bg-pastel-mint"
            }
          ].map((step) => {
            const Icon = step.icon;
            return (
              <PixelCard key={step.num} tone="white" className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-display text-lg font-bold text-ink">{step.num}</span>
                    <span
                      className={`w-9 h-9 rounded-lg ${step.badgeBg} border-2 border-ink flex items-center justify-center shadow-pixel-sm`}
                    >
                      <Icon className="w-4 h-4 text-ink" />
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-ink mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{step.desc}</p>
                </div>
              </PixelCard>
            );
          })}
        </div>
      </section>

      {/* 3. "Old Way vs. Siskanri" Comparison Table */}
      <section className="space-y-4">
        <div>
          <span className="font-display text-xs font-bold uppercase tracking-wider bg-pastel-pink border border-ink px-2.5 py-0.5 rounded shadow-pixel-sm">
            WHY SWITCH
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-2">
            Old Way vs. Siskanri
          </h2>
        </div>

        <div className="bg-white border-2 border-ink rounded-2xl shadow-pixel overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 border-b-2 border-ink">
            <div className="p-4 sm:p-5 bg-cream-200 border-b-2 md:border-b-0 md:border-r-2 border-ink flex items-center gap-2.5">
              <XCircle className="w-5 h-5 text-pastel-coral shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                WhatsApp Groups &amp; Paper Registers
              </h3>
            </div>
            <div className="p-4 sm:p-5 bg-pastel-mint flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-ink shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                Siskanri Hostel Care
              </h3>
            </div>
          </div>

          {[
            [
              "Lost messages across noisy hostel chat groups and handwritten logbooks",
              "One trackable ticket ID shared across your entire floor"
            ],
            [
              "No tracking — students keep calling the warden to ask who is assigned",
              "Live 8-step status bar with assigned technician & SLA timer"
            ],
            [
              "Marked \"closed\" on paper without any actual repair or proof",
              "Mandatory repair notes or photo proof before verification"
            ],
            [
              "5 students report the same leak separately with zero combined urgency",
              "Smart duplicate check + floor upvotes (+1) escalate urgent fixes first"
            ]
          ].map(([oldText, newText], idx) => (
            <div
              key={idx}
              className={`grid grid-cols-1 md:grid-cols-2 ${
                idx < 3 ? "border-b-2 border-ink" : ""
              }`}
            >
              <div className="p-4 sm:p-5 md:border-r-2 border-ink bg-cream-50 flex items-start gap-2.5 text-sm sm:text-[15px] text-ink-muted">
                <span className="font-display font-bold text-pastel-coral mt-0.5">✕</span>
                <span>{oldText}</span>
              </div>
              <div className="p-4 sm:p-5 bg-white flex items-start gap-2.5 text-sm sm:text-[15px] text-ink font-medium">
                <span className="font-display font-bold text-ink bg-pastel-mint border border-ink px-1.5 rounded text-xs mt-0.5">
                  ✓
                </span>
                <span>{newText}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Trust & Privacy Strip */}
      <section className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {[
          { label: "No Duplicate Spam", icon: ShieldCheck, bg: "bg-pastel-mint" },
          { label: "Warden-Only Privacy Option", icon: Lock, bg: "bg-pastel-yellow" },
          { label: "Regional Language Support", icon: Globe, bg: "bg-pastel-blue" }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`inline-flex items-center gap-2 ${item.bg} border-2 border-ink rounded-full px-4 py-2 shadow-pixel-sm font-display text-xs sm:text-sm font-bold text-ink`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </div>
          );
        })}
      </section>
    </div>
  );
}
