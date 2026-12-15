import { Clock } from "lucide-react";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { IssueStatus, ScoreBreakdown } from "../../api/types";

interface PixelCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
  tone?: "cream" | "white" | "yellow" | "pink" | "sage" | "blue" | "dark";
}

const TONE_MAP: Record<NonNullable<PixelCardProps["tone"]>, string> = {
  cream: "bg-cream-50 text-ink",
  white: "bg-white text-ink",
  yellow: "bg-pastel-yellow text-ink",
  pink: "bg-pastel-pink text-ink",
  sage: "bg-pastel-sage text-ink",
  blue: "bg-pastel-blue text-ink",
  dark: "bg-ink text-cream-50"
};

export function PixelCard({
  children,
  className = "",
  interactive = false,
  tone = "white",
  ...rest
}: PixelCardProps) {
  return (
    <div
      className={`border-2 border-ink rounded-xl shadow-pixel p-6 ${TONE_MAP[tone]} ${
        interactive ? "pixel-card-interactive cursor-pointer" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "yellow" | "blue" | "mint" | "coral" | "ghost" | "white";
  size?: "sm" | "md" | "lg";
}

const BTN_VARIANT: Record<NonNullable<PixelButtonProps["variant"]>, string> = {
  primary: "bg-ink text-cream-50 hover:bg-neutral-800",
  yellow: "bg-pastel-yellow text-ink",
  blue: "bg-skyhalftone text-white",
  mint: "bg-pastel-mint text-ink",
  coral: "bg-pastel-coral text-white",
  ghost: "bg-cream-200 text-ink",
  white: "bg-white text-ink"
};

const BTN_SIZE: Record<NonNullable<PixelButtonProps["size"]>, string> = {
  sm: "text-[14px] px-3.5 py-1.5",
  md: "text-[15px] px-4 py-2",
  lg: "text-base px-6 py-3"
};

export function PixelButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={`pixel-btn ${BTN_VARIANT[variant]} ${BTN_SIZE[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

const STATUS_STYLE: Record<IssueStatus, string> = {
  OPEN: "bg-pastel-yellow text-ink",
  IN_REVIEW: "bg-pastel-blue text-ink",
  ASSIGNED: "bg-pastel-pink text-ink",
  IN_PROGRESS: "bg-skyhalftone text-white",
  AWAITING_VERIFICATION: "bg-pastel-coral text-white",
  RESOLVED: "bg-pastel-mint text-ink",
  REOPENED: "bg-pastel-coral text-white",
  MERGED: "bg-cream-300 text-ink"
};

export function StatusBadge({ status }: { status: IssueStatus }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1.5 border-[1.5px] border-ink rounded px-2.5 py-0.5 font-display text-xs font-bold shadow-pixel-sm uppercase tracking-wide ${STATUS_STYLE[status]}`}
    >
      <span className="h-2 w-2 bg-current border border-ink inline-block" />
      {t(`status.${status}`, status)}
    </span>
  );
}

/** Feature 2: High-contrast OVERDUE badge or remaining SLA timer chip. */
export function SlaBadge({
  isOverdue,
  remainingHours,
  status
}: {
  isOverdue?: boolean;
  remainingHours?: number;
  status?: IssueStatus;
}) {
  if (status === "RESOLVED" || status === "MERGED" || remainingHours === undefined) return null;
  if (isOverdue || remainingHours < 0) {
    return (
      <span className="inline-flex items-center gap-1 bg-pastel-coral text-white border-[1.5px] border-ink rounded px-2.5 py-0.5 font-display text-xs font-bold shadow-pixel-sm animate-pulse">
        OVERDUE ({Math.abs(remainingHours).toFixed(1)}h)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 bg-cream-100 text-ink border-[1.5px] border-ink rounded px-2 py-0.5 font-mono text-xs font-bold tabular-nums">
      <Clock className="w-3 h-3" />
      Due in {remainingHours.toFixed(1)}h
    </span>
  );
}

export function ScoreBreakdownChip({
  score,
  compact = false
}: {
  score?: ScoreBreakdown;
  compact?: boolean;
}) {
  if (!score) return null;
  if (compact) {
    return (
      <span
        className="inline-flex items-center gap-1.5 bg-pastel-yellow border-[1.5px] border-ink rounded px-2.5 py-0.5 font-display text-xs font-bold shadow-pixel-sm text-ink"
        title={`(I ${score.impact_count} × S ${score.severity_weight}) + Age ${score.age_component}`}
      >
        <span>PTS {score.total_score.toFixed(1)}</span>
      </span>
    );
  }
  return (
    <div className="bg-cream-200 border-[1.5px] border-ink rounded-lg p-3 shadow-pixel-sm text-[13px] font-mono text-ink">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold">
          URGENCY POINTS = ({score.impact_count} × {score.severity_weight}) + {score.age_component.toFixed(2)}
        </span>
        <span className="bg-pastel-yellow border-[1.5px] border-ink px-2.5 py-0.5 rounded font-display font-bold text-sm tabular-nums">
          {score.total_score.toFixed(2)} pts
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-ink-muted">
        <span>Students affected: {score.impact_count}</span>
        <span>Issue level: {score.severity_weight}</span>
        <span>Open time: {score.age_hours.toFixed(1)}h × {score.age_multiplier_per_hour}</span>
      </div>
    </div>
  );
}

const ORDERED_STEPS: IssueStatus[] = [
  "OPEN",
  "IN_REVIEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "AWAITING_VERIFICATION",
  "RESOLVED"
];

export function LifecycleStepper({ status }: { status: IssueStatus }) {
  const activeIdx =
    status === "REOPENED" ? 1 : Math.max(0, ORDERED_STEPS.indexOf(status));
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label={`Status ${status}`}>
      {ORDERED_STEPS.map((step, idx) => {
        const passed = idx <= activeIdx && status !== "REOPENED";
        const isReopenHighlight = status === "REOPENED" && idx <= 1;
        return (
          <div key={step} className="flex items-center gap-1">
            <div
              title={step}
              className={`h-2.5 w-6 sm:w-8 border border-ink ${
                isReopenHighlight
                  ? "bg-pastel-coral"
                  : passed
                  ? "bg-pastel-mint"
                  : "bg-white"
              }`}
            />
          </div>
        );
      })}
      {status === "REOPENED" && (
        <span className="text-xs font-display font-bold text-pastel-coral ml-1">
          REOPENED
        </span>
      )}
    </div>
  );
}
