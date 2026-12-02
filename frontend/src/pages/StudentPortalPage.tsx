import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Filter,
  PlusCircle,
  QrCode,
  Search,
  ThumbsUp
} from "lucide-react";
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
  SlaBadge,
  StatusBadge
} from "../components/ui/PixelPrimitives";
import {
  getCampusConfig,
  getHostelsForCampusAndGender,
  loadUserPrefs,
  resolveCampusIdFromBackendString,
  type CampusId
} from "../data/campuses";

export interface ReportQrPrefill {
  campusParam?: string;
  hostelParam?: string;
  floorParam?: number;
}

interface StudentPortalPageProps {
  user: UserResponse;
  activeCampusId: CampusId;
  activeTab: "nearby" | "report" | "my-reports";
  qrPrefill?: ReportQrPrefill;
  onNavigate: (path: string) => void;
  onInspect: (issueId: number) => void;
}

export function StudentPortalPage({
  user,
  activeCampusId,
  activeTab,
  qrPrefill,
  onNavigate,
  onInspect
}: StudentPortalPageProps) {
  const { t } = useTranslation();
  const prefs = loadUserPrefs();

  const { data: hostels = [] } = useHostelsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: nearby = [], isLoading: loadingNearby } = useNearbyIssuesQuery(false);
  const { data: myIssues = [], isLoading: loadingMy } = useMyIssuesQuery();
  const { createIssue, confirmImpact, verifyIssue } = useIssueMutations();

  const activeCampus = getCampusConfig(activeCampusId);
  const campusHostels = hostels.filter(
    (h) => resolveCampusIdFromBackendString(h.campus) === activeCampusId
  );
  const allCampusFallback = getHostelsForCampusAndGender(activeCampusId);
  const selectableHostels = campusHostels.length ? campusHostels : hostels;

  const [search, setSearch] = useState("");
  const [hostelFilter, setHostelFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<IssueStatus | "ALL">("ALL");

  const defaultHostelId =
    user.hostel_id &&
    (campusHostels.some((h) => h.id === user.hostel_id) ||
      allCampusFallback.some((h) => h.id === user.hostel_id))
      ? user.hostel_id
      : campusHostels[0]?.id ?? allCampusFallback[0]?.id ?? 1;

  const [hostelId, setHostelId] = useState<number>(prefs.hostelId || defaultHostelId);
  const [blockId, setBlockId] = useState<number>(user.block_id || 1);
  const [floor, setFloor] = useState<number>(qrPrefill?.floorParam ?? prefs.floor ?? 2);
  const [roomOrLocation, setRoomOrLocation] = useState(
    user.room_number || prefs.roomNumber || ""
  );
  const [categoryId, setCategoryId] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAnonymousToStaff, setIsAnonymousToStaff] = useState(false);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [voiceBanner, setVoiceBanner] = useState("");
  const [qrAppliedBanner, setQrAppliedBanner] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);

  // Feature 3: Apply QR URL params (?campus=punjab&hostel=marco-polo&floor=2)
  useEffect(() => {
    if (!qrPrefill) return;
    if (qrPrefill.floorParam !== undefined && !Number.isNaN(qrPrefill.floorParam)) {
      setFloor(qrPrefill.floorParam);
    }
    if (qrPrefill.hostelParam && selectableHostels.length) {
      const slug = qrPrefill.hostelParam.toLowerCase();
      const matched = selectableHostels.find(
        (h) =>
          h.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").includes(slug) ||
          h.code.toLowerCase() === slug
      );
      if (matched) {
        setHostelId(matched.id);
        if (matched.blocks[0]) setBlockId(matched.blocks[0].id);
        setQrAppliedBanner(
          `QR Scan Auto-Fill: ${matched.name}${
            qrPrefill.floorParam !== undefined ? ` · Floor ${qrPrefill.floorParam}` : ""
          }`
        );
      }
    }
  }, [qrPrefill, selectableHostels]);

  useEffect(() => {
    if (!qrPrefill?.hostelParam) {
      const validList = campusHostels.length ? campusHostels : allCampusFallback;
      if (!validList.some((h) => h.id === hostelId) && validList[0]) {
        setHostelId(validList[0].id);
        if (validList[0].blocks[0]) setBlockId(validList[0].blocks[0].id);
      }
    }
  }, [activeCampusId, campusHostels, allCampusFallback, hostelId, qrPrefill]);

  useEffect(() => {
    if (categories.length && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const selectedHostel =
    selectableHostels.find((h) => h.id === hostelId) || selectableHostels[0];
  const blocks = selectedHostel?.blocks || [];

  async function handleVoiceReport(blob: Blob) {
    setErr("");
    setVoiceBanner("");
    setVoiceBusy(true);
    try {
      const res = await siskanriApi.voiceReportIssue(blob, hostelId);
      setVoiceBanner(`Whisper (${res.provider}): "${res.transcript}"`);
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
      setErr("Enter at least 5 characters in the description to scan for similar issues.");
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
          ? `Found ${res.suggestions.length} similar active issue(s). Join +1 instead of creating a duplicate!`
          : "No overlapping issues found on this campus."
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
        campus_id: activeCampusId === "chitkara-hp" ? 2 : 1,
        hostel_id: hostelId,
        block_id: blockId,
        floor,
        room_or_location: roomOrLocation.trim(),
        category_id: categoryId,
        title: title.trim(),
        description: description.trim(),
        is_anonymous_to_staff: isAnonymousToStaff
      });
      setTitle("");
      setDescription("");
      setVoiceBanner("");
      setDuplicates(res.duplicate_suggestions || []);
      setMsg(
        `Submitted Issue #${res.issue.id} under ${selectedHostel?.name || activeCampus.shortName}${
          isAnonymousToStaff ? " (Warden-Only Privacy enabled)." : "."
        }`
      );
    } catch (error) {
      setErr(extractApiError(error));
    }
  }

  const campusHostelIds = new Set(selectableHostels.map((h) => h.id));
  const filteredNearby = nearby.filter((item) => {
    if (campusHostelIds.size > 0 && !campusHostelIds.has(item.hostel_id)) return false;
    if (hostelFilter !== "ALL" && String(item.hostel_id) !== hostelFilter) return false;
    if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.hostel_name.toLowerCase().includes(q) ||
        item.room_or_location.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-semibold bg-pastel-yellow border-[1.5px] border-ink px-2.5 py-0.5 rounded">
            {activeCampus.shortName} · {user.room_number || "RESIDENT"}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1.5">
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
            {t("nav.studentPortal")} ({filteredNearby.length})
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
        <div className="bg-pastel-mint border-2 border-ink rounded-xl p-3.5 text-[15px] font-semibold text-ink shadow-pixel-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          {msg}
        </div>
      )}
      {err && (
        <div className="bg-pastel-coral text-white border-2 border-ink rounded-xl p-3.5 text-[15px] font-semibold shadow-pixel-sm">
          {err}
        </div>
      )}

      {activeTab === "nearby" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <PixelCard tone="cream" className="lg:col-span-3 space-y-4 p-5">
            <h3 className="flex items-center gap-2 border-b-2 border-ink pb-2.5 font-display text-base font-bold">
              <Filter className="w-4 h-4" /> Campus Filters
            </h3>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-ink-soft" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("student.searchPlaceholder")}
                  className="pixel-input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">
                Hostel ({activeCampus.shortName})
              </label>
              <select
                value={hostelFilter}
                onChange={(e) => setHostelFilter(e.target.value)}
                className="pixel-input"
              >
                <option value="ALL">All Hostels on Campus</option>
                {selectableHostels.map((h) => (
                  <option key={h.id} value={String(h.id)}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Status</label>
              <div className="space-y-1.5 text-sm">
                {(["ALL", "OPEN", "IN_REVIEW", "ASSIGNED", "IN_PROGRESS", "AWAITING_VERIFICATION", "REOPENED"] as const).map(
                  (st) => (
                    <label key={st} className="flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="radio"
                        name="stFilter"
                        checked={statusFilter === st}
                        onChange={() => setStatusFilter(st)}
                      />
                      <span>{st}</span>
                    </label>
                  )
                )}
              </div>
            </div>
          </PixelCard>

          <div className="lg:col-span-9 space-y-4">
            {loadingNearby ? (
              <PixelCard tone="white">Loading nearby hostel tickets...</PixelCard>
            ) : filteredNearby.length === 0 ? (
              <PixelCard tone="white">
                No active issues match this filter on {activeCampus.shortName}. Try clearing filters or report a new issue.
              </PixelCard>
            ) : (
              filteredNearby.map((issue) => (
                <PixelCard
                  key={issue.id}
                  tone="white"
                  interactive
                  onClick={() => onInspect(issue.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                        #{issue.id}
                      </span>
                      <StatusBadge status={issue.status} />
                      <SlaBadge
                        isOverdue={issue.is_overdue}
                        remainingHours={issue.sla_remaining_hours}
                        status={issue.status}
                      />
                      <span className="font-display text-xs font-bold bg-pastel-blue/60 border border-ink px-2.5 py-0.5 rounded">
                        {issue.category_name}
                      </span>
                      <ScoreBreakdownChip score={issue.score} compact />
                    </div>

                    <h3 className="font-display text-lg font-bold text-ink">{issue.title}</h3>
                    <p className="text-[15px] text-ink-muted line-clamp-2">{issue.description}</p>
                    <div className="text-xs font-mono text-ink-soft">
                      {issue.hostel_name} · {issue.block_name} · Floor {issue.floor} ·{" "}
                      {issue.room_or_location}
                    </div>
                  </div>

                  <div
                    className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-xs font-mono font-bold text-ink">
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

      {activeTab === "report" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <PixelCard tone="white" className="lg:col-span-7 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-4 mb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Grievance Form</h2>
                <p className="text-[15px] text-ink-muted">
                  Pre-selected to {activeCampus.shortName}. Supports Floor QR auto-fill &amp; Whisper voice.
                </p>
              </div>
              <VoiceMicButton
                idleLabel={t("student.voiceReportBtn")}
                recordingLabel={t("student.recording")}
                disabled={voiceBusy}
                onAudioCaptured={handleVoiceReport}
              />
            </div>

            {qrAppliedBanner && (
              <div className="mb-4 bg-pastel-yellow border-[1.5px] border-ink rounded-lg p-3 text-sm font-semibold flex items-center gap-2">
                <QrCode className="w-4 h-4 shrink-0" />
                {qrAppliedBanner}
              </div>
            )}

            {voiceBanner && (
              <div className="mb-4 bg-pastel-blue border-[1.5px] border-ink rounded-lg p-3 text-sm font-mono">
                {voiceBanner}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
                    Hostel ({activeCampus.shortName})
                  </label>
                  <select
                    value={hostelId}
                    onChange={(e) => {
                      const nid = Number(e.target.value);
                      setHostelId(nid);
                      const h = selectableHostels.find((x) => x.id === nid);
                      if (h?.blocks?.[0]) setBlockId(h.blocks[0].id);
                    }}
                    className="pixel-input"
                  >
                    {selectableHostels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
                    Block / Wing
                  </label>
                  <select
                    value={blockId}
                    onChange={(e) => setBlockId(Number(e.target.value))}
                    className="pixel-input"
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
                    Floor
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={floor}
                    onChange={(e) => setFloor(Number(e.target.value))}
                    className="pixel-input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
                    Room / Common Area
                  </label>
                  <input
                    required
                    type="text"
                    value={roomOrLocation}
                    onChange={(e) => setRoomOrLocation(e.target.value)}
                    placeholder="e.g. A-204 or West Washroom"
                    className="pixel-input"
                  />
                </div>

                <div>
                  <label className="block text-[15px] font-semibold text-ink mb-1.5">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="pixel-input"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (S={c.severity_weight}, SLA={c.sla_hours ?? 12}h)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">Title</label>
                <input
                  required
                  minLength={3}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Short summary of the issue"
                  className="pixel-input"
                />
              </div>

              <div>
                <label className="block text-[15px] font-semibold text-ink mb-1.5">
                  Description
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe severity, safety hazard, or how many students are impacted..."
                  className="pixel-input"
                />
              </div>

              {/* Feature 5: Privacy Toggle ("Warden-Only Identity") */}
              <label className="flex items-start gap-3 bg-cream-100 border-[1.5px] border-ink rounded-xl p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymousToStaff}
                  onChange={(e) => setIsAnonymousToStaff(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-ink"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                    <EyeOff className="w-4 h-4 text-skyhalftone" />
                    Warden-Only Identity (Hide my name &amp; room from Maintenance Staff)
                  </div>
                  <p className="text-sm text-ink-muted">
                    When enabled, technicians only see Block &amp; Floor, while your Warden retains full details.
                  </p>
                </div>
              </label>

              <div className="flex flex-wrap gap-3 pt-2">
                <PixelButton variant="white" onClick={handleScanDuplicates}>
                  {t("student.checkDupBtn")}
                </PixelButton>
                <PixelButton type="submit" variant="yellow" disabled={createIssue.isPending}>
                  {createIssue.isPending ? "Submitting..." : t("student.submitIssueBtn")}
                </PixelButton>
              </div>
            </form>
          </PixelCard>

          <PixelCard tone="yellow" className="lg:col-span-5 space-y-3.5 p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <AlertTriangle className="w-5 h-5" />
              Smart Duplicate Detector
            </h3>
            <p className="text-[15px] text-ink">
              Before opening a redundant ticket, matching nearby issues appear here. Click{" "}
              <strong>Affects Me Too (+1)</strong> to boost priority immediately.
            </p>
            {duplicates.length === 0 ? (
              <div className="bg-white border-[1.5px] border-ink rounded-lg p-3.5 text-sm font-mono">
                No duplicate candidates flagged yet.
              </div>
            ) : (
              <div className="space-y-3">
                {duplicates.map((dup) => (
                  <div
                    key={dup.issue_id}
                    className="bg-white border-[1.5px] border-ink rounded-lg p-3.5 shadow-pixel-sm space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-mono font-bold">
                      <span>#{dup.issue_id} · {dup.room_or_location}</span>
                      <span className="bg-pastel-pink border border-ink px-2 py-0.5 rounded">
                        {(dup.similarity_score * 100).toFixed(0)}% match
                      </span>
                    </div>
                    <div className="text-[15px] font-bold text-ink">{dup.title}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-mono">{dup.impact_count} impacted</span>
                      <PixelButton
                        variant="coral"
                        size="sm"
                        onClick={() => confirmImpact.mutate(dup.issue_id)}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" /> Affects Me Too (+1)
                      </PixelButton>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PixelCard>
        </div>
      )}

      {activeTab === "my-reports" && (
        <div className="space-y-4">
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
                className="space-y-3 p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                      #{issue.id}
                    </span>
                    <StatusBadge status={issue.status} />
                    <SlaBadge
                      isOverdue={issue.is_overdue}
                      remainingHours={issue.sla_remaining_hours}
                      status={issue.status}
                    />
                    {issue.is_anonymous_to_staff && (
                      <span className="font-display text-xs font-bold bg-cream-200 border border-ink px-2 py-0.5 rounded">
                        WARDEN-ONLY PRIVACY
                      </span>
                    )}
                    <ScoreBreakdownChip score={issue.score} compact />
                  </div>
                  <LifecycleStepper status={issue.status} />
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{issue.title}</h3>
                  <p className="text-[15px] text-ink-muted">{issue.description}</p>
                </div>

                {issue.status === "AWAITING_VERIFICATION" && (
                  <div
                    className="bg-pastel-yellow border-[1.5px] border-ink rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[15px] font-semibold text-ink">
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
