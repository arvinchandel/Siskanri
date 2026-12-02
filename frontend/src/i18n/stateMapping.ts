export type SupportedLang =
  | "en"
  | "hi"
  | "pa"
  | "ta"
  | "te"
  | "bn"
  | "mr"
  | "gu"
  | "kn"
  | "ml";

export interface LanguageOption {
  code: SupportedLang;
  name: string;
  nativeName: string;
  sampleStates: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English", sampleStates: "All India" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", sampleStates: "Delhi, UP, HP, Haryana, Rajasthan" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", sampleStates: "Punjab, Chandigarh" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", sampleStates: "Tamil Nadu, Puducherry" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", sampleStates: "Telangana, Andhra Pradesh" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", sampleStates: "West Bengal, Tripura" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", sampleStates: "Maharashtra, Goa" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", sampleStates: "Gujarat" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", sampleStates: "Karnataka" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", sampleStates: "Kerala" }
];

export interface DetectedStateSuggestion {
  stateName: string;
  lang: SupportedLang;
}

const REGION_TO_LANG: Array<{ keywords: string[]; stateName: string; lang: SupportedLang }> = [
  { keywords: ["punjab", "chandigarh"], stateName: "Punjab", lang: "pa" },
  { keywords: ["tamil nadu", "puducherry", "pondicherry"], stateName: "Tamil Nadu", lang: "ta" },
  { keywords: ["telangana", "andhra pradesh"], stateName: "Telangana / Andhra Pradesh", lang: "te" },
  { keywords: ["west bengal", "tripura"], stateName: "West Bengal", lang: "bn" },
  { keywords: ["maharashtra", "goa"], stateName: "Maharashtra", lang: "mr" },
  { keywords: ["gujarat", "dadra", "daman"], stateName: "Gujarat", lang: "gu" },
  { keywords: ["karnataka"], stateName: "Karnataka", lang: "kn" },
  { keywords: ["kerala", "lakshadweep"], stateName: "Kerala", lang: "ml" },
  {
    keywords: [
      "himachal",
      "haryana",
      "delhi",
      "uttar pradesh",
      "uttarakhand",
      "rajasthan",
      "madhya pradesh",
      "bihar",
      "jharkhand",
      "chhattisgarh"
    ],
    stateName: "North / Central India",
    lang: "hi"
  }
];

export function inferIndianStateFromRegionName(region: string): DetectedStateSuggestion | null {
  const lower = region.trim().toLowerCase();
  if (!lower) return null;
  for (const entry of REGION_TO_LANG) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return {
        stateName: entry.lang === "hi" ? region.trim() : entry.stateName,
        lang: entry.lang
      };
    }
  }
  return null;
}

export function inferIndianStateFromCoords(lat: number, lon: number): DetectedStateSuggestion | null {
  if (lat >= 29.5 && lat <= 32.3 && lon >= 73.8 && lon <= 76.8) {
    return { stateName: "Punjab", lang: "pa" };
  }
  if (lat >= 30.3 && lat <= 33.3 && lon >= 75.6 && lon <= 79.1) {
    return { stateName: "Himachal Pradesh", lang: "hi" };
  }
  if (lat >= 8.0 && lat <= 13.5 && lon >= 76.2 && lon <= 80.35) {
    if (lon < 77.3 && lat < 12.6) return { stateName: "Kerala", lang: "ml" };
    return { stateName: "Tamil Nadu", lang: "ta" };
  }
  if (lat >= 11.6 && lat <= 18.4 && lon >= 74.0 && lon <= 78.6) {
    if (lat <= 15.8 && lon <= 78.2) return { stateName: "Karnataka", lang: "kn" };
    return { stateName: "Maharashtra", lang: "mr" };
  }
  if (lat >= 15.8 && lat <= 22.0 && lon >= 72.6 && lon <= 80.9) {
    if (lon >= 77.5) return { stateName: "Telangana / Andhra Pradesh", lang: "te" };
    return { stateName: "Maharashtra", lang: "mr" };
  }
  if (lat >= 20.1 && lat <= 24.7 && lon >= 68.1 && lon <= 74.5) {
    return { stateName: "Gujarat", lang: "gu" };
  }
  if (lat >= 21.5 && lat <= 27.3 && lon >= 85.8 && lon <= 89.9) {
    return { stateName: "West Bengal", lang: "bn" };
  }
  if (lat >= 23.0 && lat <= 30.5 && lon >= 73.0 && lon <= 87.5) {
    return { stateName: "Delhi / Hindi Belt", lang: "hi" };
  }
  return null;
}

export function inferIndianStateFromBrowserHints(): DetectedStateSuggestion | null {
  const langs = [...(navigator.languages || []), navigator.language].filter(Boolean);
  for (const tag of langs) {
    const code = tag.toLowerCase();
    if (code.startsWith("pa")) return { stateName: "Punjab", lang: "pa" };
    if (code.startsWith("ta")) return { stateName: "Tamil Nadu", lang: "ta" };
    if (code.startsWith("te")) return { stateName: "Telangana", lang: "te" };
    if (code.startsWith("bn")) return { stateName: "West Bengal", lang: "bn" };
    if (code.startsWith("mr")) return { stateName: "Maharashtra", lang: "mr" };
    if (code.startsWith("gu")) return { stateName: "Gujarat", lang: "gu" };
    if (code.startsWith("kn")) return { stateName: "Karnataka", lang: "kn" };
    if (code.startsWith("ml")) return { stateName: "Kerala", lang: "ml" };
    if (code.startsWith("hi")) return { stateName: "Delhi NCR / North India", lang: "hi" };
  }
  return null;
}

export function inferIndianTimezoneFallback(): DetectedStateSuggestion | null {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  if (tz.includes("Kolkata") || tz.includes("Calcutta")) {
    return { stateName: "India", lang: "hi" };
  }
  return null;
}
