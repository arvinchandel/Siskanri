const API_BASE = import.meta.env.VITE_API_BASE || "";

// --- In-memory Interactive Demo Store (used only when user enables UI Preview Mode) ---
const demoStore = {
  enabled: false,
  currentUserId: 4,
  hostels: [
    {
      id: 1,
      code: "H1",
      name: "Himalaya Boys Hostel",
      campus: "UPES Bidholi",
      blocks: [
        { id: 1, hostel_id: 1, name: "Block A", total_floors: 4 },
        { id: 2, hostel_id: 1, name: "Block B", total_floors: 4 }
      ]
    },
    {
      id: 2,
      code: "H2",
      name: "Nanda Devi Girls Hostel",
      campus: "UPES Bidholi",
      blocks: [{ id: 3, hostel_id: 2, name: "Block C", total_floors: 5 }]
    }
  ],
  categories: [
    { id: 1, name: "Water Leak", severity_weight: 5.0, is_active: true },
    { id: 2, name: "Electrical", severity_weight: 4.5, is_active: true },
    { id: 3, name: "WiFi Outage", severity_weight: 3.5, is_active: true },
    { id: 4, name: "Plumbing", severity_weight: 3.0, is_active: true },
    { id: 5, name: "General", severity_weight: 1.5, is_active: true }
  ],
  users: [
    { id: 1, email: "warden@siskanri.edu", full_name: "Dr. Rajesh Verma (Warden)", role: "WARDEN", hostel_id: 1 },
    { id: 2, email: "ramesh.staff@siskanri.edu", full_name: "Ramesh Kumar (Plumbing)", role: "STAFF", hostel_id: 1 },
    { id: 3, email: "suresh.staff@siskanri.edu", full_name: "Suresh Negi (IT & Electrical)", role: "STAFF", hostel_id: 1 },
    { id: 4, email: "kaustubh@siskanri.edu", full_name: "Kaustubh Rai", role: "STUDENT", hostel_id: 1, block_id: 2, room_number: "B-204" },
    { id: 5, email: "anshita@siskanri.edu", full_name: "Anshita Gupta", role: "STUDENT", hostel_id: 1, block_id: 2, room_number: "B-208" }
  ],
  issues: [
    {
      id: 101,
      hostel_id: 1,
      hostel_name: "Himalaya Boys Hostel",
      block_id: 2,
      block_name: "Block B",
      floor: 2,
      room_or_location: "Corridor Washroom Wing 2",
      category_id: 1,
      category_name: "Water Leak",
      title: "Major water leak from main corridor pipe",
      description: "Water pipe burst near Block B 2nd floor washroom flooding the corridor.",
      status: "IN_PROGRESS",
      reporter_id: 4,
      reporter_name: "Kaustubh Rai",
      assigned_staff_id: 2,
      assigned_staff_name: "Ramesh Kumar (Plumbing)",
      impact_users: [4, 5],
      age_hours: 14,
      reopen_count: 0,
      evidence_items: [],
      verifications: [],
      status_history: [
        { id: 1, from_status: null, to_status: "OPEN", changed_by_id: 4, note: "Reported via Siskanri", created_at: new Date(Date.now() - 14 * 3600e3).toISOString() },
        { id: 2, from_status: "OPEN", to_status: "IN_REVIEW", changed_by_id: 1, note: "High-impact leak prioritized", created_at: new Date(Date.now() - 10 * 3600e3).toISOString() },
        { id: 3, from_status: "IN_REVIEW", to_status: "ASSIGNED", changed_by_id: 1, note: "Dispatched Ramesh Kumar", created_at: new Date(Date.now() - 6 * 3600e3).toISOString() },
        { id: 4, from_status: "ASSIGNED", to_status: "IN_PROGRESS", changed_by_id: 2, note: "Valve shut off, replacing elbow joint", created_at: new Date(Date.now() - 3 * 3600e3).toISOString() }
      ],
      created_at: new Date(Date.now() - 14 * 3600e3).toISOString(),
      updated_at: new Date(Date.now() - 3 * 3600e3).toISOString()
    },
    {
      id: 102,
      hostel_id: 1,
      hostel_name: "Himalaya Boys Hostel",
      block_id: 1,
      block_name: "Block A",
      floor: 3,
      room_or_location: "Block A 3rd Floor Router Point",
      category_id: 3,
      category_name: "WiFi Outage",
      title: "WiFi outage on Block A 3rd floor",
      description: "Router blinking red since morning, no internet access in rooms A-301 to A-315.",
      status: "AWAITING_VERIFICATION",
      reporter_id: 4,
      reporter_name: "Kaustubh Rai",
      assigned_staff_id: 3,
      assigned_staff_name: "Suresh Negi (IT & Electrical)",
      impact_users: [4],
      age_hours: 8,
      reopen_count: 0,
      evidence_items: [
        {
          id: 1,
          issue_id: 102,
          uploaded_by_id: 3,
          notes: "Replaced faulty PoE injector and verified 5GHz AP signal strength across wing.",
          file_name: null,
          created_at: new Date(Date.now() - 3600e3).toISOString()
        }
      ],
      verifications: [],
      status_history: [
        { id: 5, from_status: null, to_status: "OPEN", changed_by_id: 4, note: "Reported WiFi outage", created_at: new Date(Date.now() - 8 * 3600e3).toISOString() },
        { id: 6, from_status: "IN_PROGRESS", to_status: "AWAITING_VERIFICATION", changed_by_id: 3, note: "Hardware replaced; awaiting student verification", created_at: new Date(Date.now() - 3600e3).toISOString() }
      ],
      created_at: new Date(Date.now() - 8 * 3600e3).toISOString(),
      updated_at: new Date(Date.now() - 3600e3).toISOString()
    },
    {
      id: 103,
      hostel_id: 1,
      hostel_name: "Himalaya Boys Hostel",
      block_id: 2,
      block_name: "Block B",
      floor: 2,
      room_or_location: "Near Room B-208",
      category_id: 1,
      category_name: "Water Leak",
      title: "Water leaking near washroom pipe Block B floor 2",
      description: "Leaking pipe flooding Block B second floor washroom hallway.",
      status: "OPEN",
      reporter_id: 5,
      reporter_name: "Anshita Gupta",
      assigned_staff_id: null,
      assigned_staff_name: null,
      impact_users: [5],
      age_hours: 1,
      reopen_count: 0,
      evidence_items: [],
      verifications: [],
      status_history: [
        { id: 7, from_status: null, to_status: "OPEN", changed_by_id: 5, note: "Reported via Siskanri", created_at: new Date(Date.now() - 3600e3).toISOString() }
      ],
      created_at: new Date(Date.now() - 3600e3).toISOString(),
      updated_at: new Date(Date.now() - 3600e3).toISOString()
    }
  ],
  duplicates: [
    {
      id: 1,
      source_issue_id: 103,
      source_title: "Water leaking near washroom pipe Block B floor 2",
      source_description: "Leaking pipe flooding Block B second floor washroom hallway.",
      suggested_issue_id: 101,
      suggested_title: "Major water leak from main corridor pipe",
      suggested_description: "Water pipe burst near Block B 2nd floor washroom flooding the corridor.",
      similarity_score: 0.78,
      status: "PENDING"
    }
  ],
  notifications: [
    {
      id: 1,
      issue_id: 102,
      title: "Please verify fix for Issue #102",
      message: "Suresh Negi marked 'WiFi outage on Block A 3rd floor' fixed. Confirm or reopen.",
      is_read: false
    }
  ]
};

function demoUser() {
  return demoStore.users.find((u) => u.id === demoStore.currentUserId) || demoStore.users[3];
}

function decorateDemoIssue(iss) {
  const viewer = demoUser();
  const cat = demoStore.categories.find((c) => c.id === iss.category_id) || demoStore.categories[0];
  const impactCount = iss.impact_users.length;
  const ageComp = Number((iss.age_hours * 0.25).toFixed(2));
  const totalScore = Number((impactCount * cat.severity_weight + ageComp).toFixed(2));
  const isOwn = iss.reporter_id === viewer.id;
  return {
    ...iss,
    impact_count: impactCount,
    has_user_impact: iss.impact_users.includes(viewer.id),
    is_own_report: isOwn,
    reporter_name: viewer.role === "WARDEN" || viewer.role === "STAFF" || isOwn ? iss.reporter_name : null,
    score: {
      impact_count: impactCount,
      severity_weight: cat.severity_weight,
      age_hours: iss.age_hours,
      age_multiplier_per_hour: 0.25,
      age_component: ageComp,
      total_score: totalScore
    }
  };
}

function demoTokenSim(a, b) {
  const tok = (s) => new Set(s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((x) => x.length > 2));
  const sa = tok(a);
  const sb = tok(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  sa.forEach((t) => { if (sb.has(t)) inter++; });
  return Number((inter / new Set([...sa, ...sb]).size).toFixed(2));
}

async function request(path, options = {}) {
  const token = localStorage.getItem("siskanri_token");
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && data.detail) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export const api = {
  isDemoMode: () => demoStore.enabled || localStorage.getItem("siskanri_demo") === "1",
  enableDemoMode: (roleEmail = "kaustubh@siskanri.edu") => {
    demoStore.enabled = true;
    localStorage.setItem("siskanri_demo", "1");
    const found = demoStore.users.find((u) => u.email === roleEmail) || demoStore.users[3];
    demoStore.currentUserId = found.id;
    localStorage.setItem("siskanri_demo_email", found.email);
    return { access_token: "demo-preview-token", user: found };
  },
  disableDemoMode: () => {
    demoStore.enabled = false;
    localStorage.removeItem("siskanri_demo");
    localStorage.removeItem("siskanri_demo_email");
  },
  syncDemoUserFromStorage: () => {
    if (localStorage.getItem("siskanri_demo") === "1") {
      demoStore.enabled = true;
      const em = localStorage.getItem("siskanri_demo_email");
      const found = demoStore.users.find((u) => u.email === em);
      if (found) demoStore.currentUserId = found.id;
    }
  },

  health: () => (api.isDemoMode() ? Promise.resolve({ status: "ok", mode: "demo" }) : request("/health")),
  login: (email, password) =>
    api.isDemoMode()
      ? Promise.resolve(api.enableDemoMode(email))
      : request("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request("/api/v1/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => (api.isDemoMode() ? Promise.resolve(demoUser()) : request("/api/v1/auth/me")),
  hostels: () => (api.isDemoMode() ? Promise.resolve(demoStore.hostels) : request("/api/v1/meta/hostels")),
  categories: () => (api.isDemoMode() ? Promise.resolve(demoStore.categories) : request("/api/v1/meta/categories")),
  staffList: () =>
    api.isDemoMode()
      ? Promise.resolve(demoStore.users.filter((u) => u.role === "STAFF"))
      : request("/api/v1/meta/staff"),

  checkDuplicates: (payload) => {
    if (!api.isDemoMode()) {
      return request("/api/v1/issues/check-duplicates", { method: "POST", body: JSON.stringify(payload) });
    }
    const q = `${payload.title} ${payload.description}`;
    const suggestions = demoStore.issues
      .filter((i) => i.status !== "RESOLVED" && !i.merged_into_id && i.block_id === payload.block_id && i.floor === payload.floor && i.category_id === payload.category_id)
      .map((i) => ({
        issue_id: i.id,
        title: i.title,
        description: i.description,
        status: i.status,
        room_or_location: i.room_or_location,
        impact_count: i.impact_users.length,
        similarity_score: Math.max(0.42, demoTokenSim(q, `${i.title} ${i.description}`))
      }))
      .filter((s) => s.similarity_score >= 0.35);
    return Promise.resolve({ threshold_used: 0.35, suggestions });
  },

  createIssue: (payload) => {
    if (!api.isDemoMode()) {
      return request("/api/v1/issues", { method: "POST", body: JSON.stringify(payload) });
    }
    const user = demoUser();
    const hostel = demoStore.hostels.find((h) => h.id === payload.hostel_id) || demoStore.hostels[0];
    const block = hostel.blocks.find((b) => b.id === payload.block_id) || hostel.blocks[0];
    const cat = demoStore.categories.find((c) => c.id === payload.category_id) || demoStore.categories[0];
    const newId = Math.max(...demoStore.issues.map((i) => i.id)) + 1;
    const iss = {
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
      reporter_id: user.id,
      reporter_name: user.full_name,
      assigned_staff_id: null,
      assigned_staff_name: null,
      impact_users: [user.id],
      age_hours: 0,
      reopen_count: 0,
      evidence_items: [],
      verifications: [],
      status_history: [{ id: Date.now(), from_status: null, to_status: "OPEN", changed_by_id: user.id, note: "Reported via Siskanri", created_at: new Date().toISOString() }],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    demoStore.issues.unshift(iss);
    return Promise.resolve({ issue: decorateDemoIssue(iss), duplicate_suggestions: [] });
  },

  nearbyIssues: (includeResolved = false) => {
    if (!api.isDemoMode()) {
      return request(`/api/v1/issues/nearby?include_resolved=${includeResolved}`);
    }
    return Promise.resolve(
      demoStore.issues
        .filter((i) => !i.merged_into_id && (includeResolved || i.status !== "RESOLVED"))
        .map(decorateDemoIssue)
        .sort((a, b) => b.score.total_score - a.score.total_score)
    );
  },

  myIssues: () => {
    if (!api.isDemoMode()) return request("/api/v1/issues/my");
    const uid = demoUser().id;
    return Promise.resolve(
      demoStore.issues
        .filter((i) => i.reporter_id === uid || i.impact_users.includes(uid))
        .map(decorateDemoIssue)
    );
  },

  issueDetail: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/issues/${id}`);
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    return iss ? Promise.resolve(decorateDemoIssue(iss)) : Promise.reject(new Error("Issue not found"));
  },

  confirmImpact: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/issues/${id}/impact`, { method: "POST" });
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    const uid = demoUser().id;
    const already = iss.impact_users.includes(uid);
    if (!already) iss.impact_users.push(uid);
    const dec = decorateDemoIssue(iss);
    return Promise.resolve({ issue_id: iss.id, impact_count: dec.impact_count, already_confirmed: already, score: dec.score });
  },

  verifyIssue: (id, isConfirmed, feedback) => {
    if (!api.isDemoMode()) {
      return request(`/api/v1/issues/${id}/verify`, { method: "POST", body: JSON.stringify({ is_confirmed: isConfirmed, feedback }) });
    }
    if (!isConfirmed && (!feedback || feedback.trim().length < 5)) {
      return Promise.reject(new Error("Feedback (at least 5 characters) is required when flagging incomplete."));
    }
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    const next = isConfirmed ? "RESOLVED" : "REOPENED";
    iss.verifications.push({ id: Date.now(), issue_id: iss.id, user_id: demoUser().id, is_confirmed: isConfirmed, feedback, created_at: new Date().toISOString() });
    iss.status_history.push({ id: Date.now() + 1, from_status: iss.status, to_status: next, changed_by_id: demoUser().id, note: feedback || (isConfirmed ? "Student confirmed fix" : "Reopened"), created_at: new Date().toISOString() });
    iss.status = next;
    if (!isConfirmed) iss.reopen_count += 1;
    return Promise.resolve(decorateDemoIssue(iss));
  },

  triageQueue: () => {
    if (!api.isDemoMode()) return request("/api/v1/triage/queue");
    const items = demoStore.issues
      .filter((i) => !i.merged_into_id && i.status !== "RESOLVED")
      .map(decorateDemoIssue)
      .sort((a, b) => b.score.total_score - a.score.total_score);
    return Promise.resolve({ total: items.length, items });
  },

  duplicateSuggestions: () =>
    api.isDemoMode()
      ? Promise.resolve(demoStore.duplicates.filter((d) => d.status === "PENDING"))
      : request("/api/v1/triage/duplicates"),

  mergeDuplicate: (suggestionId, targetIssueId) => {
    if (!api.isDemoMode()) {
      return request(`/api/v1/triage/duplicates/${suggestionId}/merge`, { method: "POST", body: JSON.stringify({ target_issue_id: targetIssueId }) });
    }
    const sug = demoStore.duplicates.find((d) => d.id === suggestionId);
    const parent = demoStore.issues.find((i) => i.id === targetIssueId);
    const dup = demoStore.issues.find((i) => i.id === sug.source_issue_id);
    dup.impact_users.forEach((uid) => { if (!parent.impact_users.includes(uid)) parent.impact_users.push(uid); });
    dup.merged_into_id = parent.id;
    dup.status = "RESOLVED";
    sug.status = "ACCEPTED";
    return Promise.resolve(decorateDemoIssue(parent));
  },

  dismissDuplicate: (suggestionId) => {
    if (!api.isDemoMode()) return request(`/api/v1/triage/duplicates/${suggestionId}/dismiss`, { method: "POST", body: JSON.stringify({}) });
    const sug = demoStore.duplicates.find((d) => d.id === suggestionId);
    sug.status = "DISMISSED";
    return Promise.resolve(sug);
  },

  reviewIssue: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/triage/issues/${id}/review`, { method: "POST", body: JSON.stringify({}) });
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    iss.status_history.push({ id: Date.now(), from_status: iss.status, to_status: "IN_REVIEW", changed_by_id: 1, note: "Moved to triage review", created_at: new Date().toISOString() });
    iss.status = "IN_REVIEW";
    return Promise.resolve(decorateDemoIssue(iss));
  },

  assignStaff: (id, staffId) => {
    if (!api.isDemoMode()) return request(`/api/v1/triage/issues/${id}/assign`, { method: "POST", body: JSON.stringify({ staff_id: Number(staffId) }) });
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    const stf = demoStore.users.find((u) => u.id === Number(staffId));
    iss.assigned_staff_id = stf.id;
    iss.assigned_staff_name = stf.full_name;
    iss.status_history.push({ id: Date.now(), from_status: iss.status, to_status: "ASSIGNED", changed_by_id: 1, note: `Assigned to ${stf.full_name}`, created_at: new Date().toISOString() });
    iss.status = "ASSIGNED";
    return Promise.resolve(decorateDemoIssue(iss));
  },

  updateCategoryWeight: (id, severityWeight) => {
    if (!api.isDemoMode()) return request(`/api/v1/triage/categories/${id}`, { method: "PATCH", body: JSON.stringify({ severity_weight: Number(severityWeight) }) });
    const cat = demoStore.categories.find((c) => c.id === Number(id));
    cat.severity_weight = Number(severityWeight);
    return Promise.resolve(cat);
  },

  scoringConfig: () =>
    api.isDemoMode()
      ? Promise.resolve({ age_multiplier_per_hour: 0.25, duplicate_similarity_threshold: 0.35 })
      : request("/api/v1/triage/scoring-config"),

  updateScoringConfig: (payload) =>
    api.isDemoMode()
      ? Promise.resolve(payload)
      : request("/api/v1/triage/scoring-config", { method: "PATCH", body: JSON.stringify(payload) }),

  assignedTickets: () => {
    if (!api.isDemoMode()) return request("/api/v1/maintenance/assigned");
    const uid = demoUser().id;
    return Promise.resolve(demoStore.issues.filter((i) => i.assigned_staff_id === uid).map(decorateDemoIssue));
  },

  startRepair: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/maintenance/issues/${id}/start`, { method: "POST", body: JSON.stringify({}) });
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    iss.status_history.push({ id: Date.now(), from_status: iss.status, to_status: "IN_PROGRESS", changed_by_id: demoUser().id, note: "Started on-site repair", created_at: new Date().toISOString() });
    iss.status = "IN_PROGRESS";
    return Promise.resolve(decorateDemoIssue(iss));
  },

  uploadEvidence: (id, notes, file) => {
    if (!api.isDemoMode()) {
      const form = new FormData();
      form.append("notes", notes);
      if (file) form.append("file", file);
      return request(`/api/v1/maintenance/issues/${id}/evidence`, { method: "POST", body: form });
    }
    if (!notes || notes.trim().length < 3) return Promise.reject(new Error("Repair notes required."));
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    const ev = { id: Date.now(), issue_id: iss.id, uploaded_by_id: demoUser().id, notes: notes.trim(), file_name: file?.name || null, created_at: new Date().toISOString() };
    iss.evidence_items.push(ev);
    return Promise.resolve(ev);
  },

  completeRepair: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/maintenance/issues/${id}/complete`, { method: "POST", body: JSON.stringify({}) });
    const iss = demoStore.issues.find((i) => i.id === Number(id));
    if (!iss.evidence_items.length) return Promise.reject(new Error("Repair evidence must be attached before requesting student verification."));
    iss.status_history.push({ id: Date.now(), from_status: iss.status, to_status: "AWAITING_VERIFICATION", changed_by_id: demoUser().id, note: "Awaiting student verification", created_at: new Date().toISOString() });
    iss.status = "AWAITING_VERIFICATION";
    return Promise.resolve(decorateDemoIssue(iss));
  },

  analytics: () => {
    if (!api.isDemoMode()) return request("/api/v1/analytics/overview");
    const active = demoStore.issues.filter((i) => !i.merged_into_id);
    return Promise.resolve({
      total_issues: active.length,
      open_queue_count: active.filter((i) => i.status !== "RESOLVED").length,
      awaiting_verification_count: active.filter((i) => i.status === "AWAITING_VERIFICATION").length,
      resolved_count: active.filter((i) => i.status === "RESOLVED").length,
      reopened_count: active.filter((i) => i.reopen_count > 0).length,
      mean_time_to_resolution_hours: 6.4,
      duplicate_acceptance_rate: demoStore.duplicates.filter((d) => d.status === "ACCEPTED").length / Math.max(1, demoStore.duplicates.length),
      verification_pass_rate: 1.0
    });
  },

  notifications: () => (api.isDemoMode() ? Promise.resolve(demoStore.notifications) : request("/api/v1/notifications")),
  markRead: (id) => {
    if (!api.isDemoMode()) return request(`/api/v1/notifications/${id}/read`, { method: "PATCH" });
    const n = demoStore.notifications.find((x) => x.id === id);
    if (n) n.is_read = true;
    return Promise.resolve(n);
  }
};
