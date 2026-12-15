import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  EyeOff,
  ImagePlus,
  MapPin,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload
} from "lucide-react";
import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { extractApiError } from "../../api/client";
import { useIssueMutations } from "../../api/hooks";
import { siskanriApi } from "../../api/siskanriApi";
import type {
  CategoryResponse,
  DuplicateCandidate,
  HostelResponse,
  IssueSummaryOut,
  UserResponse
} from "../../api/types";
import {
  getCampusConfig,
  getHostelsForCampusAndGender,
  loadUserPrefs,
  type CampusId
} from "../../data/campuses";
import type { ReportQrPrefill } from "../../pages/StudentPortalPage";
import { VoiceMicButton } from "../common/VoiceMicButton";
import {
  PixelCategoryIcon,
  STUDENT_CATEGORY_TILES,
  formatTicketId,
  inferUserFloor,
  matchesCategoryChip,
  type StudentCategoryTileKey
} from "./studentTheme";

interface ReportIssueViewProps {
  user: UserResponse;
  activeCampusId: CampusId;
  hostels: HostelResponse[];
  categories: CategoryResponse[];
  openIssues: IssueSummaryOut[];
  qrPrefill?: ReportQrPrefill;
  onCreated: () => void;
}

const COMMON_AREA_PRESETS = [
  "Floor Corridor",
  "Common Washroom",
  "Mess Hall",
  "Water Cooler Bay"
] as const;

export function ReportIssueView({
  user,
  activeCampusId,
  hostels,
  categories,
  openIssues,
  qrPrefill,
  onCreated
}: ReportIssueViewProps) {
  const prefs = loadUserPrefs();
  const activeCampus = getCampusConfig(activeCampusId);

  const selectableHostels = useMemo(() => {
    const filtered = hostels.filter(
      (h) => h.campus_id === (activeCampusId === "chitkara-hp" ? 2 : 1)
    );
    if (filtered.length) return filtered;
    return hostels.length ? hostels : [];
  }, [hostels, activeCampusId]);

  const fallbackCampusHostels = getHostelsForCampusAndGender(activeCampusId);
  const initialHostelId =
    user.hostel_id || prefs.hostelId || selectableHostels[0]?.id || fallbackCampusHostels[0]?.id || 1;

  const [hostelId, setHostelId] = useState<number>(initialHostelId);
  const [blockId, setBlockId] = useState<number>(user.block_id || 1);
  const [floor, setFloor] = useState<number>(
    qrPrefill?.floorParam ?? inferUserFloor(user.room_number || prefs.roomNumber, prefs.floor ?? 2)
  );
  const [roomNumber, setRoomNumber] = useState<string>(
    user.room_number || prefs.roomNumber || "A-204"
  );
  const [isCommonArea, setIsCommonArea] = useState(false);
  const [commonAreaLabel, setCommonAreaLabel] = useState<string>(COMMON_AREA_PRESETS[0]);
  const [editingLocation, setEditingLocation] = useState(false);

  const [selectedTile, setSelectedTile] = useState<StudentCategoryTileKey>("Electrical");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [isAnonymousPublic, setIsAnonymousPublic] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [listenSeconds, setListenSeconds] = useState(0);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceProvider, setVoiceProvider] = useState("");
  const [extractedTags, setExtractedTags] = useState<{
    category: string;
    room: string;
    urgent: boolean;
  } | null>(null);
  const [irisPulseActive, setIrisPulseActive] = useState(false);

  const [semanticMatches, setSemanticMatches] = useState<DuplicateCandidate[]>([]);
  const [dismissedDupKey, setDismissedDupKey] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<Record<number, boolean>>({});

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const { createIssue, toggleUpvote } = useIssueMutations();

  // Live REC timer when IRIS_VOICE.EXE is actively listening
  useEffect(() => {
    if (!isListening) {
      setListenSeconds(0);
      return;
    }
    const interval = window.setInterval(() => {
      setListenSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isListening]);

  // Apply QR prefill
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
      }
    }
  }, [qrPrefill, selectableHostels]);

  const selectedHostel =
    selectableHostels.find((h) => h.id === hostelId) || selectableHostels[0];
  const blocks = selectedHostel?.blocks || [];

  useEffect(() => {
    if (selectedHostel && blocks.length && !blocks.some((b) => b.id === blockId)) {
      setBlockId(blocks[0].id);
    }
  }, [selectedHostel, blocks, blockId]);

  const resolvedCategoryId = useMemo(() => {
    const tileMeta = STUDENT_CATEGORY_TILES.find((t) => t.key === selectedTile);
    if (tileMeta && categories.length) {
      const match = categories.find((c) =>
        tileMeta.aliases.some((alias) => c.name.toLowerCase().includes(alias))
      );
      if (match) return match.id;
    }
    return categories[0]?.id ?? 1;
  }, [selectedTile, categories]);

  const dupScopeKey = `${hostelId}-${floor}-${selectedTile}`;

  const floorDuplicates = useMemo(() => {
    return openIssues
      .filter(
        (i) =>
          i.status !== "RESOLVED" &&
          i.status !== "MERGED" &&
          i.hostel_id === hostelId &&
          i.floor === floor &&
          matchesCategoryChip(i.category_name, selectedTile)
      )
      .slice(0, 3);
  }, [openIssues, hostelId, floor, selectedTile]);

  useEffect(() => {
    const text = `${title} ${description}`.trim();
    if (text.length < 6) {
      setSemanticMatches([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await siskanriApi.checkDuplicates({
          hostel_id: hostelId,
          block_id: blockId,
          floor,
          category_id: resolvedCategoryId,
          title,
          description
        });
        setSemanticMatches(res.suggestions || []);
      } catch {
        setSemanticMatches([]);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hostelId, blockId, floor, resolvedCategoryId, title, description]);

  const mergedDuplicateCards = useMemo(() => {
    const byId = new Map<
      number,
      { id: number; title: string; room_or_location: string; impact_count: number; hasUserImpact: boolean }
    >();
    for (const item of floorDuplicates) {
      byId.set(item.id, {
        id: item.id,
        title: item.title,
        room_or_location: item.room_or_location,
        impact_count: item.impact_count,
        hasUserImpact: Boolean(upvotedIds[item.id] ?? item.has_user_impact)
      });
    }
    for (const cand of semanticMatches) {
      if (!byId.has(cand.issue_id)) {
        const matchOpen = openIssues.find((o) => o.id === cand.issue_id);
        byId.set(cand.issue_id, {
          id: cand.issue_id,
          title: cand.title,
          room_or_location: cand.room_or_location,
          impact_count: cand.impact_count,
          hasUserImpact: Boolean(upvotedIds[cand.issue_id] ?? matchOpen?.has_user_impact)
        });
      }
    }
    return Array.from(byId.values()).slice(0, 3);
  }, [floorDuplicates, semanticMatches, openIssues, upvotedIds]);

  function handlePickPhoto(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErr("Please attach an image file (.png, .jpg, .webp).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr("Photo exceeds the 5MB limit.");
      return;
    }
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setErr("");
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handlePickPhoto(dropped);
  }

  function triggerCobaltPulse() {
    setIrisPulseActive(false);
    window.setTimeout(() => setIrisPulseActive(true), 20);
    window.setTimeout(() => setIrisPulseActive(false), 3000);
  }

  async function handleVoiceReport(blob: Blob) {
    setErr("");
    setVoiceBusy(true);
    try {
      const res = await siskanriApi.voiceReportIssue(blob, hostelId);
      setVoiceTranscript(res.transcript);
      setVoiceProvider(res.provider || "Whisper");

      let nextTile: StudentCategoryTileKey = selectedTile;
      let nextRoom = roomNumber;

      if (res.draft.floor !== null && res.draft.floor !== undefined) {
        setFloor(res.draft.floor);
      }
      if (res.draft.room_or_location) {
        setRoomNumber(res.draft.room_or_location);
        nextRoom = res.draft.room_or_location;
      }
      if (res.draft.category_id && categories.length) {
        const cat = categories.find((c) => c.id === res.draft.category_id);
        if (cat) {
          const matchedTile = STUDENT_CATEGORY_TILES.find((t) =>
            t.aliases.some((a) => cat.name.toLowerCase().includes(a))
          );
          if (matchedTile) {
            setSelectedTile(matchedTile.key);
            nextTile = matchedTile.key;
          }
        }
      }
      const lower = `${res.transcript} ${res.draft.title} ${res.draft.description}`.toLowerCase();
      const urgentHit =
        lower.includes("urgent") ||
        lower.includes("leak") ||
        lower.includes("spark") ||
        lower.includes("power cut") ||
        lower.includes("lock");
      if (urgentHit) {
        setIsUrgent(true);
      }
      if (res.draft.title) setTitle(res.draft.title);
      if (res.draft.description) setDescription(res.draft.description);
      setSemanticMatches(res.duplicate_suggestions || []);
      setExtractedTags({
        category: nextTile,
        room: nextRoom,
        urgent: urgentHit
      });
      triggerCobaltPulse();
    } catch (e) {
      setErr(extractApiError(e));
    } finally {
      setVoiceBusy(false);
    }
  }

  async function handleUpvoteExisting(issueId: number) {
    setErr("");
    try {
      await toggleUpvote.mutateAsync(issueId);
      setUpvotedIds((prev) => ({ ...prev, [issueId]: true }));
      setMsg(`Upvoted ${formatTicketId(issueId)}! Saved duplicate spam and boosted priority.`);
    } catch (e) {
      setErr(extractApiError(e));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");

    const finalLocation = isCommonArea
      ? `Floor ${floor} · ${commonAreaLabel}`
      : roomNumber.trim() || `Floor ${floor}`;

    if (title.trim().length < 4) {
      setErr("Add a short title (at least 4 characters).");
      return;
    }
    if (description.trim().length < 8) {
      setErr("Describe the issue briefly (at least 8 characters).");
      return;
    }

    try {
      const created = await createIssue.mutateAsync({
        campus_id: activeCampusId === "chitkara-hp" ? 2 : 1,
        hostel_id: hostelId,
        block_id: blockId,
        floor,
        room_or_location: finalLocation,
        category_id: resolvedCategoryId,
        title: title.trim(),
        description: description.trim(),
        is_anonymous_to_staff: false,
        is_urgent: isUrgent,
        is_anonymous_public: isAnonymousPublic
      });

      if (photoFile) {
        await siskanriApi.uploadIssuePhoto(created.issue.id, photoFile);
      }

      setTitle("");
      setDescription("");
      setVoiceTranscript("");
      setExtractedTags(null);
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      setMsg(
        `Ticket ${formatTicketId(created.issue.id)} logged! Opening My Reports...`
      );
      window.setTimeout(() => onCreated(), 700);
    } catch (e) {
      setErr(extractApiError(e));
    }
  }

  const totalPeopleAffect = mergedDuplicateCards.reduce((sum, d) => sum + d.impact_count, 0);
  const showDupCard = mergedDuplicateCards.length > 0 && dismissedDupKey !== dupScopeKey;

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#141416] bg-[#FFFFFF] font-mono text-[11px] font-bold uppercase tracking-wider shadow-[2px_2px_0px_#141416]">
          UNDER 30 SECONDS · VOICE OR TEXT
        </span>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#141416] mt-2">
          REPORT ISSUE
        </h1>
        <p className="text-sm text-[#3F3F46] mt-1">
          Your hostel details are pre-filled. Pick a tile or speak naturally to Iris Voice AI.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column — Structured Report Form Card */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 rounded-xl border-2 border-[#141416] bg-[#FAFAF7] p-6 shadow-[4px_4px_0px_#141416] space-y-6"
        >
          {/* 1. Your Location */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#141416]">
                <MapPin className="w-3.5 h-3.5" /> 1. Your Location
              </div>
              <button
                type="button"
                onClick={() => setEditingLocation((v) => !v)}
                className="font-mono text-xs font-bold text-[#2563EB] hover:underline"
              >
                {editingLocation ? "Done" : "Change Location"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] bg-white font-mono text-xs font-semibold">
                {activeCampus.shortName}
              </span>
              <span className="px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] bg-white font-mono text-xs font-semibold">
                {selectedHostel?.name.replace(/\(Boys\)|\(Girls\)/gi, "").trim() || "Hostel"}
              </span>
              <span className="px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] bg-white font-mono text-xs font-semibold tabular-nums">
                Floor {floor}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] font-mono text-xs font-bold tabular-nums ${
                  irisPulseActive ? "bg-[#DBEAFE] ring-2 ring-[#2563EB] iris-cobalt-pulse" : "bg-[#FEF08A]"
                }`}
              >
                {isCommonArea ? commonAreaLabel : `Room ${roomNumber}`}
              </span>

              <button
                type="button"
                onClick={() => setIsCommonArea((v) => !v)}
                className={`tactile-btn ml-auto px-3 py-1 rounded-full border-[1.5px] border-[#141416] font-mono text-[11px] font-bold ${
                  isCommonArea
                    ? "bg-[#2563EB] text-white shadow-[2px_2px_0px_#141416]"
                    : "bg-white text-[#141416] shadow-[2px_2px_0px_#141416]"
                }`}
              >
                {isCommonArea ? "✓ Common Area" : "Common Area (Corridor / Washroom / Mess)"}
              </button>
            </div>

            {isCommonArea && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {COMMON_AREA_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCommonAreaLabel(preset)}
                    className={`tactile-btn px-2.5 py-1 rounded-lg border-[1.5px] border-[#141416] font-mono text-[11px] font-semibold ${
                      commonAreaLabel === preset
                        ? "bg-[#FACC15] text-[#141416]"
                        : "bg-white text-[#3F3F46]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}

            {editingLocation && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E4E4E7]">
                <select
                  aria-label="Hostel"
                  value={hostelId}
                  onChange={(e) => setHostelId(Number(e.target.value))}
                  className="pixel-input text-xs sm:col-span-2"
                >
                  {selectableHostels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Floor"
                  value={floor}
                  onChange={(e) => setFloor(Number(e.target.value))}
                  className="pixel-input text-xs font-mono"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((f) => (
                    <option key={f} value={f}>
                      Floor {f}
                    </option>
                  ))}
                </select>
                {isCommonArea ? (
                  <input
                    value={commonAreaLabel}
                    onChange={(e) => setCommonAreaLabel(e.target.value)}
                    placeholder="Area detail"
                    className="pixel-input text-xs font-mono"
                  />
                ) : (
                  <input
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. A-204"
                    className="pixel-input text-xs font-mono"
                  />
                )}
              </div>
            )}
          </div>

          {/* 2. Select Category */}
          <div>
            <div className="font-mono text-xs font-bold uppercase text-[#141416] mb-2.5">
              2. Select Category
            </div>
            <div className="grid grid-cols-3 gap-3">
              {STUDENT_CATEGORY_TILES.map((tile) => {
                const active = selectedTile === tile.key;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={() => setSelectedTile(tile.key)}
                    className={`tactile-btn rounded-xl border-2 border-[#141416] p-3 flex flex-col items-center justify-center gap-2 text-center ${
                      active
                        ? `bg-[#FACC15] shadow-[4px_4px_0px_#141416] ${
                            irisPulseActive ? "ring-2 ring-[#2563EB] iris-cobalt-pulse" : ""
                          }`
                        : "bg-white hover:bg-[#F4F3EE] shadow-[3px_3px_0px_#141416]"
                    }`}
                  >
                    <PixelCategoryIcon category={tile.key} className="w-6 h-6" />
                    <span className="font-display text-xs font-bold tracking-wide text-[#141416]">
                      {tile.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Issue Details */}
          <div className="space-y-4">
            <div className="font-mono text-xs font-bold uppercase text-[#141416]">
              3. Issue Details
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-[#52525B] mb-1">
                Issue Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. ${selectedTile} issue on Floor ${floor}`}
                className={`pixel-input text-sm ${
                  irisPulseActive ? "ring-2 ring-[#2563EB] iris-cobalt-pulse" : ""
                }`}
                required
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase text-[#52525B] mb-1">
                Description / Details
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One sentence helps maintenance bring the exact spare parts..."
                className={`pixel-input text-sm ${
                  irisPulseActive ? "ring-2 ring-[#2563EB] iris-cobalt-pulse" : ""
                }`}
                required
              />
            </div>

            {/* Drag & Drop 1-Photo Box */}
            <div>
              {photoPreviewUrl && photoFile ? (
                <div className="rounded-xl border-2 border-[#141416] bg-white p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={photoPreviewUrl}
                      alt="Upload preview"
                      className="w-14 h-14 object-cover rounded border-[1.5px] border-[#141416] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold truncate">{photoFile.name}</div>
                      <div className="font-mono text-[11px] text-[#52525B] tabular-nums">
                        {Math.round(photoFile.size / 1024)} KB attached
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(photoPreviewUrl);
                      setPhotoFile(null);
                      setPhotoPreviewUrl(null);
                    }}
                    className="p-2 rounded-lg border-[1.5px] border-[#141416] bg-[#FEE2E2] text-[#991B1B]"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`cursor-pointer rounded-xl border-2 border-dashed border-[#141416] p-4 flex items-center justify-between gap-3 text-xs transition-colors ${
                    dragActive ? "bg-[#FEF08A]" : "bg-white hover:bg-[#F4F3EE]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-medium text-[#3F3F46]">
                    <ImagePlus className="w-4 h-4 text-[#141416]" />
                    Drag &amp; drop a photo or <span className="font-bold underline">browse</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#52525B]">
                    Optional, Max 5MB <Upload className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handlePickPhoto(e.target.files?.[0] || null)}
                  />
                </label>
              )}
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`cursor-pointer rounded-xl border-2 border-[#141416] p-3 flex items-start gap-2.5 transition-colors ${
                  isUrgent
                    ? `bg-[#FEE2E2] ${irisPulseActive ? "ring-2 ring-[#2563EB]" : ""}`
                    : "bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#EF4444]"
                />
                <div>
                  <div className="font-display text-xs font-bold text-[#141416] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" /> Mark as Urgent
                  </div>
                  <p className="text-[11px] text-[#52525B] mt-0.5">
                    Power cut, water leak, or broken lock
                  </p>
                </div>
              </label>

              <label
                className={`cursor-pointer rounded-xl border-2 border-[#141416] p-3 flex items-start gap-2.5 transition-colors ${
                  isAnonymousPublic ? "bg-[#E0F2FE]" : "bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isAnonymousPublic}
                  onChange={(e) => setIsAnonymousPublic(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#2563EB]"
                />
                <div>
                  <div className="font-display text-xs font-bold text-[#141416] flex items-center gap-1">
                    <EyeOff className="w-3.5 h-3.5 text-[#2563EB]" /> Hide my name on public floor feed
                  </div>
                  <p className="text-[11px] text-[#52525B] mt-0.5">
                    Shows Room • Verified Student publicly.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {err && (
            <div className="rounded-xl border-2 border-[#141416] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]">
              {err}
            </div>
          )}
          {msg && (
            <div className="rounded-xl border-2 border-[#141416] bg-[#DCFCE7] px-3.5 py-2.5 text-xs font-bold text-[#166534] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}

          <button
            type="submit"
            disabled={createIssue.isPending}
            className="tactile-btn w-full rounded-xl border-2 border-[#141416] bg-[#FACC15] py-3 font-display text-base font-bold uppercase tracking-wide text-[#141416] shadow-[4px_4px_0px_#141416] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {createIssue.isPending ? "Submitting..." : "SUBMIT REPORT →"}
          </button>
        </motion.form>

        {/* Right Column — Active IRIS_VOICE.EXE + Live Duplicate Check */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 space-y-5"
        >
          {/* IRIS_VOICE.EXE Retro-OS Window */}
          <div className="rounded-xl border-2 border-[#141416] bg-[#FAFAF7] shadow-[6px_6px_0px_#141416] overflow-hidden">
            {/* Title Bar */}
            <div className="h-9 border-b-2 border-[#141416] px-3 flex items-center justify-between bg-[#F4F3EE] gap-2">
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
              <div className="flex-1 h-3 retro-pinstripes" />
              <span className="font-mono text-[11px] font-bold tracking-wider text-[#141416] px-1.5">
                IRIS_VOICE.EXE
              </span>
              <div className="flex-1 h-3 retro-pinstripes" />
              <div className="w-3.5 h-3.5 border-[1.5px] border-[#141416] bg-white shrink-0" />
            </div>

            <div className="p-5 space-y-4">
              {/* Top Status Row (Ready vs Active Listening) */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                {isListening ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#2563EB] text-white font-mono text-[10px] font-bold uppercase animate-pulse">
                    ● LISTENING • PUNJABI / ENGLISH
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#2563EB] text-white font-mono text-[10px] font-bold uppercase">
                    <Sparkles className="w-3 h-3" /> IRIS VOICE AI • READY
                  </span>
                )}

                {isListening ? (
                  <span className="font-mono text-xs font-bold text-[#EF4444] tabular-nums">
                    REC • 0:{String(listenSeconds).padStart(2, "0")}s
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-[#52525B]">
                    Hindi • Punjabi • Tamil • English
                  </span>
                )}
              </div>

              <p className="text-sm text-[#3F3F46] leading-relaxed">
                Speak naturally in Hindi, Punjabi, Tamil, or English — Iris extracts room, category, and urgency right into the form.
              </p>

              {/* Animated 1-Bit Pixel Soundwave */}
              <div
                className={`rounded-lg border-[1.5px] border-[#141416] px-3 py-3 flex items-end justify-between gap-1 h-12 transition-colors ${
                  isListening ? "bg-[#EFF6FF]" : "bg-white"
                }`}
              >
                {[38, 65, 90, 48, 82, 55, 95, 70, 42, 85, 60, 40, 78, 52, 88, 64, 46, 72].map(
                  (h, i) => (
                    <span
                      key={i}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${i * 0.06}s`
                      }}
                      className={`flex-1 rounded-[1px] ${
                        isListening
                          ? "bg-[#2563EB] iris-wave-bar-live"
                          : "bg-[#141416] iris-wave-bar"
                      }`}
                    />
                  )
                )}
              </div>

              {/* Voice Control */}
              <VoiceMicButton
                idleLabel="Tap to Speak (Hindi • Punjabi • Tamil • English)"
                recordingLabel="Stop & Auto-Fill Form"
                disabled={voiceBusy}
                onListeningChange={setIsListening}
                onAudioCaptured={handleVoiceReport}
                className="w-full justify-center tactile-btn"
              />

              {/* Live Transcription & Auto-Extracted Tags */}
              {voiceTranscript && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border-[1.5px] border-[#141416] bg-[#EFF6FF] p-3.5 text-xs space-y-2.5"
                >
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase text-[#2563EB]">
                      Live Transcript ({voiceProvider})
                    </div>
                    <p className="italic text-[#141416] mt-0.5">&quot;{voiceTranscript}&quot;</p>
                  </div>

                  {extractedTags && (
                    <div className="pt-2 border-t border-[#BFDBFE] space-y-1">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#141416]">
                        Auto-Extracted Tags
                      </div>
                      <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#141416]">
                          <CheckSquare className="w-3 h-3 text-[#2563EB]" /> Category:{" "}
                          {extractedTags.category}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#141416]">
                          <CheckSquare className="w-3 h-3 text-[#2563EB]" /> Room:{" "}
                          {extractedTags.room}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#141416]">
                          <CheckSquare className="w-3 h-3 text-[#2563EB]" /> Urgent:{" "}
                          {extractedTags.urgent ? "Yes" : "Normal"}
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          </div>

          {/* Live Duplicate Check Card (Directly Below IRIS_VOICE.EXE) */}
          <AnimatePresence mode="wait">
            {showDupCard ? (
              <motion.div
                key={`dup-${dupScopeKey}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border-2 border-[#141416] bg-[#FACC15] p-4 shadow-[4px_4px_0px_#141416] space-y-3"
              >
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase text-[#141416]">
                    ⚠ SIMILAR ISSUE ALREADY REPORTED
                  </div>
                  <p className="text-sm font-bold text-[#141416] mt-0.5">
                    {totalPeopleAffect || mergedDuplicateCards.length} student
                    {(totalPeopleAffect || mergedDuplicateCards.length) > 1 ? "s" : ""} on Floor{" "}
                    {floor} already reported a {selectedTile} issue — upvote theirs instead?
                  </p>
                </div>

                <div className="space-y-2.5">
                  {mergedDuplicateCards.map((cand) => (
                    <div
                      key={cand.id}
                      className="rounded-lg border-[1.5px] border-[#141416] bg-[#FAFAF7] p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] font-bold text-[#52525B] tabular-nums">
                            {formatTicketId(cand.id)} · {cand.room_or_location}
                          </span>
                          <div className="font-semibold text-xs text-[#141416] mt-0.5">
                            {cand.title}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded border border-[#141416] bg-white shrink-0 tabular-nums">
                          {cand.impact_count} votes
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={cand.hasUserImpact}
                        onClick={() => handleUpvoteExisting(cand.id)}
                        className={`tactile-btn inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#141416] px-3 py-1 font-mono text-xs font-bold ${
                          cand.hasUserImpact
                            ? "bg-[#4ADE80] text-[#141416]"
                            : "bg-white text-[#141416] shadow-[2px_2px_0px_#141416]"
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        {cand.hasUserImpact ? "✓ UPVOTED EXISTING" : "+1 UPVOTE EXISTING"}
                        {!cand.hasUserImpact && <ArrowRight className="w-3 h-3" />}
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setDismissedDupKey(dupScopeKey)}
                  className="font-mono text-[11px] font-bold underline text-[#141416] hover:text-[#3F3F46]"
                >
                  No, continue reporting new issue
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="dup-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border-2 border-[#141416] bg-white p-4 shadow-[4px_4px_0px_#141416]"
              >
                <div className="font-mono text-[11px] font-bold uppercase text-[#52525B]">
                  SIMILAR REPORT CHECK
                </div>
                <p className="text-xs text-[#3F3F46] mt-1">
                  No open <span className="font-semibold">{selectedTile}</span> issues found yet on Floor{" "}
                  <span className="font-mono font-bold tabular-nums">{floor}</span>.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
