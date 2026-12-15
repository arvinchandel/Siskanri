import {
  CHITKARA_HOSTELS,
  getCampusConfig,
  loadUserPrefs
} from "../data/campuses";
import { DEMO_EMAIL_STORAGE_KEY } from "./client";
import type {
  AnalyticsOverviewResponse,
  CampusPulseResponse,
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
const hoursFromNowIso = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();

const DEMO_USERS: Record<string, UserResponse> = {
  "kaustubh@siskanri.edu": {
    id: 2,
    email: "kaustubh@siskanri.edu",
    full_name: "Kaustubh Sharma",
    role: "STUDENT",
    gender: "Male",
    campus_id: 1,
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
    gender: "Female",
    campus_id: 1,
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
    gender: "Male",
    campus_id: 1,
    hostel_id: 1,
    block_id: null,
    room_number: null,
    is_active: true,
    created_at: hoursAgoIso(900)
  }
};

const DEMO_HOSTELS: HostelResponse[] = CHITKARA_HOSTELS.map((h) => ({
  id: h.id,
  campus_id: h.campusId === "chitkara-punjab" ? 1 : 2,
  code: h.code,
  name: h.name,
  campus: getCampusConfig(h.campusId).backendCampusName,
  gender: h.gender,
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
    sla_hours: 6,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 2,
    name: "Plumbing",
    description: "Leaking pipes, bathroom taps, water supply failures",
    severity_weight: 7.5,
    sla_hours: 8,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 3,
    name: "Network / Wi-Fi",
    description: "Access point downtime, Ethernet ports, slow LAN",
    severity_weight: 6.0,
    sla_hours: 12,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 4,
    name: "Sanitation",
    description: "Restroom hygiene, clogged drains, waste bins",
    severity_weight: 8.0,
    sla_hours: 12,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 5,
    name: "Carpentry / HVAC",
    description: "Doors, locks, window latches, ceiling fans",
    severity_weight: 4.5,
    sla_hours: 48,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 6,
    name: "Furniture",
    description: "Study desks, chairs, bunk beds, cupboard hinges",
    severity_weight: 4.0,
    sla_hours: 48,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 7,
    name: "Cleaning",
    description: "Corridor mopping, washroom deep-clean, spill cleanup",
    severity_weight: 6.5,
    sla_hours: 12,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 8,
    name: "Security",
    description: "Main gate locks, corridor CCTV, emergency latches",
    severity_weight: 9.0,
    sla_hours: 4,
    is_active: true,
    updated_at: hoursAgoIso(48)
  },
  {
    id: 9,
    name: "Other",
    description: "Water coolers, laundry area, or general hostel upkeep",
    severity_weight: 4.5,
    sla_hours: 24,
    is_active: true,
    updated_at: hoursAgoIso(48)
  }
];

const DEMO_AFTER_PHOTO_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">
      <rect width="240" height="160" fill="#ECFDF5"/>
      <rect x="8" y="8" width="224" height="144" rx="8" fill="#FFFFFF" stroke="#141416" stroke-width="4"/>
      <rect x="24" y="54" width="192" height="22" fill="#94A3B8" stroke="#141416" stroke-width="3"/>
      <rect x="92" y="42" width="56" height="46" rx="4" fill="#FACC15" stroke="#141416" stroke-width="3"/>
      <circle cx="120" cy="65" r="10" fill="#4ADE80" stroke="#141416" stroke-width="3"/>
      <rect x="24" y="106" width="124" height="26" rx="4" fill="#4ADE80" stroke="#141416" stroke-width="3"/>
      <text x="86" y="123" font-family="monospace" font-size="12" font-weight="bold" text-anchor="middle" fill="#141416">VALVE SEALED ✓</text>
    </svg>`
  );

const DEMO_STAFF: StaffSummaryResponse[] = [
  { id: 4, full_name: "Ramesh Kumar (Electrician)", email: "ramesh.staff@siskanri.edu", campus_id: 1, hostel_id: 1, active_ticket_count: 2 },
  { id: 5, full_name: "Suresh Verma (Plumber)", email: "suresh.staff@siskanri.edu", campus_id: 2, hostel_id: 11, active_ticket_count: 1 }
];

let demoAgeMultiplier = 0.25;
let demoDupThreshold = 0.35;
let demoNextId = 107;
let demoIrisStrikes = 0;
let demoIrisBlockedUntil: number | null = null;

const DEMO_ISSUES: IssueDetailOut[] = [
  {
    id: 101,
    campus_id: 1,
    campus_short_name: "Punjab (Rajpura)",
    hostel_id: 1,
    hostel_name: "Marco Polo Hostel(Boys)",
    block_id: 1,
    block_name: "Wing A",
    floor: 2,
    room_or_location: "Floor 2 Corridor & A-204",
    category_id: 1,
    category_name: "Electrical",
    sla_hours: 6,
    sla_due_at: hoursAgoIso(8),
    sla_remaining_hours: -8.0,
    is_overdue: true,
    is_sla_escalated: true,
    is_anonymous_to_staff: false,
    is_urgent: true,
    is_anonymous_public: false,
    is_auto_escalated: true,
    escalated_to_warden: false,
    photo_url: null,
    after_photo_url: null,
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
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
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
      { id: 1, from_status: null, to_status: "OPEN", changed_by_id: 2, actor_role: "STUDENT", note: "Reported via student portal", created_at: hoursAgoIso(14.5) },
      { id: 2, from_status: "OPEN", to_status: "IN_REVIEW", changed_by_id: 1, actor_role: "WARDEN", note: "Escalated for electrician dispatch", created_at: hoursAgoIso(2) }
    ]
  },
  {
    id: 102,
    campus_id: 1,
    campus_short_name: "Punjab (Rajpura)",
    hostel_id: 7,
    hostel_name: "Nightingale Hostel",
    block_id: 8,
    block_name: "Wing N1",
    floor: 1,
    room_or_location: "N-112 / West Washroom",
    category_id: 2,
    category_name: "Plumbing",
    sla_hours: 8,
    sla_due_at: hoursFromNowIso(2.5),
    sla_remaining_hours: 2.5,
    is_overdue: false,
    is_sla_escalated: false,
    is_anonymous_to_staff: true,
    is_urgent: false,
    is_anonymous_public: true,
    is_auto_escalated: false,
    escalated_to_warden: false,
    photo_url: null,
    after_photo_url: DEMO_AFTER_PHOTO_SVG,
    title: "Cold water pipe leaking under sink bay 2",
    description: "PVC elbow joint drips continuously onto the washroom walkway in Nightingale Hostel, causing a slippery floor.",
    status: "AWAITING_VERIFICATION",
    impact_count: 4,
    score: {
      impact_count: 4,
      severity_weight: 7.5,
      age_hours: 5.5,
      age_multiplier_per_hour: 0.25,
      age_component: 1.38,
      total_score: 31.38
    },
    reopen_count: 0,
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
    has_user_impact: false,
    is_own_report: true,
    reporter_name: "Kaustubh Sharma",
    created_at: hoursAgoIso(5.5),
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
      { id: 3, from_status: null, to_status: "OPEN", changed_by_id: 2, actor_role: "STUDENT", note: "Initial floor report", created_at: hoursAgoIso(5.5) },
      { id: 4, from_status: "OPEN", to_status: "ASSIGNED", changed_by_id: 1, actor_role: "WARDEN", note: "Assigned on morning shift", created_at: hoursAgoIso(4) },
      { id: 5, from_status: "ASSIGNED", to_status: "IN_PROGRESS", changed_by_id: 4, actor_role: "STAFF", note: "Spares collected", created_at: hoursAgoIso(2) },
      { id: 6, from_status: "IN_PROGRESS", to_status: "AWAITING_VERIFICATION", changed_by_id: 4, actor_role: "STAFF", note: "Pressure tested 20 min", created_at: hoursAgoIso(0.5) }
    ]
  },
  {
    id: 103,
    campus_id: 2,
    campus_short_name: "HP (Baddi)",
    hostel_id: 11,
    hostel_name: "Aryabhatta Hostel",
    block_id: 12,
    block_name: "Block H1",
    floor: 3,
    room_or_location: "H1-310 Reading Lounge",
    category_id: 3,
    category_name: "Network / Wi-Fi",
    sla_hours: 12,
    sla_due_at: hoursFromNowIso(1.2),
    sla_remaining_hours: 1.2,
    is_overdue: false,
    is_sla_escalated: false,
    is_anonymous_to_staff: false,
    title: "Access point AP-H1 blinking red, no Wi-Fi in Baddi Wing",
    description: "Students cannot connect laptops in Aryabhatta Hostel (Himachal Campus) 3rd floor reading lounge since midnight.",
    status: "ASSIGNED",
    impact_count: 5,
    score: {
      impact_count: 5,
      severity_weight: 6.0,
      age_hours: 10.8,
      age_multiplier_per_hour: 0.25,
      age_component: 2.7,
      total_score: 32.7
    },
    reopen_count: 1,
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
    has_user_impact: false,
    is_own_report: false,
    reporter_name: "Rohan Thakur",
    created_at: hoursAgoIso(10.8),
    updated_at: hoursAgoIso(1),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 7, from_status: null, to_status: "OPEN", changed_by_id: 3, note: null, created_at: hoursAgoIso(10.8) },
      { id: 8, from_status: "OPEN", to_status: "ASSIGNED", changed_by_id: 1, note: "Check PoE injector", created_at: hoursAgoIso(1) }
    ]
  },
  {
    id: 104,
    campus_id: 2,
    campus_short_name: "HP (Baddi)",
    hostel_id: 14,
    hostel_name: "Kalpana Chawla Hostel",
    block_id: 16,
    block_name: "Block K1",
    floor: 2,
    room_or_location: "K1-208 Hot Water Bay",
    category_id: 2,
    category_name: "Plumbing",
    sla_hours: 8,
    sla_due_at: hoursAgoIso(1.5),
    sla_remaining_hours: -1.5,
    is_overdue: true,
    is_sla_escalated: true,
    is_anonymous_to_staff: true,
    title: "Solar water heater pressure drop in morning hours",
    description: "Outlet pressure drops significantly on 2nd floor showers between 7 AM and 8:30 AM.",
    status: "OPEN",
    impact_count: 4,
    score: {
      impact_count: 4,
      severity_weight: 7.5,
      age_hours: 9.5,
      age_multiplier_per_hour: 0.25,
      age_component: 2.38,
      total_score: 32.38
    },
    reopen_count: 0,
    assigned_staff_id: null,
    assigned_staff_name: null,
    has_user_impact: false,
    is_own_report: false,
    reporter_name: "Priya Chauhan",
    created_at: hoursAgoIso(9.5),
    updated_at: hoursAgoIso(1),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 9, from_status: null, to_status: "OPEN", changed_by_id: 6, actor_role: "STUDENT", note: "Reported at Baddi campus", created_at: hoursAgoIso(9.5) }
    ]
  },
  {
    id: 105,
    campus_id: 1,
    campus_short_name: "Punjab (Rajpura)",
    hostel_id: 1,
    hostel_name: "Marco Polo Hostel(Boys)",
    block_id: 1,
    block_name: "Wing A",
    floor: 2,
    room_or_location: "A-204 & Study Bay",
    category_id: 3,
    category_name: "Network / Wi-Fi",
    sla_hours: 12,
    sla_due_at: hoursAgoIso(15),
    sla_remaining_hours: -15.0,
    is_overdue: true,
    is_sla_escalated: true,
    is_anonymous_to_staff: false,
    is_urgent: true,
    is_anonymous_public: false,
    is_auto_escalated: false,
    escalated_to_warden: true,
    photo_url: null,
    after_photo_url: null,
    title: "Wing A Floor 2 Wi-Fi drops packets every 10 minutes",
    description: "Chitkara-Student SSID disconnects repeatedly near A-204 and study cubicles during evening lectures.",
    status: "OPEN",
    impact_count: 4,
    score: {
      impact_count: 4,
      severity_weight: 6.0,
      age_hours: 27.0,
      age_multiplier_per_hour: 0.25,
      age_component: 6.75,
      total_score: 40.75
    },
    reopen_count: 0,
    assigned_staff_id: null,
    assigned_staff_name: null,
    has_user_impact: false,
    is_own_report: true,
    reporter_name: "Kaustubh Sharma",
    created_at: hoursAgoIso(27.0),
    updated_at: hoursAgoIso(27.0),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 10, from_status: null, to_status: "OPEN", changed_by_id: 2, actor_role: "STUDENT", note: "Urgent Wi-Fi outage logged", created_at: hoursAgoIso(27.0) }
    ]
  },
  {
    id: 106,
    campus_id: 1,
    campus_short_name: "Punjab (Rajpura)",
    hostel_id: 1,
    hostel_name: "Marco Polo Hostel(Boys)",
    block_id: 1,
    block_name: "Wing A",
    floor: 2,
    room_or_location: "A-210",
    category_id: 6,
    category_name: "Furniture",
    sla_hours: 48,
    sla_due_at: hoursFromNowIso(39),
    sla_remaining_hours: 39.0,
    is_overdue: false,
    is_sla_escalated: false,
    is_anonymous_to_staff: false,
    is_urgent: false,
    is_anonymous_public: true,
    is_auto_escalated: false,
    escalated_to_warden: false,
    photo_url: null,
    after_photo_url: null,
    title: "Study desk drawer rail jammed and sharp metal edge exposed",
    description: "Desk drawer inside A-210 needs replacement slider rails before evening study hours.",
    status: "ASSIGNED",
    impact_count: 2,
    score: {
      impact_count: 2,
      severity_weight: 4.0,
      age_hours: 9.0,
      age_multiplier_per_hour: 0.25,
      age_component: 2.25,
      total_score: 10.25
    },
    reopen_count: 0,
    assigned_staff_id: 4,
    assigned_staff_name: "Ramesh Kumar (Electrician)",
    has_user_impact: false,
    is_own_report: false,
    reporter_name: "Arjun Mehta",
    created_at: hoursAgoIso(9.0),
    updated_at: hoursAgoIso(3.0),
    resolved_at: null,
    merged_into_id: null,
    evidence_items: [],
    verifications: [],
    status_history: [
      { id: 11, from_status: null, to_status: "OPEN", changed_by_id: 8, actor_role: "STUDENT", note: "Reported from A-210", created_at: hoursAgoIso(9.0) },
      { id: 12, from_status: "OPEN", to_status: "ASSIGNED", changed_by_id: 1, actor_role: "WARDEN", note: "Queued for carpenter round", created_at: hoursAgoIso(3.0) }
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
    event_type: "SLA_ESCALATED",
    title: "SLA Overdue — #101 (Marco Polo Hostel)",
    message: "Floor 2 corridor MCB issue exceeded its 6h Electrical SLA target.",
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
          "Namaste! I am Iris, your Siskanri Chitkara Hostel assistant. Ask me how priority scores (I × S) + A work, check open issues in Punjab or HP campus, or ask how SLA timers escalate.",
        created_at: hoursAgoIso(1)
      }
    ]
  }
};

function recalc(issue: IssueDetailOut, viewer?: UserResponse): IssueDetailOut {
  const cat = DEMO_CATEGORIES.find((c) => c.id === issue.category_id);
  const s = cat ? cat.severity_weight : issue.score.severity_weight;
  const ageHours = Number(
    ((Date.now() - new Date(issue.created_at).getTime()) / 3600000).toFixed(2)
  );
  const hoursSinceUpdate =
    (Date.now() - new Date(issue.updated_at).getTime()) / 3600000;
  const autoEsc = Boolean(issue.is_auto_escalated) || issue.impact_count >= 5;
  const urgent = Boolean(issue.is_urgent) || autoEsc;
  const ageComp = Number((ageHours * demoAgeMultiplier).toFixed(2));
  const boost = (urgent ? 10 : 0) + (autoEsc ? 15 : 0);
  const total = Number((issue.impact_count * s + ageComp + boost).toFixed(2));
  const maskForStaff = Boolean(issue.is_anonymous_to_staff) && viewer?.role === "STAFF";
  const maskPublic =
    Boolean(issue.is_anonymous_public) && viewer?.role === "STUDENT" && !issue.is_own_report;
  const escalatedToWarden =
    urgent && issue.status !== "RESOLVED" && hoursSinceUpdate >= 24;
  return {
    ...issue,
    category_name: cat ? cat.name : issue.category_name,
    sla_hours: cat?.sla_hours ?? issue.sla_hours ?? 12,
    is_urgent: urgent,
    is_auto_escalated: autoEsc,
    escalated_to_warden: escalatedToWarden,
    reporter_name: maskForStaff
      ? "Anonymous Student (Warden-Only)"
      : maskPublic
      ? `${issue.room_or_location} • Verified Student`
      : issue.reporter_name,
    room_or_location: maskForStaff
      ? `Protected Room (Floor ${issue.floor})`
      : issue.room_or_location,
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
    return DEMO_STAFF.map((st) => ({
      ...st,
      active_ticket_count: DEMO_ISSUES.filter(
        (i) => i.assigned_staff_id === st.id && i.status !== "RESOLVED" && i.status !== "MERGED"
      ).length
    }));
  },
  nearby(): IssueSummaryOut[] {
    const viewer = activeDemoUser();
    return DEMO_ISSUES.filter((i) => !i.merged_into_id).map((i) => recalc(i, viewer));
  },
  my(): IssueSummaryOut[] {
    const viewer = activeDemoUser();
    return DEMO_ISSUES.filter((i) => i.is_own_report || i.has_user_impact).map((i) =>
      recalc(i, viewer)
    );
  },
  issueDetail(id: number): IssueDetailOut {
    const found = DEMO_ISSUES.find((i) => i.id === id);
    if (!found) throw new Error("Issue not found.");
    return recalc(found, activeDemoUser());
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
    const slaHrs = cat.sla_hours ?? 12;
    const created: IssueDetailOut = recalc({
      id: newId,
      campus_id: hostel.campus_id,
      campus_short_name: hostel.campus_id === 1 ? "Punjab (Rajpura)" : "HP (Baddi)",
      hostel_id: hostel.id,
      hostel_name: hostel.name,
      block_id: block.id,
      block_name: block.name,
      floor: payload.floor,
      room_or_location: payload.room_or_location,
      category_id: cat.id,
      category_name: cat.name,
      sla_hours: slaHrs,
      sla_due_at: hoursFromNowIso(slaHrs),
      sla_remaining_hours: slaHrs,
      is_overdue: false,
      is_sla_escalated: false,
      is_anonymous_to_staff: Boolean(payload.is_anonymous_to_staff),
      is_urgent: Boolean(payload.is_urgent),
      is_anonymous_public: Boolean(payload.is_anonymous_public),
      is_auto_escalated: false,
      escalated_to_warden: false,
      photo_url: null,
      after_photo_url: null,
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
        total_score: cat.severity_weight + (payload.is_urgent ? 10 : 0)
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
        {
          id: Date.now(),
          from_status: null,
          to_status: "OPEN",
          changed_by_id: user.id,
          actor_role: "STUDENT",
          note: payload.is_urgent ? "Urgent floor issue submitted" : "Submitted via Student Portal",
          created_at: now
        }
      ]
    });
    DEMO_ISSUES.unshift(created);
    return { issue: created, duplicate_suggestions: [] };
  },
  uploadIssuePhoto(id: number, file: File): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    item.photo_url = URL.createObjectURL(file);
    return recalc(item, activeDemoUser());
  },
  confirmImpact(id: number): ImpactConfirmResponse {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const already = item.has_user_impact;
    if (!already) {
      item.impact_count += 1;
      item.has_user_impact = true;
    }
    if (item.impact_count >= 5 && !item.is_auto_escalated) {
      item.is_auto_escalated = true;
      item.is_urgent = true;
      item.status_history.push({
        id: Date.now(),
        from_status: item.status,
        to_status: item.status,
        changed_by_id: activeDemoUser().id,
        actor_role: "SYSTEM",
        note: "Auto-escalated to URGENT FIRST after reaching 5+ student upvotes",
        created_at: new Date().toISOString()
      });
    }
    const upd = recalc(item, activeDemoUser());
    item.score = upd.score;
    return {
      issue_id: id,
      impact_count: item.impact_count,
      already_confirmed: already,
      upvoted: true,
      is_auto_escalated: Boolean(upd.is_auto_escalated),
      score: upd.score
    };
  },
  toggleUpvote(id: number): ImpactConfirmResponse {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const nextUpvoted = !item.has_user_impact;
    if (nextUpvoted) {
      item.impact_count += 1;
      item.has_user_impact = true;
      if (item.impact_count >= 5 && !item.is_auto_escalated) {
        item.is_auto_escalated = true;
        item.is_urgent = true;
        item.status_history.push({
          id: Date.now(),
          from_status: item.status,
          to_status: item.status,
          changed_by_id: activeDemoUser().id,
          actor_role: "SYSTEM",
          note: "Auto-escalated to URGENT FIRST after reaching 5+ student upvotes",
          created_at: new Date().toISOString()
        });
      }
    } else {
      item.impact_count = Math.max(1, item.impact_count - 1);
      item.has_user_impact = false;
    }
    const upd = recalc(item, activeDemoUser());
    item.score = upd.score;
    return {
      issue_id: id,
      impact_count: item.impact_count,
      already_confirmed: !nextUpvoted,
      upvoted: nextUpvoted,
      is_auto_escalated: Boolean(upd.is_auto_escalated),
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
      actor_role: "STUDENT",
      note: feedback || (isConfirmed ? "Confirmed fixed by student" : "Reopened — still broken"),
      created_at: now
    });
    item.status = next;
    item.updated_at = now;
    if (isConfirmed) item.resolved_at = now;
    else {
      item.reopen_count += 1;
      item.escalated_to_warden = true;
    }
    return recalc(item, activeDemoUser());
  },
  nudgeWarden(id: number): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const now = new Date().toISOString();
    item.status_history.push({
      id: Date.now(),
      from_status: item.status,
      to_status: item.status,
      changed_by_id: activeDemoUser().id,
      actor_role: "STUDENT",
      note: "Student nudged Warden for priority follow-up.",
      created_at: now
    });
    item.updated_at = now;
    DEMO_NOTIFICATIONS.unshift({
      id: Date.now(),
      issue_id: item.id,
      event_type: "SLA_ESCALATED",
      title: `Student Nudge — #${item.id}`,
      message: `${activeDemoUser().full_name} nudged the Warden for an update on '${item.title}'.`,
      is_read: false,
      created_at: now
    });
    return recalc(item, activeDemoUser());
  },
  addStudentNote(id: number, note: string): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const now = new Date().toISOString();
    item.status_history.push({
      id: Date.now(),
      from_status: item.status,
      to_status: item.status,
      changed_by_id: activeDemoUser().id,
      actor_role: "STUDENT",
      note: note.trim(),
      created_at: now
    });
    item.updated_at = now;
    return recalc(item, activeDemoUser());
  },
  cancelReport(id: number): IssueDetailOut {
    const item = DEMO_ISSUES.find((i) => i.id === id);
    if (!item) throw new Error("Issue not found.");
    const now = new Date().toISOString();
    item.status_history.push({
      id: Date.now(),
      from_status: item.status,
      to_status: "RESOLVED",
      changed_by_id: activeDemoUser().id,
      actor_role: "STUDENT",
      note: "Report withdrawn / cancelled by student.",
      created_at: now
    });
    item.status = "RESOLVED";
    item.resolved_at = now;
    item.updated_at = now;
    return recalc(item, activeDemoUser());
  },
  triageQueue(statusFilter?: string): PriorityQueueResponse {
    const items = DEMO_ISSUES.filter((i) => !i.merged_into_id && i.status !== "RESOLVED")
      .filter((i) => (!statusFilter || statusFilter === "ALL" ? true : i.status === statusFilter))
      .map((i) => recalc(i))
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
  exportCsv(): string {
    const lines = ["Campus,Hostel,Total Issues,Resolved Issues,Avg Resolution Hours,Reopen Rate (%)"];
    for (const h of DEMO_HOSTELS) {
      const subset = DEMO_ISSUES.filter((i) => i.hostel_id === h.id);
      const resCount = subset.filter((i) => i.status === "RESOLVED").length;
      const reopenPct = subset.length
        ? ((subset.filter((i) => i.reopen_count > 0).length / subset.length) * 100).toFixed(2)
        : "0.00";
      lines.push(`"${h.campus}","${h.name}",${subset.length},${resCount},4.80,${reopenPct}`);
    }
    return lines.join("\n");
  },
  assignedTickets(): IssueSummaryOut[] {
    const viewer = activeDemoUser();
    return DEMO_ISSUES.filter((i) => i.assigned_staff_id !== null).map((i) => recalc(i, viewer));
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
    return recalc(item, activeDemoUser());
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
    return recalc(item, activeDemoUser());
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
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();

    if (demoIrisBlockedUntil && nowMs >= demoIrisBlockedUntil) {
      demoIrisStrikes = 0;
      demoIrisBlockedUntil = null;
    }

    if (demoIrisBlockedUntil && nowMs < demoIrisBlockedUntil) {
      const remaining = Math.max(1, Math.ceil((demoIrisBlockedUntil - nowMs) / 1000));
      const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
      const secs = String(remaining % 60).padStart(2, "0");
      return {
        session_id: sid,
        reply: `Iris is temporarily paused for ${mins}:${secs} after 4 off-topic messages. Please try again after the cooldown.`,
        refused_off_topic: true,
        strikes: demoIrisStrikes,
        max_strikes: 4,
        blocked: true,
        blocked_until: new Date(demoIrisBlockedUntil).toISOString(),
        retry_after_seconds: remaining
      };
    }

    sess.messages.push({ id: nowMs, role: "user", content: message, created_at: now });
    const lower = message.toLowerCase();
    const hasDomain =
      /(siskanri|hostel|campus|chitkara|rajpura|baddi|issue|ticket|block|floor|room|water|leak|wifi|wi-fi|electric|mcb|plumb|warden|staff|verify|reopen|duplicate|score|impact|sla|report|repair|priority|urgent)/.test(
        lower
      );
    const hasOffTopic = /(movie|cricket|ipl|recipe|crypto|bitcoin|song|joke|python|javascript|capital of|poem|weather)/.test(
      lower
    );
    const offTopic = hasOffTopic || !hasDomain;

    if (offTopic) {
      demoIrisStrikes = Math.min(4, demoIrisStrikes + 1);
      let blocked = false;
      let blockedUntilIso: string | null = null;
      let retryAfter = 0;
      let reply =
        "I can only assist with Siskanri hostel maintenance, reporting, and Chitkara Rajpura/Baddi campus issues.";

      if (demoIrisStrikes === 1) {
        reply += " (Warning 1/4: please stay on hostel topics.)";
      } else if (demoIrisStrikes === 2) {
        reply += " (Strike 2/4: repeated off-topic questions will pause Iris.)";
      } else if (demoIrisStrikes === 3) {
        reply =
          "Final warning (Strike 3/4): 1 more off-topic message will pause Iris for 5 minutes.";
      } else {
        demoIrisBlockedUntil = nowMs + 300 * 1000;
        blocked = true;
        blockedUntilIso = new Date(demoIrisBlockedUntil).toISOString();
        retryAfter = 300;
        reply =
          "Strike 4/4 reached: Iris is paused for 5 minutes due to repeated off-topic messages.";
      }

      sess.messages.push({ id: nowMs + 1, role: "assistant", content: reply, created_at: now });
      return {
        session_id: sid,
        reply,
        refused_off_topic: true,
        strikes: demoIrisStrikes,
        max_strikes: 4,
        blocked,
        blocked_until: blockedUntilIso,
        retry_after_seconds: retryAfter
      };
    }

    const reply =
      lower.includes("score") || lower.includes("priority")
        ? "Siskanri calculates priority live using (I × S) + A: Impact count (students affected) × Category severity weight S + (Hours open × Age multiplier A). Confirming 'Affects Me Too (+1)' raises priority immediately."
        : lower.includes("verify")
        ? "Open My Reports once maintenance uploads repair evidence and marks a ticket Awaiting Verify, then click Confirm Fix or Reopen Issue."
        : "In Marco Polo Hostel(Boys) at Chitkara Punjab right now, Issue #101 (Floor 2 MCB tripping, score 54.63, SLA OVERDUE) leads the urgent queue, while Aryabhatta Hostel in HP leads with #103.";
    sess.messages.push({ id: nowMs + 1, role: "assistant", content: reply, created_at: now });
    return {
      session_id: sid,
      reply,
      refused_off_topic: false,
      strikes: demoIrisStrikes,
      max_strikes: 4,
      blocked: false,
      blocked_until: null,
      retry_after_seconds: 0
    };
  },
  campusPulse(): CampusPulseResponse {
    const resolvedExtra = DEMO_ISSUES.filter((i) => i.status === "RESOLVED").length;
    return {
      issues_fixed_this_month: 128 + resolvedExtra,
      avg_resolution_hours: 4.8,
      student_verified_rate: 94.2,
      active_campuses: 2
    };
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
      refused_off_topic: chat.refused_off_topic,
      strikes: chat.strikes,
      max_strikes: chat.max_strikes,
      blocked: chat.blocked,
      blocked_until: chat.blocked_until,
      retry_after_seconds: chat.retry_after_seconds
    };
  }
};
