import { describe, expect, it } from "vitest";
import { getLanguageDirection, resolveBrowserLanguage } from "@/lib/language";

describe("language preferences", () => {
  it("matches a browser locale to an available language", () => {
    expect(resolveBrowserLanguage(["fr-CA", "en-US"], ["en", "fr", "es"])).toBe("fr");
  });

  it("prefers a generic language option over a different regional variant", () => {
    expect(resolveBrowserLanguage(["fr-FR"], ["fr-CA", "fr"])).toBe("fr");
  });

  it("resolves Traditional Chinese browser locales to the matching option", () => {
    expect(resolveBrowserLanguage(["zh-Hant-TW"], ["en", "zh-CN", "zh-TW"])).toBe("zh-TW");
  });

  it("uses right-to-left direction for Arabic and Hebrew", () => {
    expect(getLanguageDirection("ar")).toBe("rtl");
    expect(getLanguageDirection("he-IL")).toBe("rtl");
    expect(getLanguageDirection("en")).toBe("ltr");
  });
});