// Persian (fa) shopping lexicon + title translation helpers.
// Used by the smart-search engine to understand Persian queries from Iranian users.

/** Persian -> English shopping term map (tokens and bigrams). */
export const FA_EN_LEXICON: Record<string, string> = {
  // v3 additions (common shopper words that previously leaked untranslated to stores)
  "مکانیکی": "mechanical",
  "مکانیکال": "mechanical",
  "جدید": "new",
  "مدل": "",
  "کتونی": "sneakers",
  "رانینگ": "running",
  "مچ‌بند": "fitness band",
  "مچ بند": "fitness band",
  "گرافیک": "graphics card",
  "اس اس دی": "ssd",
  "دسته": "controller",
  // categories
  "گوشی": "phone",
  "گوشی موبایل": "mobile phone",
  "موبایل": "mobile phone",
  "لپ تاپ": "laptop",
  "لپ‌تاپ": "laptop",
  "تبلت": "tablet",
  "هدفون": "headphones",
  "هدست": "headset",
  "ایرپاد": "airpods",
  "هندزفری": "earbuds",
  "ساعت": "watch",
  "ساعت هوشمند": "smart watch",
  "کفش": "shoes",
  "کیف": "bag",
  "قاب": "case",
  "پاوربانک": "power bank",
  "پاور بانک": "power bank",
  "شارژر": "charger",
  "کیبورد": "keyboard",
  "ماوس": "mouse",
  "موس": "mouse",
  "مانیتور": "monitor",
  "دوربین": "camera",
  "کنسول": "console",
  "پلی استیشن": "playstation",
  "پلی‌استیشن": "playstation",
  "ایکس باکس": "xbox",
  "درک": "game controller",
  "دسته بازی": "game controller",
  "روبات جاروبرقی": "robot vacuum",
  "جاروبرقی": "vacuum cleaner",
  "مایکروویو": "microwave",
  "یخچال": "refrigerator",
  "لباسشویی": "washing machine",
  "اسپیکر": "speaker",
  "بلندگو": "speaker",
  "فلش مموری": "flash drive",
  "هارد": "hard drive",
  "رم": "ram",
  "کارت گرافیک": "graphics card",
  "پرینتر": "printer",
  "اسکنر": "scanner",
  "مداد رنگی": "colored pencils",
  "عینک": "glasses",
  "ساعت مچی": "wrist watch",
  "بازی": "game",
  "کتاب": "book",
  "لوازم آرایشی": "cosmetics",
  "عطر": "perfume",
  "شامپو": "shampoo",
  "کرم پوست": "skin cream",
  // modifiers
  "بی سیم": "wireless",
  "بی‌سیم": "wireless",
  "بلوتوث": "bluetooth",
  "حذف نویز": "noise cancelling",
  "گیمینگ": "gaming",
  "دوربین دار": "with camera",
  "ارزان": "cheap",
  "قیمت": "price",
  "خرید": "buy",
  "زیر": "under",
  "تا": "up to",
  // brands (transliterated)
  "اپل": "apple",
  "آیفون": "iphone",
  "آیپد": "ipad",
  "مک بوک": "macbook",
  "سامسونگ": "samsung",
  "گلکسی": "galaxy",
  "شیائومی": "xiaomi",
  "سونی": "sony",
  "ایسوس": "asus",
  "لنوو": "lenovo",
  "اچ پی": "hp",
  "دل": "dell",
  "مایکروسافت": "microsoft",
  "سرفیس": "surface",
  "کنون": "canon",
  "نیکون": "nikon",
  "نایک": "nike",
  "آدیداس": "adidas",
  "جی پی اس": "gps",
  "انکر": "anker",
  "جی بی ال": "jbl",
  "باوز": "bose",
};

/** Persian numerals -> ASCII digits. */
export function normalizePersianDigits(s: string): string {
  return s
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/** Detect whether text contains Persian/Arabic script. */
export function isPersian(s: string): boolean {
  return /[\u0600-\u06FF]/.test(s);
}

/**
 * Map a Persian query to English keywords.
 * Longest-match first so "گوشی سامسونگ" resolves correctly.
 */
export function translateQueryFaToEn(raw: string): string {
  let text = normalizePersianDigits(raw)
    .replace(/[،؛؟]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // extract "under N" price intent before lexicon mapping
  // (handled separately by engine; here we strip currency words)
  // NB: \b does not work around Persian letters, so use explicit letter look-arounds.
  const FA = "\u0600-\u06FF\u200c";
  text = text.replace(new RegExp(`(?<![${FA}])(تومان|تومن|دلار|ریال)(?![${FA}])`, "g"), " ");
  // drop the price phrase itself ("زیر 50", "تا 2000000") — the engine parses the cap from the raw query
  text = text.replace(new RegExp(`(?<![${FA}])(زیر|تا|حداکثر|کمتر از)\\s*\\$?\\d[\\d,.]*`, "g"), " ");

  const entries = Object.entries(FA_EN_LEXICON).sort(
    (a, b) => b[0].length - a[0].length
  );
  for (const [fa, en] of entries) {
    // whole-word match only, so "دل" (Dell) never fires inside "مدل" or "دلار"
    const re = new RegExp(`(^|[^${FA}])${fa.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![${FA}])`, "g");
    if (re.test(text)) {
      text = text.replace(re, (_m, pre: string) => `${pre} ${en} `);
    }
  }
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Fallback dictionary for title translation if the LLM is unavailable. */
const TITLE_DICT: Array<[RegExp, string]> = [
  [/wireless/i, "بی‌سیم"],
  [/bluetooth/i, "بلوتوث"],
  [/earbuds|ear buds/i, "هندزفری بلوتوثی"],
  [/headphones|headset/i, "هدفون"],
  [/noise cancel\w*/i, "حذف نویز"],
  [/airpods/i, "ایرپاد"],
  [/galaxy/i, "گلکسی"],
  [/iphone/i, "آیفون"],
  [/laptop|notebook/i, "لپ‌تاپ"],
  [/phone/i, "گوشی"],
  [/tablet/i, "تبلت"],
  [/smart ?watch/i, "ساعت هوشمند"],
  [/watch/i, "ساعت"],
  [/power ?bank/i, "پاوربانک"],
  [/charger/i, "شارژر"],
  [/keyboard/i, "کیبورد"],
  [/mouse/i, "ماوس"],
  [/monitor/i, "مانیتور"],
  [/camera/i, "دوربین"],
  [/case|cover/i, "قاب"],
  [/gaming/i, "گیمینگ"],
  [/game ?controller|controller/i, "دسته بازی"],
  [/playstation|ps[45]/i, "پلی‌استیشن"],
  [/speaker/i, "اسپیکر"],
  [/shoes|sneaker/i, "کفش"],
  [/backpack|bag/i, "کیف"],
  [/usb[- ]?c/i, "USB-C"],
  [/renewed/i, "تجدیدکارخانه‌شده"],
  [/original|genuine/i, "اورجینال"],
  [/with/i, "با"],
  [/for/i, "مناسب"],
];

/** Crude word-by-word dictionary translation (engine="fallback-dict"). */
export function dictionaryTranslate(title: string): string {
  let out = title;
  for (const [re, fa] of TITLE_DICT) {
    out = out.replace(re, fa);
  }
  return out;
}
