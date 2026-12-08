import { describe, expect, it } from "vitest";
import { maskPhone, normalizeIranMobile } from "../phone";

describe("normalizeIranMobile", () => {
  it.each([
    ["09123456789", "09123456789"],
    ["9123456789", "09123456789"],
    ["989123456789", "09123456789"],
    ["+989123456789", "09123456789"],
    ["00989123456789", "09123456789"],
    ["+98 912 345 6789", "09123456789"],
    ["0912-345-6789", "09123456789"],
    ["(0912) 345 6789", "09123456789"],
    ["۰۹۱۲۳۴۵۶۷۸۹", "09123456789"],
    ["٠٩١٢٣٤٥٦٧٨٩", "09123456789"],
    ["+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹", "09123456789"],
    ["‎0912‌3456789", "09123456789"],
    ["  09351234567 ", "09351234567"],
  ])("accepts %s", (input, out) => expect(normalizeIranMobile(input)).toBe(out));

  it.each([
    "",
    "   ",
    "0912345678", // too short
    "091234567890", // too long
    "02112345678", // landline
    "+19123456789", // other country
    "+98912345678", // short
    "0812345678 9",
    "abcdefghijk",
    "0912345678a",
    "+98 21 1234 5678",
    "09123456789\n09123456780",
  ])("rejects %j", (input) => expect(normalizeIranMobile(input)).toBeNull());

  it("rejects non-strings and absurd lengths", () => {
    expect(normalizeIranMobile(undefined)).toBeNull();
    expect(normalizeIranMobile(9123456789)).toBeNull();
    expect(normalizeIranMobile("0".repeat(100))).toBeNull();
  });
});

describe("maskPhone", () => {
  it("keeps the first 4 and last 4 digits", () => expect(maskPhone("09123456789")).toBe("0912***6789"));
});
