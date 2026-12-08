import { describe, it, expect } from "vitest";
import {
  translateQueryFaToEn,
  normalizePersianDigits,
  isPersian,
  dictionaryTranslate,
} from "@/lib/catalog/lexicon";

const words = (s: string) => translateQueryFaToEn(s).split(" ");

describe("translateQueryFaToEn", () => {
  it("translates wireless headphones", () => {
    const w = words("هدفون بی‌سیم");
    expect(w).toContain("headphones");
    expect(w).toContain("wireless");
  });

  it("handles the non-ZWNJ spelling «بی سیم»", () => {
    expect(words("هدفون بی سیم")).toEqual(expect.arrayContaining(["headphones", "wireless"]));
  });

  it("prefers the longest match (bigram over tokens)", () => {
    expect(translateQueryFaToEn("کارت گرافیک")).toBe("graphics card");
    expect(translateQueryFaToEn("ساعت هوشمند")).toBe("smart watch");
    expect(translateQueryFaToEn("پلی استیشن")).toBe("playstation");
  });

  it("strips price phrases and currency words", () => {
    expect(translateQueryFaToEn("هدفون بی‌سیم زیر ۵۰ دلار")).toBe("headphones wireless");
    expect(translateQueryFaToEn("زیر 50 دلار هدفون")).toBe("headphones");
    expect(translateQueryFaToEn("تا 2000000 تومان هدفون")).toBe("headphones");
    expect(translateQueryFaToEn("قیمت دلار")).toBe("price");
  });

  it("«دلار» (dollar) never becomes dell", () => {
    expect(translateQueryFaToEn("دلار")).not.toContain("dell");
    expect(translateQueryFaToEn("هدفون ۲۰ دلار")).not.toContain("dell");
  });

  it("«مدل» (model) never becomes dell and is dropped", () => {
    expect(translateQueryFaToEn("مدل")).toBe("");
    expect(translateQueryFaToEn("مدل لپ تاپ")).toBe("laptop");
    expect(translateQueryFaToEn("مدل هدفون")).not.toContain("dell");
  });

  it("standalone «دل» still maps to dell", () => {
    expect(words("لپ‌تاپ دل")).toEqual(expect.arrayContaining(["laptop", "dell"]));
    expect(words("مدل لپ تاپ دل")).toEqual(expect.arrayContaining(["laptop", "dell"]));
  });

  it("converts Persian and Arabic-Indic digits", () => {
    expect(translateQueryFaToEn("۲۰۰ دلار")).toBe("200");
    expect(translateQueryFaToEn("هدفون ٣٠")).toBe("headphones 30");
  });

  it("keeps English tokens in mixed queries", () => {
    expect(words("هدفون wireless sony")).toEqual(expect.arrayContaining(["headphones", "wireless", "sony"]));
    expect(translateQueryFaToEn("iPhone 15 قاب")).toBe("iphone 15 case");
  });

  it("lowercases English input and leaves it intact otherwise", () => {
    expect(translateQueryFaToEn("Sony WH-1000XM5")).toBe("sony wh-1000xm5");
  });

  it("maps brands", () => {
    expect(translateQueryFaToEn("گوشی سامسونگ گلکسی")).toBe("phone samsung galaxy");
    expect(translateQueryFaToEn("کفش نایک")).toBe("shoes nike");
  });

  it("leaves unknown Persian words untouched", () => {
    expect(translateQueryFaToEn("ترابایت")).toBe("ترابایت");
  });

  it("strips Persian punctuation and collapses whitespace", () => {
    expect(translateQueryFaToEn("  هدفون،   بی‌سیم؟ ")).toBe("headphones wireless");
  });

  it("empty input yields empty string", () => {
    expect(translateQueryFaToEn("")).toBe("");
    expect(translateQueryFaToEn("   ")).toBe("");
  });
});

describe("helpers", () => {
  it("normalizePersianDigits", () => {
    expect(normalizePersianDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(normalizePersianDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    expect(normalizePersianDigits("abc 12")).toBe("abc 12");
  });
  it("isPersian", () => {
    expect(isPersian("سلام")).toBe(true);
    expect(isPersian("hello سلام")).toBe(true);
    expect(isPersian("hello")).toBe(false);
    expect(isPersian("")).toBe(false);
  });
  it("dictionaryTranslate maps known words", () => {
    expect(dictionaryTranslate("keyboard")).toBe("کیبورد");
  });
});
