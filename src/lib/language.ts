const RTL_LANGUAGE_CODES = new Set(["ar", "fa", "he", "iw", "ps", "sd", "ug", "ur", "yi"]);

export const getLanguageDirection = (languageCode: string): "ltr" | "rtl" => {
  const baseLanguage = languageCode.toLowerCase().split("-")[0];
  return RTL_LANGUAGE_CODES.has(baseLanguage) ? "rtl" : "ltr";
};

export const resolveBrowserLanguage = (
  preferences: readonly string[],
  availableCodes: readonly string[],
): string | undefined => {
  const available = availableCodes.map((code) => code.toLowerCase());

  for (const preference of preferences) {
    const normalized = preference.trim().replace(/_/g, "-").toLowerCase();
    if (!normalized) continue;

    const exactMatch = available.find((code) => code === normalized);
    if (exactMatch) return availableCodes[available.indexOf(exactMatch)];

    if (normalized.startsWith("zh-hant")) {
      const traditionalChinese = available.find((code) => code === "zh-tw");
      if (traditionalChinese) return availableCodes[available.indexOf(traditionalChinese)];
    }
    if (normalized.startsWith("zh-hans")) {
      const simplifiedChinese = available.find((code) => code === "zh-cn");
      if (simplifiedChinese) return availableCodes[available.indexOf(simplifiedChinese)];
    }

    const baseLanguage = normalized.split("-")[0];
    const genericMatch = available.find((code) => code === baseLanguage);
    if (genericMatch) return availableCodes[available.indexOf(genericMatch)];

    const baseMatch = available.find((code) => code.split("-")[0] === baseLanguage);
    if (baseMatch) return availableCodes[available.indexOf(baseMatch)];

    if (baseLanguage === "he") {
      const legacyHebrew = available.find((code) => code === "iw");
      if (legacyHebrew) return availableCodes[available.indexOf(legacyHebrew)];
    }
  }

  return undefined;
};