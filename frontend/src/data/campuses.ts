export type CampusId = "chitkara-punjab" | "chitkara-hp";
export type GenderOption = "Male" | "Female";

export interface CampusConfig {
  id: CampusId;
  name: string;
  shortName: string;
  location: string;
  backendCampusName: string;
}

export interface ChitkaraHostelConfig {
  id: number;
  code: string;
  name: string;
  campusId: CampusId;
  gender: GenderOption;
  blocks: Array<{ id: number; name: string; total_floors: number }>;
}

export const CHITKARA_CAMPUSES: CampusConfig[] = [
  {
    id: "chitkara-punjab",
    name: "Chitkara University — Punjab Campus (Rajpura)",
    shortName: "Punjab (Rajpura)",
    location: "Rajpura, Punjab",
    backendCampusName: "Chitkara University, Punjab Campus (Rajpura)"
  },
  {
    id: "chitkara-hp",
    name: "Chitkara University — Himachal Pradesh Campus (Baddi)",
    shortName: "HP (Baddi)",
    location: "Baddi, Himachal Pradesh",
    backendCampusName: "Chitkara University, Himachal Pradesh Campus (Baddi)"
  }
];

export const CHITKARA_HOSTELS: ChitkaraHostelConfig[] = [
  // Chitkara University, Punjab Campus (Rajpura) — Male Hostels
  {
    id: 1,
    code: "CU-PB-MP",
    name: "Marco Polo Hostel(Boys)",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [
      { id: 1, name: "Wing A", total_floors: 5 },
      { id: 2, name: "Wing B", total_floors: 5 }
    ]
  },
  {
    id: 2,
    code: "CU-PB-MG",
    name: "Magellan Hostel",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [{ id: 3, name: "Block M1", total_floors: 5 }]
  },
  {
    id: 3,
    code: "CU-PB-AR",
    name: "Armstrong Hostel",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [{ id: 4, name: "Block AR1", total_floors: 4 }]
  },
  {
    id: 4,
    code: "CU-PB-FR",
    name: "Franklin Hostel",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [{ id: 5, name: "Block F1", total_floors: 4 }]
  },
  {
    id: 5,
    code: "CU-PB-AC",
    name: "Archimedes Hostel",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [{ id: 6, name: "Block AC1", total_floors: 4 }]
  },
  {
    id: 6,
    code: "CU-PB-AN",
    name: "Alfred Noble Hostel",
    campusId: "chitkara-punjab",
    gender: "Male",
    blocks: [{ id: 7, name: "Block AN1", total_floors: 5 }]
  },

  // Chitkara University, Punjab Campus (Rajpura) — Female Hostels
  {
    id: 7,
    code: "CU-PB-NG",
    name: "Nightingale Hostel",
    campusId: "chitkara-punjab",
    gender: "Female",
    blocks: [{ id: 8, name: "Wing N1", total_floors: 5 }]
  },
  {
    id: 8,
    code: "CU-PB-CB",
    name: "Columbus Hostel",
    campusId: "chitkara-punjab",
    gender: "Female",
    blocks: [{ id: 9, name: "Wing C1", total_floors: 4 }]
  },
  {
    id: 9,
    code: "CU-PB-IB",
    name: "IBN",
    campusId: "chitkara-punjab",
    gender: "Female",
    blocks: [{ id: 10, name: "Block IBN", total_floors: 5 }]
  },
  {
    id: 10,
    code: "CU-PB-PI",
    name: "Pie Hostel",
    campusId: "chitkara-punjab",
    gender: "Female",
    blocks: [{ id: 11, name: "Block Pie", total_floors: 4 }]
  },

  // Chitkara University, Himachal Pradesh Campus (Baddi) — Male Hostels
  {
    id: 11,
    code: "CU-HP-AB",
    name: "Aryabhatta Hostel",
    campusId: "chitkara-hp",
    gender: "Male",
    blocks: [
      { id: 12, name: "Block H1", total_floors: 4 },
      { id: 13, name: "Block H2", total_floors: 4 }
    ]
  },
  {
    id: 12,
    code: "CU-HP-BS",
    name: "Bose Hostel",
    campusId: "chitkara-hp",
    gender: "Male",
    blocks: [{ id: 14, name: "Block B1", total_floors: 4 }]
  },
  {
    id: 13,
    code: "CU-HP-SH",
    name: "Shivalik Hostel",
    campusId: "chitkara-hp",
    gender: "Male",
    blocks: [{ id: 15, name: "Block S1", total_floors: 4 }]
  },

  // Chitkara University, Himachal Pradesh Campus (Baddi) — Female Hostels
  {
    id: 14,
    code: "CU-HP-KC",
    name: "Kalpana Chawla Hostel",
    campusId: "chitkara-hp",
    gender: "Female",
    blocks: [{ id: 16, name: "Block K1", total_floors: 4 }]
  },
  {
    id: 15,
    code: "CU-HP-GR",
    name: "Gargi Hostel",
    campusId: "chitkara-hp",
    gender: "Female",
    blocks: [{ id: 17, name: "Block G1", total_floors: 4 }]
  },
  {
    id: 16,
    code: "CU-HP-SB",
    name: "Savitri Bai Phule Hostel",
    campusId: "chitkara-hp",
    gender: "Female",
    blocks: [{ id: 18, name: "Block SB1", total_floors: 4 }]
  }
];

export function getCampusConfig(campusId?: CampusId | string | null): CampusConfig {
  return CHITKARA_CAMPUSES.find((c) => c.id === campusId) || CHITKARA_CAMPUSES[0];
}

export function getHostelsForCampusAndGender(
  campusId: CampusId,
  gender?: GenderOption
): ChitkaraHostelConfig[] {
  return CHITKARA_HOSTELS.filter(
    (h) => h.campusId === campusId && (!gender || h.gender === gender)
  );
}

export function resolveCampusIdFromBackendString(campusStr?: string | null): CampusId {
  const lower = (campusStr || "").toLowerCase();
  if (lower.includes("himachal") || lower.includes("baddi") || lower.includes("hp")) {
    return "chitkara-hp";
  }
  return "chitkara-punjab";
}

export const ACTIVE_CAMPUS_STORAGE_KEY = "siskanri_active_campus_id";
export const USER_PREFS_STORAGE_KEY = "siskanri_user_prefs_v1";

export interface LocalUserPrefs {
  campusId: CampusId;
  gender: GenderOption;
  hostelId: number;
  floor: number;
  roomNumber: string;
  fullName?: string;
}

export function loadUserPrefs(): LocalUserPrefs {
  try {
    const raw = localStorage.getItem(USER_PREFS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalUserPrefs;
    }
  } catch {
    // Ignore parse error
  }
  return {
    campusId: "chitkara-punjab",
    gender: "Male",
    hostelId: 1,
    floor: 2,
    roomNumber: "A-204"
  };
}

export function saveUserPrefs(prefs: LocalUserPrefs): void {
  localStorage.setItem(USER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  localStorage.setItem(ACTIVE_CAMPUS_STORAGE_KEY, prefs.campusId);
}
