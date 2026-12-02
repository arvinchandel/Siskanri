import { AlertTriangle, CheckCircle2, Filter, PlusCircle, Search, ThumbsUp } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { extractApiError } from "../api/client";
import {
  useCategoriesQuery,
  useHostelsQuery,
  useIssueMutations,
  useMyIssuesQuery,
  useNearbyIssuesQuery
} from "../api/hooks";
import { siskanriApi } from "../api/siskanriApi";
import type { DuplicateCandidate, IssueStatus, UserResponse } from "../api/types";
import { VoiceMicButton } from "../components/common/VoiceMicButton";
import {
  LifecycleStepper,
  PixelButton,
  PixelCard,
  ScoreBreakdownChip,
  StatusBadge
} from "../components/ui/PixelPrimitives";

interface StudentPortalPageProps {
  user: UserResponse;
  activeTab: "nearby" | "report" | "my-reports";
  onNavigate: (path: string) => void;
  onInspect: (issueId: number) => void;
}

export function StudentPortalPage({
  user,
  activeTab,
  onNavigate,
  onInspect
}: StudentPortalPageProps) {
  const { t } = useTranslation();
  const { data: hostels = [] } = useHostelsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: nearby = [], isLoading: loadingNearby } = useNearbyIssuesQuery(false);
  const { data: myIssues = [], isLoading: loadingMy } = useMyIssuesQuery();
  const { createIssue, confirmImpact, verifyIssue } = useIssueMutations();

  // Filter sidebar state
  const [search, setSearch] = useState("");
  const [blockFilter, setBlockFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<IssueStatus | "ALL">("ALL");

  // Report form state
  const [hostelId, setHostelId] = useState<number>(user.hostel_id || 1);
  const [blockId, setBlockId] = useState<number>(user.block_id || 1);
  const [floor, setFloor] = useState<number>(2);
  const [roomOrLocation, setRoomOrLocation] = useState(user.room_number || "");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [voiceBanner, setVoiceBanner] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);

  useEffect(() => {
    if (categories.length && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const selectedHostel = hostels.find((h) => h.id === hostelId) || hostels[0];
  const blocks = selectedHostel?.blocks || [];

  async function handleVoiceReport(blob: Blob) {
    setErr("");
    setVoiceBanner("");
    setVoiceBusy(true);
    try {
      const res = await siskanriApi.voiceReportIssue(blob, hostelId);
      setVoiceBanner(`🎙️ Whisper (${res.provider}): "${res.transcript}"`);
      if (res.draft.hostel_id) setHostelId(res.draft.hostel_id);
      if (res.draft.block_id) setBlockId(res.draft.block_id);
      if (res.draft.floor !== null && res.draft.floor !== undefined) setFloor(res.draft.floor);
      if (res.draft.room_or_location) setRoomOrLocation(res.draft.room_or_location);
      if (res.draft.category_id) setCategoryId(res.draft.category_id);
      setTitle(res.draft.title);
      setDescription(res.draft.description);
      setDuplicates(res.duplicate_suggestions || []);
    } catch (error) {
      setErr(extractApiError(error));
    } finally {
      setVoiceBusy(false);
    }
  }

  async function handleScanDuplicates() {
    setErr("");
    if (description.trim().length < 5) {
      setErr("Enter at least 5 characters in description to check duplicates.");
      return;
    }
    try {
      const res = await siskanriApi.checkDuplicates({
        hostel_id: hostelId,
        block_id: blockId,
        floor,
        category_id: categoryId,
        title,
        description
      });
      setDuplicates(res.suggestions || []);
      setMsg(
        res.suggestions.length
          ? `Found ${res.suggestions.length} similar active issue(s). Join instead of duplicating!`
          : "No overlapping issues found. Safe to submit!"
      );
    } catch (error) {
      setErr(extractApiError(error));
    }
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const res = await createIssue.mutateAsync({
        hostel_id: hostelId,
        block_id: blockId,
        floor,
        room_or_location: roomOrLocation.trim(),
        category_id: categoryId,
        title: title.trim(),
        description: description.trim()
      });
      setTitle("");
      setDescription("");
      setVoiceBanner("");
      setDuplicates(res.duplicate_suggestions || []);
      setMsg(`Submitted Issue #${res.issue.id}! Redirected or browse below.`);
    } catch (error) {
      setErr(extractApiError(error));
    }
  }

  const filteredNearby = nearby.filter((item) => {
    if (blockFilter !== "ALL" && String(item.block_id) !== blockFilter) return false;
    if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.room_or_location.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
      {/* Page Header & Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs bg-pastel-yellow border border-ink px-2 py-0.5 rounded font-bold">
            STUDENT PORTAL · {user.room_number || "RESIDENT"}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            {activeTab === "report"
              ? t("student.reportTitle")
              : activeTab === "my-reports"
              ? t("student.myReportsTitle")
              : t("student.nearbyTitle")}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <PixelButton
            variant={activeTab === "nearby" ? "yellow" : "white"}
            size="sm"
            onClick={() => onNavigate("/nearby")}
          >
            {t("nav.studentPortal")} ({nearby.length})
          </PixelButton>
          <PixelButton
            variant={activeTab === "report" ? "yellow" : "white"}
            size="sm"
            onClick={() => onNavigate("/report")}
          >
            <PlusCircle className="w-4 h-4" />
            {t("nav.reportIssue")}
          </PixelButton>
          <PixelButton
            variant={activeTab === "my-reports" ? "yellow" : "white"}
            size="sm"
            onClick={() => onNavigate("/my-reports")}
          >
            {t("nav.myReports")} ({myIssues.length})
          </PixelButton>
        </div>
      </div>

      {msg && (
        <div className="bg-pastel-mint border-2 border-ink rounded-xl p-3 text-sm font-bold shadow-pixel-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {msg}
        </div>
      )}
      {err && (
        <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-3 text-sm font-bold shadow-pixel-sm">
          {err}
        </div>
      )}

      {/* TAB 1: NEARBY FEED (Neobrutalist list layout: Left filter sidebar + crisp issue cards) */}
      {activeTab === "nearby" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Filter Sidebar */}
          <PixelCard tone="cream" className="lg:col-span-3 space-y-4">
            <div className="flex items-center gap-2 border-b-2 border-ink pb-2 font-display text-sm font-bold">
              <Filter className="w-4 h-4" /> FILTERS
            </div>

            <div>
              <label className="block font-display text-xs font-bold mb-1">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-ink-soft" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("student.searchPlaceholder")}
                  className="pixel-input pl-8 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-display text-xs font-bold mb-1">Block</label>
              <select
                value={blockFilter}
                onChange={(e) => setBlockFilter(e.target.value)}
                className="pixel-input text-sm"
              >
                <option value="ALL">All Blocks</option>
                {hostels.flatMap((h) =>
                  h.blocks.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {h.code} · {b.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-display text-xs font-bold mb-1">Status</label>
              <div className="space-y-1.5 text-xs">
                {(["ALL", "OPEN", "IN_REVIEW", "ASSIGNED", "IN_PROGRESS", "AWAITING_VERIFICATION", "REOPENED"] as const).map(
                  (st) => (
                    <label key={st} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="stFilter"
                        checked={statusFilter === st}
                        onChange={() => setStatusFilter(st)}
                      />
                      <span className="font-display font-bold">{st}</span>
                    </label>
                  )
                )}
              </div>
            </div>
          </PixelCard>

          {/* Right Feed List */}
          <div className="lg:col-span-9 space-y-3.5">
            {loadingNearby ? (
              <PixelCard tone="white">Loading nearby hostel tickets...</PixelCard>
            ) : filteredNearby.length === 0 ? (
              <PixelCard tone="white">
                No matching active issues. Try clearing filters or submit a new report!
              </PixelCard>
            ) : (
              filteredNearby.map((issue) => (
                <PixelCard
                  key={issue.id}
                  tone="white"
                  interactive
                  onClick={() => onInspect(issue.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                        #{issue.id}
                      </span>
                      <StatusBadge status={issue.status} />
                      <span className="text-xs font-display font-bold bg-pastel-blue/60 border border-ink px-2 py-0.5 rounded">
                        {issue.category_name}
                      </span>
                      <ScoreBreakdownChip score={issue.score} compact />
                    </div>

                    <h3 className="font-display text-base sm:text-lg font-bold">{issue.title}</h3>
                    <p className="text-sm text-ink-muted line-clamp-2">{issue.description}</p>
                    <div className="text-xs font-mono text-ink-soft">
                      {issue.hostel_name} · {issue.block_name} · Floor {issue.floor} ·{" "}
                      {issue.room_or_location}
                    </div>
                  </div>

                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-xs font-mono font-bold">
                      {issue.impact_count} affected
                    </div>
                    <PixelButton
                      variant={issue.has_user_impact ? "mint" : "coral"}
                      size="sm"
                      disabled={issue.has_user_impact || confirmImpact.isPending}
                      onClick={() => confirmImpact.mutate(issue.id)}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {issue.has_user_impact ? t("student.impactJoined") : t("student.affectsMeToo")}
                    </PixelButton>
                  </div>
                </PixelCard>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REPORT ISSUE + WHISPER VOICE + SMART DUPLICATES */}
      {activeTab === "report" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <PixelCard tone="cream" className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold">GRIEVANCE FORM</h2>
                <p className="text-xs text-ink-muted">
                  Type details or press Whisper Voice to auto-fill hostel fields
                </p>
              </div>
              <VoiceMicButton
                idleLabel={t("student.voiceReportBtn")}
                recordingLabel={t("student.recording")}
                disabled={voiceBusy}
                onAudioCaptured={handleVoiceReport}
              />
            </div>

            {voiceBanner && (
              <div className="mb-4 bg-pastel-blue border-2 border-ink rounded-lg p-2.5 text-xs font-mono">
                {voiceBanner}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-display text-xs font-bold mb-1">Hostel</label>
                  <select
                    value={hostelId}
                    onChange={(e) => {
                      const nid = Number(e.target.value);
                      setHostelId(nid);
                      const h = hostels.find((x) => x.id === nid);
                      if (h?.blocks?.[0]) setBlockId(h.blocks[0].id);
                    }}
                    className="pixel-input text-sm"
                  >
                    {hostels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-display text-xs font-bold mb-1">Block</label>
                  <select
                    value={blockId}
                    onChange={(e) => setBlockId(Number(e.target.value))}
                    className="pixel-input text-sm"
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-display text-xs font-bold mb-1">Floor</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={floor}
                    onChange={(e) => setFloor(Number(e.target.value))}
                    className="pixel-input text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-display text-xs font-bold mb-1">
                    Room / Location
                  </label>
                  <input
                    required
                    type="text"
                    value={roomOrLocation}
                    onChange={(e) => setRoomOrLocation(e.target.value)}
                    placeholder="e.g. A-204 / West Washroom"
                    className="pixel-input text-sm"
                  />
                </div>

                <div>
                  <label className="block font-display text-xs font-bold mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="pixel-input text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (S={c.severity_weight})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-display text-xs font-bold mb-1">Title</label>
                <input
                  required
                  minLength={3}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Short summary of the issue"
                  className="pixel-input text-sm"
                />
              </div>

              <div>
                <label className="block font-display text-xs font-bold mb-1">Description</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe severity, safety hazard, or how many rooms are impacted..."
                  className="pixel-input text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <PixelButton variant="white" onClick={handleScanDuplicates}>
                  {t("student.checkDupBtn")}
                </PixelButton>
                <PixelButton type="submit" variant="yellow" disabled={createIssue.isPending}>
                  {createIssue.isPending ? "SUBMITTING..." : t("student.submitIssueBtn")}
                </PixelButton>
              </div>
            </form>
          </PixelCard>

          {/* Smart Duplicate Prompt Side Panel */}
          <PixelCard tone="yellow" className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2 font-display text-sm font-bold">
              <AlertTriangle className="w-4 h-4" />
              SMART DUPLICATE DETECTOR
            </div>
            <p className="text-xs">
              Before opening a redundant ticket, similar nearby complaints show up here. Click{" "}
              <strong>Affects Me Too (+1)</strong> to boost the shared score instead!
            </p>
            {duplicates.length === 0 ? (
              <div className="bg-white border-2 border-ink rounded-lg p-3 text-xs font-mono">
                No duplicate candidates flagged yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {duplicates.map((dup) => (
                  <div
                    key={dup.issue_id}
                    className="bg-white border-2 border-ink rounded-lg p-3 shadow-pixel-sm space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-mono font-bold">
                      <span>#{dup.issue_id} · {dup.room_or_location}</span>
                      <span className="bg-pastel-pink border border-ink px-1.5 py-0.5 rounded">
                        {(dup.similarity_score * 100).toFixed(0)}% match
                      </span>
                    </div>
                    <div className="font-display text-sm font-bold">{dup.title}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-mono">{dup.impact_count} impacted</span>
                      <PixelButton
                        variant="coral"
                        size="sm"
                        onClick={() => confirmImpact.mutate(dup.issue_id)}
                      >
                        <ThumbsUp className="w-3 h-3" /> Affects Me Too (+1)
                      </PixelButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PixelCard>
        </div>
      )}

      {/* TAB 3: MY REPORTS & VERIFY */}
      {activeTab === "my-reports" && (
        <div className="space-y-3.5">
          {loadingMy ? (
            <PixelCard tone="white">Loading your reports...</PixelCard>
          ) : myIssues.length === 0 ? (
            <PixelCard tone="white">You have not reported or joined any issues yet.</PixelCard>
          ) : (
            myIssues.map((issue) => (
              <PixelCard
                key={issue.id}
                tone="white"
                interactive
                onClick={() => onInspect(issue.id)}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                      #{issue.id}
                    </span>
                    <StatusBadge status={issue.status} />
                    <ScoreBreakdownChip score={issue.score} compact />
                  </div>
                  <LifecycleStepper status={issue.status} />
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold">{issue.title}</h3>
                  <p className="text-sm text-ink-muted">{issue.description}</p>
                </div>

                {issue.status === "AWAITING_VERIFICATION" && (
                  <div
                    className="bg-pastel-yellow border-2 border-ink rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-display text-xs font-bold">
                      Staff completed this repair. Confirm if fixed!
                    </span>
                    <div className="flex gap-2">
                      <PixelButton
                        variant="mint"
                        size="sm"
                        onClick={() => verifyIssue.mutate({ id: issue.id, isConfirmed: true })}
                      >
                        {t("student.confirmFix")}
                      </PixelButton>
                      <PixelButton
                        variant="coral"
                        size="sm"
                        onClick={() =>
                          verifyIssue.mutate({
                            id: issue.id,
                            isConfirmed: false,
                            feedback: "Issue still persists after repair check."
                          })
                        }
                      >
                        {t("student.reopenIssue")}
                      </PixelButton>
                    </div>
                  </div>
                )}
              </PixelCard>
            ))
          )}
        </div>
      )}
    </div>
  );
}
