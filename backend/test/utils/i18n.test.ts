import { describe, expect, test } from "bun:test";
import { getLanguageFromHeader, t } from "../../src/utils/i18n";

describe("i18n utils", () => {
  describe("getLanguageFromHeader", () => {
    test("should return vi by default if no header provided", () => {
      expect(getLanguageFromHeader(null)).toBe("vi");
      expect(getLanguageFromHeader("")).toBe("vi");
      expect(getLanguageFromHeader(undefined)).toBe("vi");
    });

    test("should return matched language code from header", () => {
      expect(getLanguageFromHeader("en-US,en;q=0.9,vi;q=0.8")).toBe("en");
      expect(getLanguageFromHeader("vi-VN,vi;q=0.9,fr-FR;q=0.8,en;q=0.7")).toBe("vi");
    });

    test("should default to vi if requested language is not supported", () => {
      expect(getLanguageFromHeader("fr-FR,fr;q=0.9")).toBe("vi");
    });
  });

  describe("t (translate)", () => {
    test("should return English translation", () => {
      expect(t("SUCCESS", "en")).toBe("Success");
    });

    test("should return Vietnamese translation", () => {
      expect(t("SUCCESS", "vi")).toBe("Thành công");
    });

    test("should return key if translation is missing", () => {
      expect(t("MISSING_KEY", "en")).toBe("MISSING_KEY");
    });

    test("should format translation with params", () => {
      expect(t("USER_NOT_IN_GROUP", "en", { userId: "123" })).toBe("User 123 is not in this group");
      expect(t("USER_NOT_IN_GROUP", "vi", { userId: "456" })).toBe(
        "Người dùng 456 không thuộc nhóm này",
      );
    });
  });
});
