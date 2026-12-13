import { Globe2, MapPin, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LANG_PROMPT_DISMISSED_KEY,
  LANG_STORAGE_KEY,
  setAppLanguage
} from "../../i18n";
import {
  SUPPORTED_LANGUAGES,
  inferIndianStateFromBrowserHints,
  inferIndianStateFromCoords,
  inferIndianStateFromRegionName,
  inferIndianTimezoneFallback,
  type DetectedStateSuggestion,
  type SupportedLang
} from "../../i18n/stateMapping";

const RE_DETECT_EVENT = "siskanri:redetect-region";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <label className="inline-flex items-center gap-1.5 bg-white border-[1.5px] border-[#141416] rounded-lg px-2.5 py-1 shadow-[2px_2px_0px_#141416] text-xs font-sans font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:bg-[#FAFAF7] transition-colors">
      <Globe2 className="w-3.5 h-3.5 shrink-0 text-[#141416]" />
      <select
        aria-label="Language"
        value={(i18n.language as SupportedLang) || "en"}
        onChange={(e) => {
          const val = e.target.value;
          if (val === "__DETECT__") {
            window.dispatchEvent(new CustomEvent(RE_DETECT_EVENT));
            return;
          }
          setAppLanguage(val as SupportedLang);
        }}
        className="bg-transparent outline-none cursor-pointer text-xs font-semibold font-sans text-[#141416]"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
        <option value="__DETECT__">📍 {t("consent.detectBtn", "Detect my region")}</option>
      </select>
    </label>
  );
}

/**
 * Full-width Neo-Brutalist consent bar shown ONLY when a regional language is detected
 * and hasn't been answered yet. Never auto-switches without explicit user consent.
 */
export function StateLangConsentBanner() {
  const { t, i18n } = useTranslation();
  const [suggestion, setSuggestion] = useState<DetectedStateSuggestion | null>(null);

  async function detectRegion(forcePrompt = false): Promise<DetectedStateSuggestion | null> {
    const browserHint = inferIndianStateFromBrowserHints();
    if (browserHint && (forcePrompt || browserHint.lang !== i18n.language)) {
      return browserHint;
    }

    if ("permissions" in navigator && "geolocation" in navigator) {
      try {
        const perm = await navigator.permissions.query({ name: "geolocation" });
        if (perm.state === "granted" || forcePrompt) {
          const coordDet = await new Promise<DetectedStateSuggestion | null>((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (pos) =>
                resolve(inferIndianStateFromCoords(pos.coords.latitude, pos.coords.longitude)),
              () => resolve(null),
              { timeout: 3000 }
            );
          });
          if (coordDet && (forcePrompt || coordDet.lang !== i18n.language)) {
            return coordDet;
          }
        }
      } catch {
        // Proceed to IP fallback
      }
    }

    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 2500);
      const resp = await fetch("https://ipwho.is/", { signal: ctrl.signal });
      window.clearTimeout(timer);
      if (resp.ok) {
        const data = (await resp.json()) as {
          success?: boolean;
          country_code?: string;
          region?: string;
        };
        if (data.success !== false && data.country_code === "IN" && data.region) {
          const det = inferIndianStateFromRegionName(data.region);
          if (det && (forcePrompt || det.lang !== i18n.language)) {
            return det;
          }
        }
      }
    } catch {
      // Offline / blocked fallback below
    }

    const tzHint = inferIndianTimezoneFallback();
    if (tzHint && (forcePrompt || tzHint.lang !== i18n.language)) {
      return tzHint;
    }
    return null;
  }

  useEffect(() => {
    const alreadyChosen = localStorage.getItem(LANG_STORAGE_KEY);
    const dismissed = localStorage.getItem(LANG_PROMPT_DISMISSED_KEY);
    let cancelled = false;

    if (!alreadyChosen && !dismissed) {
      detectRegion(false).then((res) => {
        if (!cancelled && res) setSuggestion(res);
      });
    }

    const onManualRedetect = () => {
      detectRegion(true).then((res) => {
        if (!cancelled && res) setSuggestion(res);
      });
    };

    window.addEventListener(RE_DETECT_EVENT, onManualRedetect);
    return () => {
      cancelled = true;
      window.removeEventListener(RE_DETECT_EVENT, onManualRedetect);
    };
  }, [i18n.language]);

  if (!suggestion) return null;

  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === suggestion.lang);
  if (!langMeta) return null;

  return (
    <div className="bg-pastel-yellow border-b-2 border-ink">
      <div
        role="region"
        aria-label="Regional language consent banner"
        className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white border-2 border-ink flex items-center justify-center shadow-pixel-sm shrink-0">
            <MapPin className="w-5 h-5 text-skyhalftone" />
          </div>
          <p className="text-[15px] sm:text-base font-semibold text-ink">
            {t("consent.prompt", {
              state: suggestion.stateName,
              native: langMeta.nativeName,
              langName: langMeta.name
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAppLanguage(suggestion.lang);
              localStorage.setItem(LANG_PROMPT_DISMISSED_KEY, "accepted");
              setSuggestion(null);
            }}
            className="pixel-btn bg-ink text-cream-50 px-4 py-2 text-sm"
          >
            {t("consent.yesSwitch")} ({langMeta.nativeName})
          </button>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(LANG_PROMPT_DISMISSED_KEY, "kept-en");
              localStorage.setItem(LANG_STORAGE_KEY, "en");
              setSuggestion(null);
            }}
            className="pixel-btn bg-white text-ink px-4 py-2 text-sm"
          >
            {t("consent.keepEnglish")}
          </button>
          <button
            type="button"
            aria-label="Dismiss language suggestion"
            onClick={() => {
              localStorage.setItem(LANG_PROMPT_DISMISSED_KEY, "dismissed");
              setSuggestion(null);
            }}
            className="p-2 border-2 border-ink bg-white rounded-lg shadow-pixel-sm hover:bg-cream-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
