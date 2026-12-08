import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getLanguageDirection, resolveBrowserLanguage } from "@/lib/language";

const LANGUAGE_STORAGE_KEY = "edubank-language";
const GOOGLE_TRANSLATE_SCRIPT_ID = "google-translate-script";
const DEFAULT_LANGUAGE: TranslationLanguage = { code: "en", label: "English", flag: "🇺🇸" };

const FLAGS_BY_LANGUAGE: Record<string, string> = {
  ar: "🇸🇦", bg: "🇧🇬", bn: "🇧🇩", cs: "🇨🇿", da: "🇩🇰", de: "🇩🇪", el: "🇬🇷",
  en: "🇺🇸", es: "🇪🇸", fa: "🇮🇷", fi: "🇫🇮", fil: "🇵🇭", fr: "🇫🇷", he: "🇮🇱",
  hi: "🇮🇳", hr: "🇭🇷", hu: "🇭🇺", id: "🇮🇩", it: "🇮🇹", ja: "🇯🇵", ko: "🇰🇷",
  ms: "🇲🇾", nl: "🇳🇱", no: "🇳🇴", pl: "🇵🇱", pt: "🇵🇹", ro: "🇷🇴", ru: "🇷🇺",
  sk: "🇸🇰", sr: "🇷🇸", sv: "🇸🇪", sw: "🇰🇪", th: "🇹🇭", tl: "🇵🇭", tr: "🇹🇷",
  uk: "🇺🇦", ur: "🇵🇰", vi: "🇻🇳", "zh-cn": "🇨🇳", "zh-tw": "🇹🇼",
};

export type TranslationLanguage = {
  code: string;
  label: string;
  flag: string;
};

type TranslationContextValue = {
  language: string;
  languages: TranslationLanguage[];
  suggestedLanguage?: string;
  isReady: boolean;
  hasFailed: boolean;
  setLanguage: (languageCode: string) => void;
};

type GoogleTranslateWindow = Window & {
  google?: {
    translate?: {
      TranslateElement?: new (options: { pageLanguage: string; autoDisplay: boolean }, elementId: string) => unknown;
    };
  };
  googleTranslateElementInit?: () => void;
};

const TranslationContext = createContext<TranslationContextValue | null>(null);

const getSavedLanguage = () => {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) ?? "en";
  } catch {
    return "en";
  }
};

const getLanguageLabel = (code: string, fallback: string) => {
  const displayCode = code === "iw" ? "he" : code;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(displayCode) ?? fallback;
  } catch {
    return fallback;
  }
};

const getLanguageOptions = (select: HTMLSelectElement): TranslationLanguage[] => {
  const optionLanguages = Array.from(select.options)
    .filter((option) => option.value.trim().length > 0)
    .map((option) => {
      const code = option.value.trim();
      const baseCode = code.toLowerCase().split("-")[0];
      const label = getLanguageLabel(code, option.textContent?.trim() || code);
      return {
        code,
        label,
        flag: FLAGS_BY_LANGUAGE[code.toLowerCase()] ?? FLAGS_BY_LANGUAGE[baseCode] ?? "🌐",
      };
    });

  const options = optionLanguages.some(({ code }) => code.toLowerCase() === "en")
    ? optionLanguages
    : [...optionLanguages, DEFAULT_LANGUAGE];

  return options.sort((a, b) => {
    if (a.code.toLowerCase() === "en") return -1;
    if (b.code.toLowerCase() === "en") return 1;
    return a.label.localeCompare(b.label, "en");
  });
};

const applyDocumentLanguage = (languageCode: string) => {
  const normalizedCode = languageCode === "iw" ? "he" : languageCode;
  document.documentElement.lang = normalizedCode;
  document.documentElement.dir = getLanguageDirection(languageCode);
};

const persistLanguage = (languageCode: string) => {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, languageCode);
  } catch {
    // The translation remains available for this visit when storage is disabled.
  }
  document.cookie = `googtrans=/en/${languageCode}; path=/; max-age=31536000; SameSite=Lax`;
};

const triggerWidgetLanguage = (languageCode: string) => {
  applyDocumentLanguage(languageCode);
  const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
  if (!select) return;
  select.value = languageCode;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

export const TranslationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState(getSavedLanguage);
  const [languages, setLanguages] = useState<TranslationLanguage[]>([DEFAULT_LANGUAGE]);
  const [suggestedLanguage, setSuggestedLanguage] = useState<string>();
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const activeLanguage = useRef(language);

  const setLanguage = useCallback((languageCode: string) => {
    const isAvailable = languages.some(({ code }) => code === languageCode);
    if (!isAvailable) return;

    activeLanguage.current = languageCode;
    setLanguageState(languageCode);
    setSuggestedLanguage(undefined);
    persistLanguage(languageCode);
    triggerWidgetLanguage(languageCode);
  }, [languages]);

  useEffect(() => {
    let disposed = false;
    let attempts = 0;
    let optionsTimer: number | undefined;
    let callbackTimer: number | undefined;
    let initialized = false;

    const setFailure = () => {
      if (disposed) return;
      setHasFailed(true);
      setIsReady(false);
      activeLanguage.current = "en";
      setLanguageState("en");
      applyDocumentLanguage("en");
    };

    const finishInitialization = () => {
      if (disposed || initialized) return;
      const translateWindow = window as GoogleTranslateWindow;
      const TranslateElement = translateWindow.google?.translate?.TranslateElement;
      if (!TranslateElement) return;
      if (callbackTimer !== undefined) {
        window.clearTimeout(callbackTimer);
        callbackTimer = undefined;
      }

      initialized = true;
      try {
        new TranslateElement({ pageLanguage: "en", autoDisplay: false }, "google_translate_element");
      } catch {
        setFailure();
        return;
      }

      optionsTimer = window.setInterval(() => {
        const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
        attempts += 1;
        if (select && select.options.length > 1) {
          if (optionsTimer !== undefined) window.clearInterval(optionsTimer);
          const options = getLanguageOptions(select);
          setLanguages(options);
          setIsReady(true);

          const availableCodes = options.map(({ code }) => code);
          const restoredLanguage = resolveBrowserLanguage([activeLanguage.current], availableCodes);
          if (restoredLanguage) {
            activeLanguage.current = restoredLanguage;
            setLanguageState(restoredLanguage);
            triggerWidgetLanguage(restoredLanguage);
          } else {
            activeLanguage.current = "en";
            setLanguageState("en");
            triggerWidgetLanguage("en");
          }

          try {
            const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
            if (!storedLanguage) {
              const browserLanguage = resolveBrowserLanguage(navigator.languages ?? [navigator.language], availableCodes);
              if (browserLanguage && browserLanguage.toLowerCase() !== "en") {
                setSuggestedLanguage(browserLanguage);
              }
            }
          } catch {
            const browserLanguage = resolveBrowserLanguage(navigator.languages ?? [navigator.language], availableCodes);
            if (browserLanguage && browserLanguage.toLowerCase() !== "en") {
              setSuggestedLanguage(browserLanguage);
            }
          }
        } else if (attempts >= 80) {
          if (optionsTimer !== undefined) window.clearInterval(optionsTimer);
          setFailure();
        }
      }, 125);
    };

    const translateWindow = window as GoogleTranslateWindow;
    translateWindow.googleTranslateElementInit = finishInitialization;

    if (translateWindow.google?.translate?.TranslateElement) {
      finishInitialization();
    } else {
      let script = document.getElementById(GOOGLE_TRANSLATE_SCRIPT_ID) as HTMLScriptElement | null;
      const onScriptLoad = () => {
        if (translateWindow.google?.translate?.TranslateElement) {
          finishInitialization();
        } else {
          callbackTimer = window.setTimeout(setFailure, 9000);
        }
      };
      const onScriptError = () => setFailure();

      if (!script) {
        script = document.createElement("script");
        script.id = GOOGLE_TRANSLATE_SCRIPT_ID;
        script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
        script.async = true;
      }

      script.addEventListener("load", onScriptLoad, { once: true });
      script.addEventListener("error", onScriptError, { once: true });
      if (!script.isConnected) document.head.appendChild(script);
      if (script.dataset.loaded === "true") onScriptLoad();

      return () => {
        disposed = true;
        script?.removeEventListener("load", onScriptLoad);
        script?.removeEventListener("error", onScriptError);
        if (optionsTimer !== undefined) window.clearInterval(optionsTimer);
        if (callbackTimer !== undefined) window.clearTimeout(callbackTimer);
        if (translateWindow.googleTranslateElementInit === finishInitialization) {
          delete translateWindow.googleTranslateElementInit;
        }
      };
    }

    return () => {
      disposed = true;
      if (optionsTimer !== undefined) window.clearInterval(optionsTimer);
      if (callbackTimer !== undefined) window.clearTimeout(callbackTimer);
      if (translateWindow.googleTranslateElementInit === finishInitialization) {
        delete translateWindow.googleTranslateElementInit;
      }
    };
  }, []);

  const value = useMemo(() => ({
    language,
    languages,
    suggestedLanguage,
    isReady,
    hasFailed,
    setLanguage,
  }), [language, languages, suggestedLanguage, isReady, hasFailed, setLanguage]);

  return (
    <TranslationContext.Provider value={value}>
      {children}
      <div id="google_translate_element" className="google-translate-host" aria-hidden="true" />
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) throw new Error("useTranslation must be used within TranslationProvider");
  return context;
};