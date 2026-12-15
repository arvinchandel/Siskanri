import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Flame, ShieldAlert, SlidersHorizontal, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { extractApiError } from "../../api/client";
import { useIssueMutations } from "../../api/hooks";
import type { IssueSummaryOut, UserResponse } from "../../api/types";
import { loadUserPrefs, resolveCampusIdFromBackendString, type CampusId } from "../../data/campuses";
import { StatusBadge } from "../ui/PixelPrimitives";
import {
  FEED_CATEGORY_CHIPS,
  PixelCategoryIcon,
  formatPublicReporter,
  formatRelativeTime,
  formatTicketId,
  inferUserFloor,
  matchesCategoryChip,
  resolveCategoryTileKey,
  type FeedCategoryChip
} from "./studentTheme";

type FeedScope = "MY_FLOOR" | "MY_HOSTEL" | "ALL_CAMPUS";
type FeedSort = "URGENT_FIRST" | "MOST_UPVOTED" | "NEWEST";

interface StudentFeedViewProps {
  user: UserResponse;
  activeCampusId: CampusId;
  issues: IssueSummaryOut[];
  isLoading: boolean;
  onInspect: (issueId: number) => void;
  onGoReport: () => void;
}

export function StudentFeedView({
  user,
  activeCampusId,
  issues,
  isLoading,
  onInspect,
  onGoReport
}: StudentFeedViewProps) {
  const prefs = loadUserPrefs();
  const userHostelId = user.hostel_id || prefs.hostelId || 1;
  const userFloor = inferUserFloor(user.room_number || prefs.roomNumber, prefs.floor ?? 2);

  const [scope, setScope] = useState<FeedScope>("MY_FLOOR");
  const [categoryChip, setCategoryChip] = useState<FeedCategoryChip>("All");
  const [sortBy, setSortBy] = useState<FeedSort>("URGENT_FIRST");
  const [optimisticVotes, setOptimisticVotes] = useState<
    Record<number, { upvoted: boolean; count: number }>
  >({});
  const [voteErr, setVoteErr] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const { toggleUpvote } = useIssueMutations();

  const scopedIssues = useMemo(() => {
    return issues
      .filter((item) => item.status !== "MERGED")
      .filter((item) => {
        if (scope === "MY_FLOOR") {
          return item.hostel_id === userHostelId && item.floor === userFloor;
        }
        if (scope === "MY_HOSTEL") {
          return item.hostel_id === userHostelId;
        }
        const itemCampusId =
          item.campus_id === 2
            ? "chitkara-hp"
            : item.campus_id === 1
            ? "chitkara-punjab"
            : resolveCampusIdFromBackendString(item.campus_short_name || "");
        return itemCampusId === activeCampusId;
      });
  }, [issues, scope, userHostelId, userFloor, activeCampusId]);

  const filteredIssues = useMemo(() => {
    const list = scopedIssues.filter((item) =>
      matchesCategoryChip(item.category_name, categoryChip)
    );

    return [...list].sort((a, b) => {
      const aCount = optimisticVotes[a.id]?.count ?? a.impact_count;
      const bCount = optimisticVotes[b.id]?.count ?? b.impact_count;

      if (sortBy === "MOST_UPVOTED") {
        return bCount - aCount || b.score.total_score - a.score.total_score;
      }
      if (sortBy === "NEWEST") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      const aPri =
        (a.is_auto_escalated ? 3000 : a.is_urgent ? 2000 : 0) +
        (a.escalated_to_warden ? 500 : 0) +
        a.score.total_score;
      const bPri =
        (b.is_auto_escalated ? 3000 : b.is_urgent ? 2000 : 0) +
        (b.escalated_to_warden ? 500 : 0) +
        b.score.total_score;
      return bPri - aPri;
    });
  }, [scopedIssues, categoryChip, sortBy, optimisticVotes]);

  // FLOOR_LIVE.SYS live telemetry
  const floorLiveStats = useMemo(() => {
    const floorList = issues.filter(
      (i) => i.status !== "MERGED" && i.status !== "RESOLVED" && i.hostel_id === userHostelId && i.floor === userFloor
    );
    const activeList = floorList.length ? floorList : scopedIssues.filter((i) => i.status !== "RESOLVED");
    const autoEsc = activeList.filter(
      (i) => i.is_auto_escalated || (optimisticVotes[i.id]?.count ?? i.impact_count) >= 5
    ).length;
    const urgentOpen = activeList.filter((i) => i.is_urgent || i.is_auto_escalated).length;
    const monitoring = Math.max(0, activeList.length - urgentOpen);

    const byCat: Record<string, number> = {};
    for (const item of activeList) {
      const key = resolveCategoryTileKey(item.category_name);
      byCat[key] = (byCat[key] || 0) + 1;
    }

    return {
      openCount: activeList.length,
      autoEscCount: autoEsc,
      urgentOpen,
      monitoring,
      byCat
    };
  }, [issues, scopedIssues, userHostelId, userFloor, optimisticVotes]);

  async function handleToggleUpvote(issue: IssueSummaryOut) {
    setVoteErr("");
    const currentUpvoted = optimisticVotes[issue.id]?.upvoted ?? issue.has_user_impact;
    const currentCount = optimisticVotes[issue.id]?.count ?? issue.impact_count;
    const nextUpvoted = !currentUpvoted;
    const nextCount = nextUpvoted ? currentCount + 1 : Math.max(1, currentCount - 1);

    setOptimisticVotes((prev) => ({
      ...prev,
      [issue.id]: { upvoted: nextUpvoted, count: nextCount }
    }));
    setBusyId(issue.id);

    try {
      const res = await toggleUpvote.mutateAsync(issue.id);
      setOptimisticVotes((prev) => ({
        ...prev,
        [issue.id]: {
          upvoted: res.upvoted ?? !res.already_confirmed,
          count: res.impact_count
        }
      }));
    } catch (e) {
      setOptimisticVotes((prev) => {
        const copy = { ...prev };
        delete copy[issue.id];
        return copy;
      });
      setVoteErr(extractApiError(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#141416] bg-[#FFFFFF] font-mono text-[11px] font-bold uppercase tracking-wider shadow-[2px_2px_0px_#141416]">
            FLOOR PULSE · REAL-TIME
          </span>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#141416] mt-2">
            STUDENT FEED
          </h1>
          <p className="text-sm text-[#3F3F46] mt-1">
            Live issues, requests, and upvotes on your floor — issues at{" "}
            <span className="font-bold text-[#141416]">
              5+
            </span>{" "}
            upvotes move straight to the top of the list.
          </p>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-3.5 shadow-[4px_4px_0px_#141416] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Scope Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "MY_FLOOR", label: `My Floor (${userFloor})` },
              { id: "MY_HOSTEL", label: "My Hostel" },
              { id: "ALL_CAMPUS", label: "All Campus" }
            ] as const
          ).map((s) => {
            const active = scope === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setScope(s.id)}
                className={`tactile-btn px-3 py-1.5 rounded-lg border-[1.5px] border-[#141416] font-mono text-xs font-bold ${
                  active
                    ? "bg-[#141416] text-[#FAFAF7]"
                    : "bg-white text-[#141416] shadow-[2px_2px_0px_#141416]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Category Filter Chips with 1-bit Icons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FEED_CATEGORY_CHIPS.map((chip) => {
            const active = categoryChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setCategoryChip(chip)}
                className={`tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-[1.5px] border-[#141416] text-xs font-semibold ${
                  active
                    ? "bg-[#FACC15] text-[#141416] shadow-[2px_2px_0px_#141416]"
                    : "bg-white text-[#3F3F46] hover:bg-[#F4F3EE]"
                }`}
              >
                {chip !== "All" && <PixelCategoryIcon category={chip} className="w-3.5 h-3.5" />}
                <span>{chip}</span>
              </button>
            );
          })}
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#52525B]" />
          <select
            aria-label="Sort student feed"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as FeedSort)}
            className="rounded-lg border-[1.5px] border-[#141416] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#141416] focus:outline-none"
          >
            <option value="URGENT_FIRST">Urgent First</option>
            <option value="MOST_UPVOTED">Most Upvoted</option>
            <option value="NEWEST">Newest</option>
          </select>
        </div>
      </div>

      {voteErr && (
        <div className="rounded-xl border-2 border-[#141416] bg-[#FEE2E2] px-4 py-2.5 text-xs font-bold text-[#991B1B] shadow-[3px_3px_0px_#141416]">
          {voteErr}
        </div>
      )}

      {/* 2-Column Split Layout: Feed List + Sticky FLOOR_LIVE.SYS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column — Stacked Issue Cards */}
        <div className="lg:col-span-8 space-y-4">
          {isLoading ? (
            [1, 2, 3].map((s) => (
              <div
                key={s}
                className="h-36 rounded-xl border-2 border-[#141416] bg-[#FAFAF7] animate-pulse"
              />
            ))
          ) : filteredIssues.length === 0 ? (
            <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-8 text-center shadow-[4px_4px_0px_#141416]">
              <p className="font-display text-lg font-bold text-[#141416]">
                No matching issues in this filter.
              </p>
              <p className="text-sm text-[#52525B] mt-1">
                Switch to My Hostel / All Campus or log a new ticket.
              </p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredIssues.map((issue, idx) => {
                const upvoted = optimisticVotes[issue.id]?.upvoted ?? issue.has_user_impact;
                const voteCount = optimisticVotes[issue.id]?.count ?? issue.impact_count;
                const autoEscalated = Boolean(issue.is_auto_escalated) || voteCount >= 5;
                const urgent = Boolean(issue.is_urgent) || autoEscalated;

                return (
                  <motion.article
                    key={issue.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.03, 0.18),
                      ease: [0.16, 1, 0.3, 1]
                    }}
                    className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-4 shadow-[4px_4px_0px_#141416] flex flex-col sm:flex-row gap-4"
                  >
                    {/* Vertical Left-Side Pixel Upvote Column */}
                    <div className="sm:w-24 shrink-0 flex sm:flex-col items-stretch justify-between gap-2">
                      <div className="flex-1 sm:flex-none rounded-lg border-2 border-[#141416] bg-white px-2.5 py-2 text-center shadow-[2px_2px_0px_#141416]">
                        <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                          UPVOTES
                        </div>
                        <div className="font-mono text-xl font-bold text-[#141416] tabular-nums leading-tight mt-0.5">
                          ↑ +{voteCount}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === issue.id}
                        onClick={() => handleToggleUpvote(issue)}
                        className={`tactile-btn flex-1 sm:flex-none rounded-lg border-2 border-[#141416] px-2 py-1.5 font-mono text-[11px] font-bold text-center leading-tight tabular-nums ${
                          upvoted
                            ? "bg-[#FACC15] text-[#141416] shadow-[2px_2px_0px_#141416]"
                            : "bg-white text-[#141416] shadow-[3px_3px_0px_#141416]"
                        }`}
                      >
                        {upvoted ? `✓ +${voteCount} Affects Me` : `+${voteCount} Affects Me Too`}
                      </button>
                    </div>

                    {/* Right Content Area */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded border border-[#141416] bg-white">
                              <PixelCategoryIcon category={issue.category_name} className="w-4 h-4" />
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#52525B] tabular-nums">
                              {formatTicketId(issue.id)}
                            </span>
                            {autoEscalated && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                                <Flame className="w-3 h-3" /> HIGH URGENCY (5+)
                              </span>
                            )}
                            {urgent && !autoEscalated && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border border-[#141416] bg-[#EF4444] text-white">
                                <ShieldAlert className="w-3 h-3" /> URGENT
                              </span>
                            )}
                          </div>

                          <StatusBadge status={issue.status} />
                        </div>

                        <h3 className="font-semibold text-[16px] leading-snug text-[#141416]">
                          {issue.title}
                        </h3>

                        <p className="text-sm text-[#3F3F46] line-clamp-1 mt-1">
                          {issue.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[#52525B] tabular-nums">
                          <span className="font-semibold text-[#141416]">
                            {issue.room_or_location} •{" "}
                            {issue.hostel_name.replace(/\(Boys\)|\(Girls\)/gi, "").trim()} • Floor{" "}
                            {issue.floor}
                          </span>
                          <span>·</span>
                          <span>{formatPublicReporter(issue)}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(issue.created_at)}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onInspect(issue.id)}
                          className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#2563EB] hover:underline shrink-0"
                        >
                          View Timeline <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Right Column — Sticky FLOOR_LIVE.SYS Retro-OS Window */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6">
          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[6px_6px_0px_#141416] overflow-hidden">
            {/* Retro-OS Title Bar */}
            <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between bg-[#F4F3EE] gap-2">
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
              <div className="flex-1 h-3 retro-pinstripes" />
              <span className="font-mono text-[11px] font-bold tracking-wider text-[#141416] px-1.5">
                FLOOR_{userFloor}_LIVE.SYS
              </span>
              <div className="flex-1 h-3 retro-pinstripes" />
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
            </div>

            <div className="p-4 space-y-4">
              {/* Live Summary Header */}
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-display text-xl font-bold text-[#141416] tabular-nums">
                  {floorLiveStats.openCount} Open Issues
                </div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded border border-[#141416] bg-[#FEE2E2] text-[#991B1B] tabular-nums">
                  {floorLiveStats.autoEscCount} High Urgency
                </span>
              </div>

              {/* Status Breakdown Box */}
              <div className="rounded-lg border-[1.5px] border-[#141416] bg-white px-3 py-2.5 font-mono text-xs text-[#3F3F46] tabular-nums">
                <span className="font-bold text-[#EF4444]">
                  {floorLiveStats.urgentOpen} unresolved urgent
                </span>
                ,{" "}
                <span className="font-bold text-[#141416]">
                  {floorLiveStats.monitoring} monitoring
                </span>
              </div>

              {/* Quick Category Filter Pills with Live Counts */}
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] font-bold uppercase text-[#52525B]">
                  Quick Category Filter
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["Electrical", "Wi-Fi", "Plumbing", "Furniture", "Cleaning"] as const).map(
                    (cat) => {
                      const count = floorLiveStats.byCat[cat] || 0;
                      const active = categoryChip === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryChip(active ? "All" : cat)}
                          className={`tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] font-mono text-[11px] font-bold tabular-nums ${
                            active
                              ? "bg-[#FACC15] text-[#141416]"
                              : "bg-white text-[#141416] shadow-[2px_2px_0px_#141416]"
                          }`}
                        >
                          <span>{cat}</span>
                          <span className="px-1 rounded bg-[#F4F3EE] border border-[#141416]">
                            {count}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Primary CTA */}
              <button
                type="button"
                onClick={onGoReport}
                className="tactile-btn w-full rounded-xl border-2 border-[#141416] bg-[#FACC15] py-2.5 font-display text-sm font-bold uppercase tracking-wide text-[#141416] shadow-[4px_4px_0px_#141416]"
              >
                + REPORT NEW ISSUE →
              </button>

              {/* Iris Voice Tip Box */}
              <div className="rounded-lg border-[1.5px] border-[#141416] bg-[#EFF6FF] p-3 space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2563EB]">
                  <Sparkles className="w-3 h-3" /> Iris Voice Assistant • Live
                </div>
                <p className="text-xs text-[#3F3F46] leading-snug">
                  Speak in Hindi, Punjabi, Tamil, or English on the Report page to auto-extract room, category, and urgency.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
