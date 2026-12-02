import {
  CHITKARA_HOSTELS,
  getCampusConfig,
  loadUserPrefs
} from "../data/campuses";
import { DEMO_EMAIL_STORAGE_KEY } from "./client";
import type {
  AnalyticsOverviewResponse,
  CategoryResponse,
  DuplicateCandidate,
  DuplicateSuggestionOut,
  HostelResponse,
  ImpactConfirmResponse,
  IrisChatResponse,
  IrisSessionDetailOut,
  IssueCreateRequest,
  IssueCreateResponse,
  IssueDetailOut,
  IssueStatus,
  IssueSummaryOut,
  NotificationOut,
  PriorityQueueResponse,
  ScoringConfigResponse,
  StaffSummaryResponse,
  TokenResponse,
  UserResponse,
  VoiceAskIrisResponse,
  VoiceReportIssueResponse,
  VoiceTranscriptionResponse
} from "./types";

const hoursAgoIso = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const DEMO_USERS: Record<string, UserResponse> = {
  "kaustubh@siskanri.edu": {
    id: 2,
    email: "kaustubh@siskanri.edu",
    full_name: "Kaustubh Sharma",
    role: "STUDENT",
    hostel_id: 1,
    block_id: 1,
    room_number: "A-204",
    is_active: true,
    created_at: hoursAgoIso(720)
  },
  "warden@siskanri.edu": {
    id: 1,
    email: "warden@siskanri.edu",
    full_name: "Dr. Meera Nair",
    role: "WARDEN",
    hostel_id: null,
    block_id: null,
    room_number: null,
    is_active: true,
    created_at: hoursAgoIso(1440)
  },
  "ramesh.staff@siskanri.edu": {
    id: 4,
    email: "ramesh.staff@siskanri.edu",
    full_name: "Ramesh Kumar (Electrician)",
    role: "STAFF",
    hostel_id: 1,
    block_id: null,
    room_number: null,
    is_active: true,
    created_at: hoursAgoIso(900)
  }
};

const DEMO_HOSTELS: HostelResponse[] = CHITKARA_HOSTELS.map((h) => ({
  id: h.id,
  code: h.code,
  name: h.name,
  campus: getCampusConfig(h.campusId).backendCampusName,
  blocks: h.blocks.map((b) => ({
    id: b.id,
    hostel_id: h.id,
    name: b.name,
    total_floors: b.total_floors
  }))
}));

const DEMO_CATEGORIES: CategoryResponse[] = [
  {
    id: 1,
    name: "Electrical",
    description: "Wiring faults, MCB trips, switches, corridor lighting",
    severity_weight: 8.5,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 2,
    name: "Plumbing",
    description: "Leaking pipes, bathroom taps, water supply failures",
    severity_weight: 7.5,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 3,
    name: "Network / Wi-Fi",
    description: "Access point downtime, Ethernet ports, slow LAN",
    severity_weight: 6.0,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 4,
    name: "HVAC / Fans",
    description: "Ceiling fans, coolers, corridor ventilation",
    severity_weight: 5.5,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 5,
    name: "Sanitation",
    description: "Restroom hygiene, clogged drains, waste bins",
    severity_weight: 8.0,
    is_active: true,
    updated_at: hoursAgoIso(48)
  }
];

const DEMO_STAFF: StaffSummaryResponse[] = [
  { id: 4, full_name: "Ramesh Kumar (Electrician)", email: "ramesh.staff@siskanri.edu", hostel_id: 1 },
  { id: 5, full_name: "Suresh Verma (Plumber)", email: "suresh.staff@siskanri.edu", hostel_id: 11 }
];

let demoAgeMultiplier = 0.25;
let demoDupThreshold = 0.35;
let demoNextId = 105;

const DEMO_ISSUES: IssueDetailOut[] = [
  {
    id: 101,
    hostel_id: 1,
    hostel_name: "Marco Polo Hostel(Boys)",
    block_id: 1,
    block_name: "Wing A",
    floor: 2,
    room_or_location: "Floor 2 Corridor & A-204",
    category_id: 1,
    category_name: "Electrical",
    title: "Floor 2 corridor MCB keeps tripping every evening",
    description:
      "Main circuit breaker near room A-204 sparks and trips whenever geysers run concurrently, cutting corridor lights in Marco Polo Hostel(Boys).",
    status: "IN_REVIEW",
    impact_count: 6,
    score: {
      impact_count: 6,
      severity_weight: 8.5,
      age_hours: 14.5,
      age_multiplier_per_hour: 0.25,
      age_component: 3.63,
      total_score: 54.63
    },
    reopen_count: 0,
    assigned_staff_id: null,
    assigned_staff_name: null,
    has_user_impact: true,
    is_own_report: true,
    reporter_name: "Kaustubh Sharma",
    created_at: hoursAgoIso(14.5),
    updated_at: hoursAgoIso(2),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 1, from_status: null, to_status: "OPEN", changed_by_id: 2, note: "Reported via student portal", created_at: hoursAgoIso(14.5) },
      { id: 2, from_status: "OPEN", to_status: "IN_REVIEW", changed_by_id: 1, note: "Escalated for electrician dispatch", created_at: hoursAgoIso(2) }
    ]
  },
  {
    id: 102,
    hostel_id: 7,
    hostel_name: "Nightingale Hostel",
    block_id: 8,
    block_name: "Wing N1",
    floor: 1,
    room_or_location: "West Wing Washroom",
    category_id: 2,
    category_name: "Plumbing",
    title: "Cold water pipe leaking under sink bay 2",
    description: "PVC elbow joint drips continuously onto the washroom walkway in Nightingale Hostel, causing a slippery floor.",
    status: "AWAITING_VERIFICATION",
    impact_count: 4,
    score: {
      impact_count: 4,
      severity_weight: 7.5,
      age_hours: 9.0,
      age_multiplier_per_hour: 0.25,
      age_component: 2.25,
      total_score: 32.25
    },
    reopen_count: 0,
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
    has_user_impact: false,
    is_own_report: true,
    reporter_name: "Ananya Verma",
    created_at: hoursAgoIso(9),
    updated_at: hoursAgoIso(0.5),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [
      {
        id: 11,
        issue_id: 102,
        uploaded_by_id: 4,
        notes: "Replaced brass compression valve and sealed thread with PTFE tape.",
        file_name: "valve-seal-check.jpg",
        mime_type: "image/jpeg",
        file_size: 84210,
        created_at: hoursAgoIso(0.5)
      }
    ],
    verifications: [],
    status_history: [
      { id: 3, from_status: null, to_status: "OPEN", changed_by_id: 2, note: null, created_at: hoursAgoIso(9) },
      { id: 4, from_status: "OPEN", to_status: "ASSIGNED", changed_by_id: 1, note: "Assigned on morning shift", created_at: hoursAgoIso(6) },
      { id: 5, from_status: "ASSIGNED", to_status: "IN_PROGRESS", changed_by_id: 4, note: "Spares collected", created_at: hoursAgoIso(3) },
      { id: 6, from_status: "IN_PROGRESS", to_status: "AWAITING_VERIFICATION", changed_by_id: 4, note: "Pressure tested 20 min", created_at: hoursAgoIso(0.5) }
    ]
  },
  {
    id: 103,
    hostel_id: 11,
    hostel_name: "Aryabhatta Hostel",
    block_id: 12,
    block_name: "Block H1",
    floor: 3,
    room_or_location: "H1-310 Reading Lounge",
    category_id: 3,
    category_name: "Network / Wi-Fi",
    title: "Access point AP-H1 blinking red, no Wi-Fi in Baddi Wing",
    description: "Students cannot connect laptops in Aryabhatta Hostel (Himachal Campus) 3rd floor reading lounge since midnight.",
    status: "ASSIGNED",
    impact_count: 5,
    score: {
      impact_count: 5,
      severity_weight: 6.0,
      age_hours: 11.2,
      age_multiplier_per_hour: 0.25,
      age_component: 2.8,
      total_score: 32.8
    },
    reopen_count: 1,
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
    has_user_impact: false,
    is_own_report: false,
    reporter_name: "Rohan Thakur",
    created_at: hoursAgoIso(11.2),
    updated_at: hoursAgoIso(1),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 7, from_status: null, to_status: "OPEN", changed_by_id: 3, note: null, created_at: hoursAgoIso(11.2) },
      { id: 8, from_status: "OPEN", to_status: "ASSIGNED", changed_by_id: 1, note: "Check PoE injector", created_at: hoursAgoIso(1) }
    ]
  },
  {
    id: 104,
    hostel_id: 14,
    hostel_name: "Kalpana Chawla Hostel",
    block_id: 16,
    block_name: "Block K1",
    floor: 2,
    room_or_location: "K1-208 Hot Water Bay",
    category_id: 2,
    category_name: "Plumbing",
    title: "Solar water heater pressure drop in morning hours",
    description: "Outlet pressure drops significantly on 2nd floor showers between 7 AM and 8:30 AM.",
    status: "OPEN",
    impact_count: 4,
    score: {
      impact_count: 4,
      severity_weight: 7.5,
      age_hours: 5.0,
      age_multiplier_per_hour: 0.25,
      age_component: 1.25,
      total_score: 31.25
    },
    reopen_count: 0,
    assigned_staff_id: null,
    assigned_staff_name: null,
    has_user_impact: false,
    is_own_report: false,
    reporter_name: "Priya Chauhan",
    created_at: hoursAgoIso(5),
    updated_at: hoursAgoIso(1),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 9, from_status: null, to_status: "OPEN", changed_by_id: 6, note: "Reported at Baddi campus", created_at: hoursAgoIso(5) }
    ]
  }
];

const DEMO_DUPLICATES: DuplicateSuggestionOut[] = [
  {
    id: 1,
    source_issue_id: 103,
    source_title: "Access point AP-H1 blinking red, no Wi-Fi in Baddi Wing",
    source_description: "Aryabhatta Hostel Block H1 3rd floor reading lounge Wi-Fi down since midnight.",
    suggested_issue_id: 101,
    suggested_title: "Floor 2 corridor MCB keeps tripping every evening",
    suggested_description: "Breaker trips affecting corridor power and PoE switch.",
    similarity_score: 0.42,
    status: "PENDING",
    created_at: hoursAgoIso(4)
  }
];

const DEMO_NOTIFICATIONS: NotificationOut[] = [
  {
    id: 1,
    issue_id: 102,
    event_type: "VERIFICATION_REQUESTED",
    title: "Fix Ready for Verification — #102",
    message: "Maintenance marked Cold water pipe leaking (Nightingale Hostel) as repaired. Please confirm or reopen.",
    is_read: false,
    created_at: hoursAgoIso(0.5)
  },
  {
    id: 2,
    issue_id: 101,
    event_type: "IMPACT_CONFIRMED",
    title: "6 Students Affected — #101",
    message: "Priority score surged to 54.63 for Marco Polo Hostel Floor 2 MCB issue.",
    is_read: false,
    created_at: hoursAgoIso(2)
  }
];

const DEMO_IRIS_SESSIONS: Record<string, IrisSessionDetailOut> = {
  "demo-session-1": {
    id: "demo-session-1",
    title: "Chitkara Hostel Maintenance & Priority Guide",
    created_at: hoursAgoIso(1),
    updated_at: hoursAgoIso(1),
    messages: [
      {
        id: 1,
        role: "assistant",
        content:
          "Namaste! I am Iris, your Siskanri Chitkara Hostel assistant. Ask me how priority scores (I × S) + A work, check open issues in Punjab or HP campus, or ask how to verify a repair.",
        created_at: hoursAgoIso(1)
      }
    ]
  }
};

function recalc(issue: IssueDetailOut): IssueDetailOut {
  const cat = DEMO_CATEGORIES.find((c) => c.id === issue.category_id);
  const s = cat ? cat.severity_weight : issue.score.severity_weight;
  const ageHours = Number(
    ((Date.now() - new Date(issue.created_at).getTime()) / 3600000).toFixed(2)
  );
  const ageComp = Number((ageHours * demoAgeMultiplier).toFixed(2));
  const total = Number((issue.impact_count * s + ageComp).toFixed(2));
  return {
    ...issue,
    category_name: cat ? cat.name : issue.category_name,
    score: {
      impact_count: issue.impact_count,
      severity_weight: s,
      age_hours: ageHours,
      age_multiplier_per_hour: demoAgeMultiplier,
      age_component: ageComp,
      total_score: total
    }
  };
}

function activeDemoUser(): UserResponse {
  const email = localStorage.getItem(DEMO_EMAIL_STORAGE_KEY) || "kaustubh@siskanri.edu";
  const base = DEMO_USERS[email] || DEMO_USERS["kaustubh@siskanri.edu"];
  const prefs = loadUserPrefs();
  return {
    ...base,
    full_name: prefs.fullName || base.full_name,
    hostel_id: base.role === "STUDENT" ? prefs.hostelId || base.hostel_id : base.hostel_id,
    room_number: base.role === "STUDENT" ? prefs.roomNumber || base.room_number : base.room_number
  };
}

export const demoStore = {
  isEnabled(): boolean {
    return Boolean(localStorage.getItem(DEMO_EMAIL_STORAGE_KEY));
  },
  enable(email = "kaustubh@siskanri.edu"): TokenResponse {
    const base = DEMO_USERS[email] || DEMO_USERS["kaustubh@siskanri.edu"];
    localStorage.setItem(DEMO_EMAIL_STORAGE_KEY, base.email);
    return {
      access_token: `demo-${base.role.toLowerCase()}`,
      token_type: "bearer",
      user: activeDemoUser()
    };
  },
  disable(): void {
    localStorage.removeItem(DEMO_EMAIL_STORAGE_KEY);
  },
  me(): UserResponse {
    return activeDemoUser();
  },
  hostels(): HostelResponse[] {
    return DEMO_HOSTELS;
  },
  categories(): CategoryResponse[] {
    return DEMO_CATEGORIES;
  },
  staff(): StaffSummaryResponse[] {
    return DEMO_STAFF;
  },
  nearby(): IssueSummaryOut[] {
    return DEMO_ISSUES.filter((i) => !i.merged_into_id).map(recalc);
  },
  my(): IssueSummaryOut[] {
    return DEMO_ISSUES.filter((i) => i.is_own_report || i.has_user_impact).map(recalc);
  },
  issueDetail(id: number): IssueDetailOut {
    const found = DEMO_ISSUES.find((i) => i.id === id);
    if (!found) throw new Error("Issue not found.");
    return recalc(found);
  },
  checkDuplicates(title: string, description: string): DuplicateCandidate[] {
    const tokens = `${title} ${description}`.toLowerCase().split(/\s+/).filter(Boolean);
    return DEMO_ISSUES.filter((i) => i.status !== "RESOLVED")
      .map((i) => {
        const hay = `${i.title} ${i.description}`.toLowerCase();
        const matches = tokens.filter((t) => t.length > 3 && hay.includes(t)).length;
        const sim = Number(Math.min(0.95, matches * 0.2 + 0.15).toFixed(2));
        return {
          issue_id: i.id,
          title: i.title,
          description: i.description,
          status: i.status,
          room_or_location: i.room_or_location,
          impact_count: i.impact_count,
          similarity_score: sim,
          created_at: i.created_at
        };
      })
      .filter((c) => c.similarity_score >= demoDupThreshold);
  },
  createIssue(payload: IssueCreateRequest): IssueCreateResponse {
    const user = activeDemoUser();
    const hostel = DEMO_HOSTELS.find((h) => h.id === payload.hostel_id) || DEMO_HOSTELS[0];
    const block = hostel.blocks.find((b) => b.id === payload.block_id) || hostel.blocks[0];
    const cat = DEMO_CATEGORIES.find((c) => c.id === payload.category_id) || DEMO_CATEGORIES[0];
    const newId = demoNextId++;
    const now = new Date().toISOString();
    const created: IssueDetailOut = recalc({
      id: newId,
      hostel_id: hostel.id,
      hostel_name: hostel.name,
      block_id: block.id,
      block_name: block.name,
      floor: payload.floor,
      room_or_location: payload.room_or_location,
      category_id: cat.id,
      category_name: cat.name,
      title: payload.title,
      description: payload.description,
      status: "OPEN",
      impact_count: 1,
      score: {
        impact_count: 1,
        severity_weight: cat.severity_weight,
        age_hours: 0,
        age_multiplier_per_hour: demoAgeMultiplier,
        age_component: 0,
        total_score: cat.severity_weight
      },
      reopen_count: 0,
      assigned_staff_id: null,
      assigned_staff_name: null,
      has_user_impact: true,
      is_own_report: true,
      reporter_name: user.full_name,
      created_at: now,
      updated_at: now,
      resolved_at: null,
      merged_into_id: null,
      evidence_items: [],
      verifications: [],
      status_history: [
        { id: Date.now(), from_status: null, to_status: "OPEN", changed_by_id: user.id, note: "Submitted in Sandbox", created_at: now }
      ]
    });
    DEMO_ISSUES.unshift(created);
    return { issue: created, duplicate_suggestions: [] };
  },
  confirmImpact(id: number): ImpactConfirmResponse {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const already = item.has_user_impact;
    if (!already) {
      item.impact_count += 1;
      item.has_user_impact = true;
    }
    const upd = recalc(item);
    item.score = upd.score;
    return {
      issue_id: id,
      impact_count: item.impact_count,
      already_confirmed: already,
      score: upd.score
    };
  },
  verifyIssue(id: number, isConfirmed: boolean, feedback?: string): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const next: IssueStatus = isConfirmed ? "RESOLVED" : "REOPENED";
    const now = new Date().toISOString();
    item.status_history.push({
      id: Date.now(),
      from_status: item.status,
      to_status: next,
      changed_by_id: activeDemoUser().id,
      note: feedback || (isConfirmed ? "Verified fixed by student" : "Reopened by student"),
      created_at: now
    });
    item.status = next;
    item.updated_at = now;
    if (isConfirmed) item.resolved_at = now;
    else item.reopen_count += 1;
    return recalc(item);
  },
  triageQueue(): PriorityQueueResponse {
    const items = DEMO_ISSUES.filter((i) => !i.merged_into_id && i.status !== "RESOLVED")
      .map(recalc)
      .sort((a, b) => b.score.total_score - a.score.total_score);
    return { total: items.length, items };
  },
  duplicateSuggestions(): DuplicateSuggestionOut[] {
    return DEMO_DUPLICATES.filter((d) => d.status === "PENDING");
  },
  mergeDuplicate(suggestionId: number): IssueDetailOut {
    const dup = DEMO_DUPLICATES.find((d) => d.id === suggestionId);
    if (dup) dup.status = "ACCEPTED";
    const parent = DEMO_ISSUES.find((i) => i.id === (dup?.suggested_issue_id ?? 101))!;
    parent.impact_count += 2;
    return recalc(parent);
  },
  dismissDuplicate(suggestionId: number): DuplicateSuggestionOut {
    const dup = DEMO_DUPLICATES.find((d) => d.id === suggestionId)!;
    dup.status = "DISMISSED";
    return dup;
  },
  reviewIssue(id: number, note?: string): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id)!;
    item.status = "IN_REVIEW";
    item.status_history.push({
      id: Date.now(),
      from_status: "OPEN",
      to_status: "IN_REVIEW",
      changed_by_id: 1,
      note: note || "Moved to warden review",
      created_at: new Date().toISOString()
    });
    return recalc(item);
  },
  assignIssue(id: number, staffId: number, note?: string): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id)!;
    const staff = DEMO_STAFF.find((s) => s.id === staffId) || DEMO_STAFF[0];
    item.assigned_staff_id = staff.id;
    item.assigned_staff_name = staff.full_name;
    const prev = item.status;
    item.status = "ASSIGNED";
    item.status_history.push({
      id: Date.now(),
      from_status: prev,
      to_status: "ASSIGNED",
      changed_by_id: 1,
      note: note || `Assigned to ${staff.full_name}`,
      created_at: new Date().toISOString()
    });
    return recalc(item);
  },
  updateCategoryWeight(id: number, severityWeight: number): CategoryResponse {
    const cat = DEMO_CATEGORIES.find((c) => c.id === id)!;
    cat.severity_weight = severityWeight;
    cat.updated_at = new Date().toISOString();
    return cat;
  },
  scoringConfig(): ScoringConfigResponse {
    return {
      id: 1,
      hostel_id: null,
      age_multiplier_per_hour: demoAgeMultiplier,
      duplicate_similarity_threshold: demoDupThreshold,
      updated_at: new Date().toISOString()
    };
  },
  updateScoringConfig(ageMult?: number, dupThresh?: number): ScoringConfigResponse {
    if (ageMult !== undefined) demoAgeMultiplier = ageMult;
    if (dupThresh !== undefined) demoDupThreshold = dupThresh;
    return this.scoringConfig();
  },
  analytics(): AnalyticsOverviewResponse {
    const total = DEMO_ISSUES.length;
    const resolved = DEMO_ISSUES.filter((i) => i.status === "RESOLVED").length;
    return {
      total_issues: total,
      open_queue_count: total - resolved,
      awaiting_verification_count: DEMO_ISSUES.filter((i) => i.status === "AWAITING_VERIFICATION").length,
      resolved_count: resolved,
      reopened_count: DEMO_ISSUES.filter((i) => i.reopen_count > 0 || i.status === "REOPENED").length,
      mean_time_to_resolution_hours: 4.8,
      duplicate_suggestions_total: 4,
      duplicate_accepted_count: 3,
      duplicate_acceptance_rate: 0.75,
      verification_confirmed_count: 11,
      verification_rejected_count: 1,
      verification_pass_rate: 0.917,
      category_breakdown: DEMO_CATEGORIES.map((cat) => {
        const subset = DEMO_ISSUES.filter((i) => i.category_id === cat.id);
        return {
          category_id: cat.id,
          category_name: cat.name,
          total_issues: subset.length,
          open_issues: subset.filter((i) => i.status !== "RESOLVED").length,
          resolved_issues: subset.filter((i) => i.status === "RESOLVED").length
        };
      })
    };
  },
  assignedTickets(): IssueSummaryOut[] {
    return DEMO_ISSUES.filter((i) => i.assigned_staff_id !== null).map(recalc);
  },
  startRepair(id: number): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id)!;
    item.status = "IN_PROGRESS";
    item.status_history.push({
      id: Date.now(),
      from_status: "ASSIGNED",
      to_status: "IN_PROGRESS",
      changed_by_id: 4,
      note: "Repair started on site",
      created_at: new Date().toISOString()
    });
    return recalc(item);
  },
  uploadEvidence(id: number, notes: string, file?: File | null) {
    const item = DEMO_ISSUES.find((i) => i.id === id)!;
    const ev = {
      id: Date.now(),
      issue_id: id,
      uploaded_by_id: 4,
      notes,
      file_name: file?.name ?? null,
      mime_type: file?.type ?? null,
      file_size: file?.size ?? null,
      created_at: new Date().toISOString()
    };
    item.evidence_items.push(ev);
    return ev;
  },
  completeRepair(id: number): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id)!;
    if (item.evidence_items.length === 0) {
      throw new Error("Attach repair notes/evidence before marking work complete.");
    }
    item.status = "AWAITING_VERIFICATION";
    return recalc(item);
  },
  notifications(): NotificationOut[] {
    return DEMO_NOTIFICATIONS;
  },
  markNotificationRead(id: number): NotificationOut {
    const n = DEMO_NOTIFICATIONS.find((x) => x.id === id)!;
    n.is_read = true;
    return n;
  },
  irisChat(message: string, sessionId?: string | null): IrisChatResponse {
    const sid = sessionId || "demo-session-1";
    const sess = DEMO_IRIS_SESSIONS[sid] || DEMO_IRIS_SESSIONS["demo-session-1"];
    const now = new Date().toISOString();
    sess.messages.push({ id: Date.now(), role: "user", content: message, created_at: now });
    const lower = message.toLowerCase();
    const offTopic = /movie|cricket|recipe|crypto|bitcoin|song|joke/.test(lower);
    const reply = offTopic
      ? "I can only assist with Siskanri hostel maintenance, issue reporting, repairs, and triage workflows."
      : lower.includes("score") || lower.includes("priority")
      ? "Siskanri calculates priority live using (I × S) + A: Impact count (students affected) × Category severity weight S + (Hours open × Age multiplier A). Confirming 'Affects Me Too (+1)' raises priority immediately."
      : `In Marco Polo Hostel(Boys) at Chitkara Punjab right now, Issue #101 (Floor 2 MCB tripping, score 54.63) leads the priority queue, while Aryabhatta Hostel in HP leads with #103. Ask to submit a report or filter issues anytime!`;
    sess.messages.push({ id: Date.now() + 1, role: "assistant", content: reply, created_at: now });
    return { session_id: sid, reply, refused_off_topic: offTopic };
  },
  irisSessions() {
    return Object.values(DEMO_IRIS_SESSIONS).map(({ id, title, created_at, updated_at }) => ({
      id,
      title,
      created_at,
      updated_at
    }));
  },
  irisSessionDetail(sid: string) {
    return DEMO_IRIS_SESSIONS[sid] || DEMO_IRIS_SESSIONS["demo-session-1"];
  },
  voiceTranscribe(): VoiceTranscriptionResponse {
    return {
      transcript: "Ceiling fan regulator sparking in Marco Polo Hostel Wing A room 204 floor 2.",
      language: "en",
      provider: "demo-whisper"
    };
  },
  voiceReportIssue(): VoiceReportIssueResponse {
    return {
      transcript: "Floor 2 corridor switchboard near A-204 sparks whenever lights turn on.",
      language: "en",
      provider: "demo-whisper",
      draft: {
        hostel_id: 1,
        block_id: 1,
        block_name: "Wing A",
        floor: 2,
        room_or_location: "Floor 2 Corridor near A-204",
        category_id: 1,
        category_name: "Electrical",
        title: "Corridor switchboard near A-204 sparking",
        description: "Voice report: Floor 2 corridor switchboard near room A-204 sparks when corridor lights are turned on."
      },
      duplicate_suggestions: [
        {
          issue_id: 101,
          title: "Floor 2 corridor MCB keeps tripping every evening",
          description: "Main circuit breaker near room A-204 sparks and trips whenever geysers run concurrently.",
          status: "IN_REVIEW",
          room_or_location: "Floor 2 Corridor & A-204",
          impact_count: 6,
          similarity_score: 0.72,
          created_at: hoursAgoIso(14.5)
        }
      ]
    };
  },
  voiceAskIris(sessionId?: string | null): VoiceAskIrisResponse {
    const transcript = "What is the priority score of the Floor 2 MCB issue?";
    const chat = this.irisChat(transcript, sessionId);
    return {
      transcript,
      language: "en",
      provider: "demo-whisper",
      session_id: chat.session_id,
      iris_reply: chat.reply,
      refused_off_topic: chat.refused_off_topic
    };
  }
};
