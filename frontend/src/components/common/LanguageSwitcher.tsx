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
  type DetectedStateSuggestion,
  type SupportedLang
} from "../../i18n/stateMapping";

export function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <label className="inline-flex items-center gap-1.5 bg-white border-2 border-ink rounded-full px-2.5 py-1 shadow-pixel-sm text-xs font-display font-bold cursor-pointer">
      <Globe2 className="w-3.5 h-3.5 shrink-0" />
      <select
        aria-label="Language"
        value={(i18n.language as SupportedLang) || "en"}
        onChange={(e) => setAppLanguage(e.target.value as SupportedLang)}
        className="bg-transparent outline-none cursor-pointer text-xs font-bold"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}

export function StateLangConsentBanner() {
  const { t, i18n } = useTranslation();
  const [suggestion, setSuggestion] = useState<DetectedStateSuggestion | null>(null);

  useEffect(() => {
    const alreadyChosen = localStorage.getItem(LANG_STORAGE_KEY);
    const dismissed = localStorage.getItem(LANG_PROMPT_DISMISSED_KEY);
    if (alreadyChosen || dismissed) return;

    // 1. Non-intrusive browser locale check (zero permission popup required)
    const hint = inferIndianStateFromBrowserHints();
    if (hint && hint.lang !== i18n.language) {
      setSuggestion(hint);
      return;
    }

    // 2. If geolocation permission is already granted silently, refine state without prompting
    if ("permissions" in navigator && "geolocation" in navigator) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((perm) => {
          if (perm.state === "granted") {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const det = inferIndianStateFromCoords(
                  pos.coords.latitude,
                  pos.coords.longitude
                );
                if (det && det.lang !== i18n.language) {
                  setSuggestion(det);
                }
              },
              () => undefined,
              { timeout: 3000 }
            );
          }
        })
        .catch(() => undefined);
    }
  }, [i18n.language]);

  function requestGeoDetect() {
    if (!("geolocation" in navigator)) {
      setSuggestion({ stateName: "Punjab", lang: "pa" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const det =
          inferIndianStateFromCoords(pos.coords.latitude, pos.coords.longitude) || {
            stateName: "Delhi / Hindi Belt",
            lang: "hi"
          };
        setSuggestion(det);
      },
      () => {
        setSuggestion({ stateName: "Punjab", lang: "pa" });
      },
      { timeout: 5000 }
    );
  }

  if (!suggestion) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-2 flex justify-end">
        <button
          type="button"
          onClick={requestGeoDetect}
          className="inline-flex items-center gap-1 text-[11px] font-display text-ink-muted hover:text-ink underline"
        >
          <MapPin className="w-3 h-3" />
          {t("consent.detectBtn", "Detect State Language")}
        </button>
      </div>
    );
  }

  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === suggestion.lang);
  if (!langMeta) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
      <div className="bg-pastel-yellow border-2 border-ink rounded-xl shadow-pixel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5">
          <MapPin className="w-5 h-5 shrink-0 text-ink mt-0.5 sm:mt-0" />
          <div>
            <div className="font-display text-[11px] font-bold uppercase tracking-wider">
              {t("consent.title")}
            </div>
            <p className="text-sm font-medium">
              {t("consent.prompt", {
                state: suggestion.stateName,
                native: langMeta.nativeName,
                langName: langMeta.name
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAppLanguage(suggestion.lang);
              localStorage.setItem(LANG_PROMPT_DISMISSED_KEY, "accepted");
              setSuggestion(null);
            }}
            className="pixel-btn bg-ink text-cream-50 text-xs px-3 py-1.5"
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
            className="pixel-btn bg-white text-ink text-xs px-3 py-1.5"
          >
            {t("consent.keepEnglish")}
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => {
              localStorage.setItem(LANG_PROMPT_DISMISSED_KEY, "dismissed");
              setSuggestion(null);
            }}
            className="p-1 border-2 border-ink bg-white rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
