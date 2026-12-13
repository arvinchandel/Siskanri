import { motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  Globe,
  Lock,
  Megaphone,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsUp,
  Wrench,
  X,
  XCircle
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCampusPulseQuery } from "../api/hooks";
import type { UserRole } from "../api/types";
import type { CampusId } from "../data/campuses";

interface LandingPageProps {
  activeCampusId: CampusId;
  onNavigate: (path: string) => void;
  onQuickDemo: (email: string, campusId: CampusId) => Promise<void>;
  currentUserRole?: UserRole;
}

const WAVE_BAR_HEIGHTS = [
  24, 48, 34, 72, 92, 56, 38, 84, 62, 42, 96, 70, 36, 52, 88, 60, 32, 76,
  94, 50, 30, 68, 86, 44, 28, 64, 80, 48, 32, 58, 74, 40, 26, 46, 32, 22
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function LandingPage({
  activeCampusId,
  onNavigate,
  onQuickDemo,
  currentUserRole
}: LandingPageProps) {
  const { t } = useTranslation();
  const { data: pulse } = useCampusPulseQuery();
  const shouldReduceMotion = useReducedMotion();

  const fixedCount = pulse?.issues_fixed_this_month ?? 247;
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

  const revealProps = (delay = 0) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, ease: EASE_OUT_EXPO, delay }
        };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14 pb-16">
      {/* Asymmetric 2-Column Editorial Hero */}
      <section className="pt-10 pb-2 md:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left Column: Typography & Primary Actions */}
        <motion.div className="lg:col-span-6" {...revealProps(0.06)}>
          <div className="inline-flex items-center gap-2 bg-[#FAFAF7] border-[1.5px] border-[#141416] rounded-full px-3.5 py-1 shadow-[2px_2px_0px_#141416] font-mono text-[11px] font-bold tracking-wider text-[#141416]">
            <Sparkles className="w-3.5 h-3.5 text-[#141416]" />
            <span>{t("landing.eyebrow")}</span>
          </div>

          <h1 className="mt-5 font-display font-bold text-4xl md:text-5xl lg:text-[54px] leading-[1.08] tracking-tight text-[#141416] pixel-hero-accent">
            {t("landing.heroTitle")}
          </h1>

          <p className="font-sans text-base md:text-lg text-[#3F3F46] max-w-lg mt-5 leading-relaxed">
            {t("landing.heroSubtitle")}
          </p>

          <div className="mt-7 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => onNavigate(reportTarget)}
              className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#FACC15] text-[#141416] border-2 border-[#141416] rounded-xl px-5 py-3 shadow-[4px_4px_0px_#141416] font-display text-sm font-bold uppercase tracking-wide"
            >
              {t("landing.ctaStart")}
            </button>
            <button
              type="button"
              onClick={() => onQuickDemo("kaustubh@siskanri.edu", activeCampusId)}
              className="tactile-btn inline-flex items-center justify-center gap-2 bg-white text-[#141416] border-2 border-[#141416] rounded-xl px-5 py-3 shadow-[4px_4px_0px_#141416] font-display text-sm font-bold uppercase tracking-wide"
            >
              {t("landing.ctaDemo")}
            </button>
          </div>

          <p className="mt-6 text-xs font-mono text-[#52525B]">
            ✦ {fixedCount} hostel issues resolved this week across Rajpura &amp; Baddi campuses
          </p>
        </motion.div>

        {/* Right Column: IRIS_VOICE.EXE Retro OS Window */}
        <motion.div className="lg:col-span-6" {...revealProps(0.12)}>
          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[6px_6px_0px_#141416] overflow-hidden">
            {/* Classic Retro Title Bar */}
            <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between gap-2.5 bg-[#F4F3EE]">
              <span
                aria-hidden="true"
                className="w-4 h-4 border-[1.5px] border-[#141416] bg-white rounded-[2px] flex items-center justify-center shrink-0"
              >
                <X className="w-2.5 h-2.5 text-[#141416]" strokeWidth={2.5} />
              </span>
              <div className="flex-1 h-3 retro-pinstripes opacity-85" />
              <span className="font-mono text-[11px] font-bold tracking-wider text-[#141416] px-1.5 shrink-0">
                IRIS_VOICE.EXE
              </span>
              <div className="flex-1 h-3 retro-pinstripes opacity-85" />
              <span
                aria-hidden="true"
                className="w-4 h-4 border-[1.5px] border-[#141416] bg-white rounded-[2px] flex items-center justify-center shrink-0"
              >
                <Square className="w-2.5 h-2.5 text-[#141416]" strokeWidth={2.5} />
              </span>
            </div>

            {/* Main Viewport with Isometric Hostel Pixel Art */}
            <div className="p-4 pb-3">
              <div className="rounded-lg border-2 border-[#141416] bg-gradient-to-b from-[#E0F2FE] to-[#F0F9FF] relative overflow-hidden p-3 sm:p-4">
                <img
                  src="/assets/isometric-hostel.png"
                  alt="Isometric pixel-art Chitkara hostel building with rooftop solar panels and students"
                  style={{ imageRendering: "pixelated" }}
                  className="w-full h-56 sm:h-64 object-contain mx-auto select-none"
                />

                {/* Floating Callout Tags */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute left-3 top-4 sm:left-4 sm:top-6 bg-white border-[1.5px] border-[#141416] text-[11px] font-mono font-semibold text-[#141416] px-2.5 py-1 rounded shadow-[2px_2px_0px_#141416]"
                >
                  Wi-Fi • Room 610
                </motion.div>

                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                  className="absolute right-3 top-12 sm:right-4 sm:top-14 bg-white border-[1.5px] border-[#141416] text-[11px] font-mono font-semibold text-[#141416] px-2.5 py-1 rounded shadow-[2px_2px_0px_#141416] flex items-center gap-1.5"
                >
                  <span className="w-2 h-2 rounded-full bg-pastel-mint border border-[#141416] inline-block" />
                  AC Repaired
                </motion.div>
              </div>
            </div>

            {/* Voice Strip */}
            <div className="px-4 py-3 border-t-2 border-[#141416] bg-white">
              <div
                className="h-7 flex items-center justify-between gap-[3px] px-1"
                aria-hidden="true"
              >
                {WAVE_BAR_HEIGHTS.map((pct, idx) => (
                  <span
                    key={idx}
                    className="iris-wave-bar flex-1 max-w-[4px] rounded-[1px] bg-[#141416]"
                    style={{
                      height: `${pct}%`,
                      animationDelay: `${(idx % 9) * 0.14}s`
                    }}
                  />
                ))}
              </div>

              <div className="mt-2.5 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="bg-skyhalftone text-white border-[1.5px] border-[#141416] px-2.5 py-0.5 rounded font-mono text-[11px] font-bold tracking-wide">
                    IRIS VOICE AI • READY
                  </span>
                  <span className="bg-white text-[#141416] border-[1.5px] border-[#141416] px-2.5 py-0.5 rounded font-sans text-[11px] font-medium">
                    Hindi • Punjabi • Tamil • English
                  </span>
                </div>
                <span className="text-[11px] font-sans text-[#52525B]">
                  Speak naturally to report instantly.
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Balanced 3-Column Role Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            role: "STUDENT",
            title: t("landing.bentoStudentsTitle"),
            desc: t("landing.bentoStudentsDesc"),
            cta: "Open Student View →",
            email: "kaustubh@siskanri.edu",
            icon: Megaphone,
            iconBg: "bg-pastel-blue",
            delay: 0.18
          },
          {
            role: "WARDEN",
            title: t("landing.bentoWardensTitle"),
            desc: t("landing.bentoWardensDesc"),
            cta: "Open Warden View →",
            email: "warden@siskanri.edu",
            icon: ShieldAlert,
            iconBg: "bg-[#FACC15]",
            delay: 0.24
          },
          {
            role: "STAFF",
            title: t("landing.bentoStaffTitle"),
            desc: t("landing.bentoStaffDesc"),
            cta: "Open Technician View →",
            email: "ramesh.staff@siskanri.edu",
            icon: Wrench,
            iconBg: "bg-pastel-mint",
            delay: 0.3
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.role} {...revealProps(card.delay)} className="h-full">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onQuickDemo(card.email, activeCampusId)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onQuickDemo(card.email, activeCampusId);
                  }
                }}
                className="h-full rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-6 shadow-[4px_4px_0px_#141416] flex flex-col justify-between cursor-pointer tactile-btn"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`w-10 h-10 rounded-lg ${card.iconBg} border-[1.5px] border-[#141416] flex items-center justify-center shadow-[2px_2px_0px_#141416]`}
                    >
                      <Icon className="w-5 h-5 text-[#141416]" />
                    </span>
                    <span className="font-mono text-[11px] border-[1.5px] border-[#141416] bg-white px-2.5 py-0.5 rounded font-bold text-[#141416]">
                      {card.role}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#141416] mb-1.5">
                    {card.title}
                  </h3>
                  <p className="font-sans text-[15px] text-[#3F3F46] leading-relaxed mb-5">
                    {card.desc}
                  </p>
                </div>
                <span className="font-sans text-sm font-bold text-skyhalftone underline underline-offset-4">
                  {card.cta}
                </span>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* 1. Live Campus Pulse Bar (Social Proof) */}
      <section
        aria-label="Live Campus Pulse"
        className="bg-[#FACC15] border-2 border-[#141416] rounded-xl shadow-[4px_4px_0px_#141416] p-5"
      >
        <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
          <span className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#141416]">
            <span className="h-2.5 w-2.5 bg-pastel-mint border border-[#141416] inline-block animate-pulse" />
            LIVE CAMPUS PULSE
          </span>
          <span className="font-mono text-[11px] font-bold bg-white border-[1.5px] border-[#141416] px-2.5 py-0.5 rounded shadow-[2px_2px_0px_#141416]">
            REAL-TIME TELEMETRY
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-[#FAFAF7] border-2 border-[#141416] rounded-xl p-4 shadow-[3px_3px_0px_#141416]">
            <div className="text-xs font-mono font-bold uppercase text-[#52525B]">
              Issues Fixed This Month
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#141416] mt-1">
              {fixedCount}
            </div>
          </div>
          <div className="bg-[#FAFAF7] border-2 border-[#141416] rounded-xl p-4 shadow-[3px_3px_0px_#141416]">
            <div className="text-xs font-mono font-bold uppercase text-[#52525B]">
              Avg Resolution Time
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#141416] mt-1">
              {avgHrs} hrs
            </div>
          </div>
          <div className="bg-[#FAFAF7] border-2 border-[#141416] rounded-xl p-4 shadow-[3px_3px_0px_#141416]">
            <div className="text-xs font-mono font-bold uppercase text-[#52525B]">
              Student-Verified Rate
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#141416] mt-1">
              {verifiedPct}%
            </div>
          </div>
          <div className="bg-[#FAFAF7] border-2 border-[#141416] rounded-xl p-4 shadow-[3px_3px_0px_#141416]">
            <div className="text-xs font-mono font-bold uppercase text-[#52525B]">
              Active Campuses
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-[#141416] mt-1.5">
              {campusCount} (Rajpura &amp; Baddi)
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Step Visual Flow ("How Siskanri Works") */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider bg-pastel-blue border-[1.5px] border-[#141416] px-2.5 py-0.5 rounded shadow-[2px_2px_0px_#141416]">
              4-STEP WORKFLOW
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141416] mt-2">
              How Siskanri Works
            </h2>
          </div>
          <p className="font-sans text-sm text-[#3F3F46] max-w-md">
            Every complaint stays visible on one trackable record until you verify the fix.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
              badgeBg: "bg-[#FACC15]"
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
              <div
                key={step.num}
                className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-5 shadow-[4px_4px_0px_#141416] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-display text-lg font-bold text-[#141416]">
                      {step.num}
                    </span>
                    <span
                      className={`w-9 h-9 rounded-lg ${step.badgeBg} border-[1.5px] border-[#141416] flex items-center justify-center shadow-[2px_2px_0px_#141416]`}
                    >
                      <Icon className="w-4 h-4 text-[#141416]" />
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#141416] mb-1.5">
                    {step.title}
                  </h3>
                  <p className="font-sans text-sm text-[#3F3F46] leading-relaxed">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. "Old Way vs. Siskanri" Comparison Table */}
      <section className="space-y-5">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider bg-pastel-pink border-[1.5px] border-[#141416] px-2.5 py-0.5 rounded shadow-[2px_2px_0px_#141416]">
            WHY SWITCH
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141416] mt-2">
            Old Way vs. Siskanri
          </h2>
        </div>

        <div className="bg-[#FAFAF7] border-2 border-[#141416] rounded-xl shadow-[4px_4px_0px_#141416] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 border-b-2 border-[#141416]">
            <div className="p-4 sm:p-5 bg-[#EFECE2] border-b-2 md:border-b-0 md:border-r-2 border-[#141416] flex items-center gap-2.5">
              <XCircle className="w-5 h-5 text-pastel-coral shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#141416]">
                WhatsApp Groups &amp; Paper Registers
              </h3>
            </div>
            <div className="p-4 sm:p-5 bg-pastel-mint flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#141416] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#141416]">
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
                idx < 3 ? "border-b-2 border-[#141416]" : ""
              }`}
            >
              <div className="p-4 sm:p-5 md:border-r-2 border-[#141416] bg-[#FAFAF7] flex items-start gap-2.5 text-sm sm:text-[15px] text-[#3F3F46]">
                <span className="font-mono font-bold text-pastel-coral mt-0.5">✕</span>
                <span>{oldText}</span>
              </div>
              <div className="p-4 sm:p-5 bg-white flex items-start gap-2.5 text-sm sm:text-[15px] text-[#141416] font-medium">
                <span className="font-mono font-bold text-[#141416] bg-pastel-mint border border-[#141416] px-1.5 rounded text-xs mt-0.5">
                  ✓
                </span>
                <span>{newText}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Trust & Privacy Strip */}
      <section className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
        {[
          { label: "No Duplicate Spam", icon: ShieldCheck, bg: "bg-pastel-mint" },
          { label: "Warden-Only Privacy Option", icon: Lock, bg: "bg-[#FACC15]" },
          { label: "Regional Language Support", icon: Globe, bg: "bg-pastel-blue" }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`inline-flex items-center gap-2 ${item.bg} border-2 border-[#141416] rounded-xl px-4 py-2 shadow-[3px_3px_0px_#141416] font-display text-xs sm:text-sm font-bold text-[#141416]`}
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
