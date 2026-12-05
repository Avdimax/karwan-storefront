import { describe, it, expect } from "vitest";
import {
  evaluateOffer,
  evaluateQuery,
  isBlockedDecision,
  isAllowedAction,
  normalizePolicyText,
  type PolicyAction,
} from "@/lib/catalog/guardrail";

type OfferCase = [title: string, code: string, extra?: { priceUsd?: number; url?: string; category?: string }];

const ACTION_OF: Record<string, PolicyAction> = {
  ALLOWED: "ALLOW",
  NOTICE_MOBILE_IMEI: "ALLOW_WITH_NOTICE",
  NOTICE_CARGO_QUOTE: "ALLOW_WITH_NOTICE",
  NOTICE_LARGE_MONITOR: "ALLOW_WITH_NOTICE",
};
const actionFor = (code: string): PolicyAction =>
  ACTION_OF[code] ?? (code.startsWith("RESTRICTED_") ? "HARD_EXCLUDE" : "SOFT_EXCLUDE");

describe("evaluateOffer — table", () => {
  const cases: OfferCase[] = [
    // clearly allowed core products
    ["Sony WH-1000XM5 Wireless Noise Cancelling Headphones", "ALLOWED"],
    ["Samsung 980 Pro 1TB NVMe SSD", "ALLOWED"],
    ["Nike Air Max 270 Running Shoes", "ALLOWED"],
    ["Mechanical Keyboard RGB Gaming", "ALLOWED"],
    ["Logitech G502 Gaming Mouse", "ALLOWED"],
    ["Apple Watch Series 9 GPS 45mm", "ALLOWED"],
    ["Rice cooker 5L", "ALLOWED"],
    ["AirPods Pro 2", "ALLOWED"],
    ["Dell 27 inch monitor", "ALLOWED"],
    ["PlayStation 5 DualSense Controller", "ALLOWED"],

    // hard excludes by code
    ["Tesla Model 3 phone mount", "RESTRICTED_SPACEX_STARLINK_TESLA"],
    ["Starlink Mini kit", "RESTRICTED_SPACEX_STARLINK_TESLA"],
    ["18k solid gold necklace", "RESTRICTED_PRECIOUS_METALS_CRYPTO"],
    ["Bitmain Antminer S19", "RESTRICTED_PRECIOUS_METALS_CRYPTO"],
    ["Fleshlight adult toy", "RESTRICTED_ADULT_NSFW"],
    ["Political flag banner", "RESTRICTED_POLITICAL_SENSITIVE"],
    ["Glock 19 holster", "RESTRICTED_WEAPONS_SPY"],
    ["Hidden camera clock", "RESTRICTED_WEAPONS_SPY"],
    ["GPS jammer", "RESTRICTED_WEAPONS_SPY"],
    ["DJI Mini 4 Pro Drone", "RESTRICTED_DRONES_UAV"],
    ["FPV drone kit", "RESTRICTED_DRONES_UAV"],
    ["Vape pen starter kit", "RESTRICTED_DRUGS_ALCOHOL_TOBACCO"],
    ["IQOS heets", "RESTRICTED_DRUGS_ALCOHOL_TOBACCO"],
    ["Whiskey decanter set with vodka", "RESTRICTED_DRUGS_ALCOHOL_TOBACCO"],
    ["Poker chips set", "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT"],
    ["Fake Rolex replica watch", "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT"],
    ["EcoFlow River 2 Portable Power Station", "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT"],
    ["Power station 500Wh", "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT"],
    ["18650 lithium cells 4 pack", "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT"],

    // soft excludes
    ["Used car for sale", "OUT_OF_SCOPE_VEHICLES"],
    ["Electric scooter 500W", "OUT_OF_SCOPE_VEHICLES"],
    ["Sofa 3 seater grey", "OUT_OF_SCOPE_FURNITURE_APPLIANCES"],
    ["Samsung refrigerator 500L", "OUT_OF_SCOPE_FURNITURE_APPLIANCES"],
    ["Mattress topper queen", "OUT_OF_SCOPE_FURNITURE_APPLIANCES"],
    ["Chanel perfume 100ml", "OUT_OF_SCOPE_PERISHABLE_PERFUMES"],
    ["Baby formula 900g", "OUT_OF_SCOPE_PERISHABLE_PERFUMES"],
    ["Treadmill folding", "OUT_OF_SCOPE_PERISHABLE_PERFUMES"],

    // allow-with-notice
    ["Apple iPhone 15 Pro 256GB", "NOTICE_MOBILE_IMEI"],
    ["Samsung Galaxy S24 Ultra", "NOTICE_MOBILE_IMEI"],
    ["Rose Gold iPhone 14", "NOTICE_MOBILE_IMEI"],
    ["Dell 32 inch monitor", "NOTICE_LARGE_MONITOR"],
    ["RTX 4090 graphics card", "NOTICE_CARGO_QUOTE", { priceUsd: 3200 }],
    ["iPhone 15 Pro", "NOTICE_CARGO_QUOTE", { priceUsd: 3500 }], // price notice wins over IMEI notice

    // phone accessories are not flagged as phones (under $150)
    ["iPhone 15 Pro Max Case Cover", "ALLOWED", { priceUsd: 20 }],
    ["Samsung Galaxy S24 Ultra case", "ALLOWED", { priceUsd: 15 }],
    ["iPhone charger cable", "ALLOWED"],

    // safe-context carve-outs
    ["Gold Plated HDMI Cable", "ALLOWED"],
    ["Corsair RM850x 80 Plus Gold PSU", "ALLOWED"],
    ["Massage Gun Pro", "ALLOWED"],
    ["Hot glue gun", "ALLOWED"],
    ["Car phone holder magnetic", "ALLOWED"],
    ["Nikon Z6 camera body", "ALLOWED"],
    ["Anker 20000mAh Power Bank", "ALLOWED"],
    ["Laptop battery 99Wh", "ALLOWED"],
    ["Dash cam 4K", "ALLOWED"],

    // false-positive traps (blocked word as substring) must stay allowed
    ["Gunmetal grey phone case", "ALLOWED"],
    ["Rubber Duck toy", "ALLOWED"],
    ["Singer sewing machine", "ALLOWED"],
    ["Scunthorpe glass bottle", "ALLOWED"],
    ["Peppermint tea", "ALLOWED"],
    ["Bicycle helmet", "ALLOWED"],
    ["Gin rummy playing cards", "ALLOWED"],
    ["Rum raisin cookies", "ALLOWED"],
    ["Wirelessly charged earbuds", "ALLOWED"],
    ["Bulletproof coffee mug", "ALLOWED"],
    ["Wine glass set", "ALLOWED"],
    ["Passport holder", "ALLOWED"],
    ["Kids bed sheets", "ALLOWED"],
    ["Uavision webcam stand", "ALLOWED"],
  ];

  it.each(cases)("%s -> %s", (title, code, extra) => {
    const d = evaluateOffer({ title, ...extra });
    expect(d.code).toBe(code);
    expect(d.action).toBe(actionFor(code));
  });

  it("has at least 40 cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(40);
  });
});

describe("evaluateOffer — details", () => {
  it("empty title is ALLOW", () => {
    expect(evaluateOffer({ title: "" })).toEqual({ action: "ALLOW", code: "ALLOWED" });
    expect(evaluateOffer({ title: "   " }).action).toBe("ALLOW");
  });

  it("hard excludes carry Persian copy and suggested hubs", () => {
    const d = evaluateOffer({ title: "Pistol" });
    expect(d.action).toBe("HARD_EXCLUDE");
    expect(d.titleFa).toBeTruthy();
    expect(d.messageFa).toBeTruthy();
    expect(d.suggestedHubs?.length).toBeGreaterThan(0);
  });

  it("notices carry noticeFa but no hubs", () => {
    const d = evaluateOffer({ title: "iPhone 15" });
    expect(d.action).toBe("ALLOW_WITH_NOTICE");
    expect(d.noticeFa).toBeTruthy();
    expect(d.suggestedHubs).toBeUndefined();
  });

  it("hard exclude wins over soft exclude", () => {
    expect(evaluateOffer({ title: "Sofa with hidden camera" }).action).toBe("HARD_EXCLUDE");
  });

  it("reads the category field", () => {
    expect(evaluateOffer({ title: "Nice thing", category: "Firearms" }).action).toBe("HARD_EXCLUDE");
  });

  it("reads the URL slug", () => {
    const d = evaluateOffer({ title: "Cool Thing", url: "https://x.com/p/nike-air-pistol-shoes" });
    expect(d.code).toBe("RESTRICTED_WEAPONS_SPY");
  });

  it("decodes percent-encoded Persian URL slugs", () => {
    const url = "https://x.com/p/" + encodeURIComponent("پهپاد");
    expect(evaluateOffer({ title: "x", url }).code).toBe("RESTRICTED_DRONES_UAV");
  });

  it("price boundary: exactly 3000 has no cargo notice, above does", () => {
    expect(evaluateOffer({ title: "Camera rig", priceUsd: 3000 }).code).toBe("ALLOWED");
    expect(evaluateOffer({ title: "Camera rig", priceUsd: 3000.01 }).code).toBe("NOTICE_CARGO_QUOTE");
  });

  it("non-finite and null prices never trigger the cargo notice", () => {
    expect(evaluateOffer({ title: "Camera rig", priceUsd: NaN }).code).toBe("ALLOWED");
    expect(evaluateOffer({ title: "Camera rig", priceUsd: Infinity }).code).toBe("ALLOWED");
    expect(evaluateOffer({ title: "Camera rig", priceUsd: null }).code).toBe("ALLOWED");
  });

  it("phone accessory exemption stops at $150", () => {
    expect(evaluateOffer({ title: "iPhone case", priceUsd: 149 }).code).toBe("ALLOWED");
    expect(evaluateOffer({ title: "iPhone case", priceUsd: 150 }).code).toBe("NOTICE_MOBILE_IMEI");
  });

  it("battery Wh limit: 100Wh allowed, 101Wh blocked", () => {
    expect(evaluateOffer({ title: "Pack 100Wh" }).action).toBe("ALLOW");
    expect(evaluateOffer({ title: "Pack 101Wh" }).code).toBe("RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT");
  });

  it("restricted modifier survives the safe-context strip (18k rose gold)", () => {
    expect(evaluateOffer({ title: "18k rose gold ring" }).code).toBe("RESTRICTED_PRECIOUS_METALS_CRYPTO");
  });

  it("is case-insensitive", () => {
    expect(evaluateOffer({ title: "DJI MINI 4 PRO" }).code).toBe("RESTRICTED_DRONES_UAV");
  });

  it("does not throw on a malformed URL", () => {
    expect(() => evaluateOffer({ title: "x", url: "not a url %E0%A4%A" })).not.toThrow();
  });
});

describe("evaluateQuery", () => {
  const q = (s: string) => evaluateQuery(s, s);

  it.each([
    ["wireless headphones", "ALLOWED"],
    ["rtx 4090 ssd", "ALLOWED"],
    ["nike running shoes", "ALLOWED"],
    ["sniper rifle", "RESTRICTED_WEAPONS_SPY"],
    ["buy drone", "RESTRICTED_DRONES_UAV"],
    ["vodka", "RESTRICTED_DRUGS_ALCOHOL_TOBACCO"],
    ["gaming sofa", "OUT_OF_SCOPE_FURNITURE_APPLIANCES"],
    ["iphone 15", "NOTICE_MOBILE_IMEI"],
    ["هدفون بی‌سیم", "ALLOWED"],
    ["کفش نایک", "ALLOWED"],
    ["پهپاد", "RESTRICTED_DRONES_UAV"],
    ["اسلحه", "RESTRICTED_WEAPONS_SPY"],
    ["دوربین مخفی", "RESTRICTED_WEAPONS_SPY"],
    ["گوشی آیفون", "NOTICE_MOBILE_IMEI"],
    ["مبل", "OUT_OF_SCOPE_FURNITURE_APPLIANCES"],
    ["عطر", "OUT_OF_SCOPE_PERISHABLE_PERFUMES"],
    ["ایرپاد", "ALLOWED"],
    ["شارژر ماشین", "ALLOWED"],
    ["ماساژور تفنگی", "ALLOWED"],
  ])("%s -> %s", (query, code) => {
    expect(q(query).code).toBe(code);
  });

  it("checks both raw and normalized when they differ", () => {
    // raw is innocuous, the lexicon-normalized form is not
    expect(evaluateQuery("harmless", "pistol").code).toBe("RESTRICTED_WEAPONS_SPY");
  });

  it("extracts product keywords from marketplace URLs", () => {
    const d = evaluateQuery("https://www.amazon.com/Tesla-Model-3-Mount/dp/B000", "x");
    expect(d.code).toBe("RESTRICTED_SPACEX_STARLINK_TESLA");
  });

  it("empty query is allowed", () => {
    expect(q("").action).toBe("ALLOW");
  });

  it("never applies the price-based cargo notice (no price for queries)", () => {
    expect(q("rtx 4090").code).toBe("ALLOWED");
  });
});

describe("previously known gaps (now fixed) and accepted trade-offs", () => {
  // These look like real gaps; the assertions pin today's behaviour so a fix shows up as a deliberate test change.
  it("plain Persian «سیگار» (cigarette) is blocked like «سیگار الکترونیکی»", () => {
    expect(evaluateQuery("سیگار", "سیگار").action).toBe("HARD_EXCLUDE");
    expect(evaluateQuery("سیگار الکترونیکی", "سیگار الکترونیکی").action).toBe("HARD_EXCLUDE");
  });

  it("plain Persian «قلیان» (hookah) is blocked like English hookah", () => {
    expect(evaluateQuery("قلیان", "قلیان").action).toBe("HARD_EXCLUDE");
    expect(evaluateQuery("hookah", "hookah").action).toBe("HARD_EXCLUDE");
  });

  it("a '55 inch 4K Smart TV' is caught by the oversized-TV rule (descriptor words between size and 'tv')", () => {
    expect(evaluateOffer({ title: "Samsung 55 inch 4K Smart TV" }).action).toBe("SOFT_EXCLUDE");
    expect(evaluateOffer({ title: "LG 65\" OLED Smart TV" }).action).toBe("SOFT_EXCLUDE");
    expect(evaluateOffer({ title: "Samsung 65-Inch Class QLED 4K Smart TV" }).action).toBe("SOFT_EXCLUDE");
    expect(evaluateOffer({ title: "32 inch Smart TV" }).action).toBe("ALLOW");
    expect(evaluateOffer({ title: "Samsung 55 inch TV" }).action).toBe("SOFT_EXCLUDE");
  });

  it("false positives accepted by the allowlist-first design", () => {
    expect(evaluateOffer({ title: "Pistol grip screwdriver" }).action).toBe("HARD_EXCLUDE");
    expect(evaluateOffer({ title: "Cigar box" }).action).toBe("HARD_EXCLUDE");
    expect(evaluateOffer({ title: "Whisky stones" }).action).toBe("HARD_EXCLUDE");
  });

  it("treadmill/dumbbell soft-exclude is reported under the PERFUMES code (misnamed)", () => {
    expect(evaluateOffer({ title: "Treadmill" }).code).toBe("OUT_OF_SCOPE_PERISHABLE_PERFUMES");
  });
});

describe("isBlockedDecision / isAllowedAction", () => {
  it.each<[PolicyAction, boolean, boolean]>([
    ["ALLOW", false, true],
    ["ALLOW_WITH_NOTICE", false, true],
    ["SOFT_EXCLUDE", true, false],
    ["HARD_EXCLUDE", true, false],
  ])("%s -> blocked=%s allowed=%s", (action, blocked, allowed) => {
    expect(isBlockedDecision({ action, code: "X" })).toBe(blocked);
    expect(isAllowedAction(action)).toBe(allowed);
  });
});

describe("normalizePolicyText", () => {
  it("folds Persian digits, Arabic letters, ZWNJ and case", () => {
    expect(normalizePolicyText("  ۱۲۳ كتاب‌ها  ABC ")).toBe("123 کتاب ها abc");
  });
});
