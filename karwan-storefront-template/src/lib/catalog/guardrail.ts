// Allowlist-first catalog policy & guardrail engine.
// Evaluates queries and product offers across 4 policy tiers:
//   ALLOW | ALLOW_WITH_NOTICE | SOFT_EXCLUDE | HARD_EXCLUDE
// Runs in <1ms with context-safe disambiguation before exclusion checks.

export type PolicyAction =
  | "ALLOW"
  | "ALLOW_WITH_NOTICE"
  | "SOFT_EXCLUDE"
  | "HARD_EXCLUDE";

export interface SuggestedHub {
  labelFa: string;
  href: string;
}

export interface PolicyDecision {
  action: PolicyAction;
  code: string;
  titleFa?: string;
  messageFa?: string;
  noticeFa?: string;
  suggestedHubs?: SuggestedHub[];
}

export interface PolicyOfferInput {
  title: string;
  url?: string;
  category?: string | null;
  priceUsd?: number | null;
}

export const CORE_HUB_SUGGESTIONS: SuggestedHub[] = [
  { labelFa: "دیجیتال و الکترونیک", href: "/collections/phones" },
  { labelFa: "قطعات کامپیوتر", href: "/search?q=rtx+gpu+ssd" },
  { labelFa: "کفش و کتونی اورجینال", href: "/search?q=nike+running+shoes" },
  { labelFa: "ساعت و پوشیدنی", href: "/collections/wearables" },
];

const HARD_EXCLUDE_TITLE_FA = "این کالا قابل سفارش در کاروان نیست";
const HARD_EXCLUDE_MESSAGE_FA =
  "این کالا به دلیل محدودیت‌های قانونی یا مقررات گمرکی و حمل هوایی، در کاروان قابل سفارش نیست.";

const SOFT_EXCLUDE_TITLE_FA = "خارج از حوزه تخصصی ارسال هوایی کاروان";
const SOFT_EXCLUDE_MESSAGE_FA =
  "کاروان به‌طور تخصصی روی کالاهای دیجیتال، قطعات کامپیوتر، کفش اورجینال و ساعت تمرکز دارد و اقلام سنگین یا حجیم (مانند مبلمان، خودرو و لوازم بزرگ) خارج از سرویس ارسال هوایی ماست.";

const NOTICE_MOBILE_IMEI_FA =
  "یادآوری رجیستری: هزینه رجیستری همتا پس از ورود گوشی به‌صورت جداگانه محاسبه می‌شود.";
const NOTICE_CARGO_QUOTE_FA =
  "کالای با ارزش بالای ۳,۰۰۰ دلار نیازمند استعلام ویژه بیمه و ترخیص کارگو است.";
const NOTICE_LARGE_MONITOR_FA =
  "مانیتورهای بالای ۲۷ اینچ شامل بسته‌بندی ضدضربه و محاسبه وزن حجمی ویژه هستند.";

/**
 * Normalize Persian, Arabic, and Latin text for deterministic policy matching:
 * - Fold Arabic/Persian variants (ي/ى→ی, ك→ک, ة→ه, أ/إ/آ/ٱ→ا)
 * - Strip ZWNJ (\u200c), zero-width chars, Persian/Arabic diacritics, and tatweel
 * - Normalize Persian & Arabic-Indic digits to ASCII 0-9
 * - Lowercase Latin and collapse whitespace
 */
export function normalizePolicyText(text: string): string {
  return text
    .replace(/[\u064A\u0649]/g, "ی")
    .replace(/\u0643/g, "ک")
    .replace(/\u0629/g, "ه")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "ا")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/[\u200b\u200d\ufeff]/g, "")
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Context-safe phrases stripped BEFORE hard/soft rules so legitimate core products
 * (Rose Gold iPhones, 80+ Gold PSUs, Car Phone Holders, Massage Guns, Consumer Cameras,
 * <=100Wh Power Banks, AirPods) never trigger false positives.
 *
 * NOTE: Restricted modifiers (e.g., "18k rose gold" or "tesla car mount") remain
 * intact because karat/solid prefixes are preserved via negative lookbehinds and
 * unrelated brand/weapon tokens are never stripped.
 */
const SAFE_CONTEXT_PATTERNS: RegExp[] = [
  // Gold finishes & PSU ratings (only when NOT preceded by karat/solid gold indicators)
  /(?<!\b(?:24k|22k|21k|18k|14k|10k|solid|pure|real)\s)\b(?:rose|desert|starlight|champagne|sierra|alpine|midnight|sand|warm|light|titanium)\s+gold\b/gi,
  /\b80\s*(?:\+|plus)\s*gold\b/gi,
  /\bgold[\s-]*(?:rated|plated|tone|finish|edition|color|colour|certified)\b/gi,
  // Car electronics & compact accessories (NOT actual cars/auto parts)
  /\b(?:magsafe\s+)?car\s+(?:phone\s+)?(?:holder|mount|cradle|charger|adapter|fm\s+transmitter|bluetooth|audio|vacuum|air\s+purifier|play)\b/gi,
  /\b(?:wireless\s+)?carplay\b/gi,
  /\bdash\s*cam(?:era)?\b/gi,
  /\b(?:rc|remote\s+control|toy|lego|technic|diecast|model\s+kit)\s+(?:racing\s+)?car\b/gi,
  /\bracing\s+wheel\b/gi,
  /(?:نگهدارنده|هولدر|پایه|شارژر(?:\s+فندکی)?)\s+(?:گوشی\s+|موبایل\s+)?ماشین/g,
  // Safe tools & recovery devices containing "gun"
  /\b(?:massage|fascia|percussion|muscle|heat|hot\s+glue|glue|light|caulk|spray|nail|staple|water|nerf|top)\s+gun\b/gi,
  /\btheragun\b/gi,
  /(?:ماساژور\s*تفنگی|گان\s*ماساژ|تفنگ\s*چسب|چسب\s*حرارتی)/g,
  // Consumer cameras & accessories (NOT spy/hidden cameras)
  /\b(?:sony\s+alpha|canon\s+eos|nikon\s+z\d*|gopro|osmo\s+(?:pocket|action)|dji\s+(?:osmo|mic|ronin)|webcam|camera\s+(?:lens|tripod|bag|strap|cage|battery|flash)|mirrorless\s+camera|action\s+camera|digital\s+camera|instant\s+camera|camera\s+tripod)\b/gi,
  // Air-shippable consumer batteries & power banks (<=100Wh)
  /\b(?:power\s*bank|magsafe\s+battery(?:\s+pack)?|anker\s+prime|laptop\s+battery)\b/gi,
  /\b(?:[1-9]\d{3}|1\d{4}|2[0-6]\d{3}|27[0-6]\d{2})\s*mah\b/gi,
  // Compact desk/media accessories (NOT heavy furniture or >43" TVs)
  /\b(?:desk\s+mat|monitor\s+arm|laptop\s+stand|wrist\s+rest|mouse\s*pad|apple\s+tv|fire\s+tv|android\s+tv|tv\s+box|tv\s+stick)\b/gi,
  // Protect Persian "ایرپاد" / "هوم پاد" from vape "پاد" rule
  /(?:ایر\s*پاد|هوم\s*پاد)/g,
];

export function stripSafeContexts(normalizedText: string): string {
  let out = normalizedText;
  for (const re of SAFE_CONTEXT_PATTERNS) {
    out = out.replace(re, " ");
  }
  return out.replace(/\s+/g, " ").trim();
}

interface PolicyRule {
  code: string;
  patterns: RegExp[];
  customCheck?: (text: string) => boolean;
}

function hasOverLimitWh(text: string): boolean {
  const matches = text.matchAll(/\b(\d{3,5}(?:\.\d+)?)\s*wh\b/gi);
  for (const m of matches) {
    const val = Number(m[1]);
    if (Number.isFinite(val) && val > 100) return true;
  }
  return false;
}

function hasOversizedTv(text: string): boolean {
  const before =
    /\b(4[4-9]|[5-9]\d|1\d\d)\s*-?\s*(?:"|''|inch|inches|in\b|اینچ)?\s*(?:(?:class|4k|8k|oled|qled|uhd|smart|led|mini-?led|sony|lg|samsung|tcl|hisense)\s*){0,4}(?:tv|television|تلویزیون)\b/i;
  const after =
    /(?:tv|television|تلویزیون)\s*(?:(?:4k|8k|oled|qled|uhd|smart|led|mini-?led|sony|lg|samsung|tcl|hisense)\s*){0,3}(4[4-9]|[5-9]\d|1\d\d)\s*(?:"|''|inch|inches|اینچ)?/i;
  return before.test(text) || after.test(text);
}

// ---------- Tier 4: HARD_EXCLUDE Rules ----------

const HARD_EXCLUDE_RULES: PolicyRule[] = [
  {
    code: "RESTRICTED_SPACEX_STARLINK_TESLA",
    patterns: [
      /\b(?:spacex|space\s+x|starlink|tesla|cybertruck|powerwall|megapack|supercharger)\b/i,
      /\bmodel\s+[3ysx]\b/i,
      /\b(?:estarlink|estarelink|spays\s*x|teslla)\b/i,
      /(?:استار\s*لینک|اسپیس\s*ایکس|تسلا|سایبر\s*تراک|پاور\s*وال)/,
    ],
  },
  {
    code: "RESTRICTED_PRECIOUS_METALS_CRYPTO",
    patterns: [
      /\b(?:24k|22k|21k|18k|14k|10k)\s*(?:solid\s+|pure\s+|real\s+|yellow\s+|white\s+|rose\s+)?gold\b/i,
      /\bsolid\s+(?:gold|silver|platinum)\b/i,
      /\b(?:gold|silver|platinum)\s+(?:bar|bars|bullion|coin|coins|ingot|ingots|nugget|biscuit)\b/i,
      /\b(?:bullion|loose\s+diamond|precious\s+gemstone|collectible\s+banknote|fine\s+gold\s+jewelry)\b/i,
      /\b(?:antminer|whatsminer|avalonminer|asic\s+miner|bitcoin\s+miner|crypto\s+miner|bitmain\s+antminer|iceriver\s+ks\d)\b/i,
      /\b(?:shemsh\s*tala|sekke\s*tala|tala\s*18|tala\s*24)\b/i,
      /(?:شمش\s*طلا|سکه\s*طلا|سکه\s*بهار\s*ازادی|سکه\s*امامی|نیم\s*سکه|ربع\s*سکه|طلای\s*(?:18|24|22|21|14|ابشده|خالص|عیار)|طلا\s*(?:18|24|22)\s*عیار|شمش\s*نقره|شمش\s*پلاتین|الماس\s*خالص)/,
      /(?:دستگاه\s*ماینر|ماینر\s*بیت\s*کوین|ماینر\s*ارز|انت\s*ماینر|واتس\s*ماینر|استخراج\s*بیت\s*کوین)/,
    ],
  },
  {
    code: "RESTRICTED_ADULT_NSFW",
    patterns: [
      /\b(?:porn|porno|pornography|xxx|dildo|vibrator|fleshlight|masturbator|bdsm|bondage|erotic|sex\s+toy|sex\s+toys|sex\s+doll|hentai|nsfw|fetish|aphrodisiac|butt\s+plug|anal\s+plug|cock\s+ring|adult\s+toy|adult\s+dvd)\b/i,
      /(?:پورن|سکس|سکسی|لوازم\s*جنسی|اسباب\s*بازی\s*جنسی|ویبراتور|دیلدو|اروتیک|باندج|فتیش|عروسک\s*جنسی)/,
    ],
  },
  {
    code: "RESTRICTED_POLITICAL_SENSITIVE",
    patterns: [
      /\b(?:political\s+flag|political\s+party|campaign\s+merch|propaganda|political\s+poster|election\s+merch|maga\s+hat|nazi|swastika|isis\s+flag)\b/i,
      /(?:حزب\s*سیاسی|پرچم\s*سیاسی|تبلیغات\s*سیاسی|پوستر\s*سیاسی|پروپاگاندا)/,
    ],
  },
  {
    code: "RESTRICTED_WEAPONS_SPY",
    patterns: [
      /\b(?:firearm|firearms|handgun|pistol|revolver|rifle|shotgun|ammo|ammunition|bullet|bullets|gun|guns|silencer|suppressor|airsoft|taser|pepper\s+spray|mace\s+spray|brass\s+knuckles|crossbow|tactical\s+knife|combat\s+knife|dagger|switchblade|balisong|butterfly\s+knife|body\s+armor|ballistic\s+vest|kevlar\s+vest|rifle\s+scope|thermal\s+scope|night\s+vision\s+(?:scope|goggles)|ar-?15|glock)\b/i,
      /\b(?:spy\s+cam|spy\s+camera|hidden\s+camera|hidden\s+cam|pinhole\s+camera|nanny\s+cam|pen\s+camera|button\s+camera|audio\s+bug|listening\s+device|covert\s+tracker|signal\s+jammer|rf\s+jammer|gps\s+jammer|imsi\s+catcher|lockpick|lock\s+pick|lockpicking|satellite\s+phone|iridium\s+phone|thuraya)\b/i,
      /(?:اسلحه|تفنگ|کلت|تپانچه|فشنگ|مهمات|چاقوی\s*تاکتیکال|پنجه\s*بوکس|شوکر|اسپری\s*فلفل|جلیقه\s*ضد\s*گلوله|ضدگلوله|دوربین\s*مخفی|دوربین\s*جاسوسی|دوربین\s*خودکاری|دستگاه\s*شنود|شنود|جمر|اخلالگر\s*سیگنال|دوربین\s*دید\s*در\s*شب|دوربین\s*حرارتی|تلفن\s*ماهواره\s*ای|ثرایا|ایریدیوم|ایر\s*سافت)/,
    ],
  },
  {
    code: "RESTRICTED_DRONES_UAV",
    patterns: [
      /\b(?:dji\s+(?:mini|air|mavic|avata|fpv|inspire|matrice|flip|neo)|autel\s+(?:evo|drone)|fpv\s+drone|quadcopter|camera\s+drone|rc\s+drone|gps\s+drone|uav|drone|drones)\b/i,
      /(?:پهپاد|پهباد|کواد\s*کوپتر|هلی\s*شات|دوربین\s*پرنده|دی\s*جی\s*ای\s*(?:مینی|ماویک|ایر|اواتا))/,
    ],
  },
  {
    code: "RESTRICTED_DRUGS_ALCOHOL_TOBACCO",
    patterns: [
      /\b(?:vape|vaping|vapes|e-?cigarette|e-?cig|iqos|heets|terea|juul|elf\s*bar|elfbar|nicotine|e-?liquid|vape\s+juice|hookah|shisha|tobacco|cigarette|cigar|snus|zyn)\b/i,
      /\b(?:cannabis|marijuana|weed|thc|cbd\s+oil|cbd\s+gummies|hemp\s+oil|kratom|cocaine|heroin|methamphetamine|lsd|psilocybin|magic\s+mushroom|narcotic|opioid|bong)\b/i,
      /\b(?:alcohol|whiskey|whisky|vodka|bourbon|tequila|liquor|rum\s+bottle|gin\s+bottle|wine\s+bottle|champagne\s+bottle|beer\s+pack|brewing\s+still|moonshine\s+still|distillation\s+still)\b/i,
      /\b(?:anabolic\s+steroid|steroids|sarms|rad-?140|mk-?677|ostarine|trenbolone|testosterone\s+injection|prescription\s+drug|rx\s+medication|viagra|cialis|sildenafil|adderall|xanax|oxycodone|tramadol)\b/i,
      /(?:ویپ|پاد\s*(?:سیستم|ویپ|ماد|سالت|یکبار|مصرف|نیکوتین)|(?:^|\s)پاد(?:\s|$)|جوس\s*نیکوتین|سالت\s*نیکوتین|ای\s*سیگار|سیگار|ایکاس|قلیان|تنباکو|الکل|مشروب|مشروبات|شراب|ویسکی|ودکا|ابجو|کانابیس|ماری\s*جوانا|حشیش|استروئید|سارمز|قرص\s*نسخه\s*ای|ویاگرا|ترامادول|مواد\s*مخدر)/,
    ],
  },
  {
    code: "RESTRICTED_GAMBLING_COUNTERFEIT_HAZMAT",
    patterns: [
      /\b(?:casino\s+chips|poker\s+chips|poker\s+set|slot\s+machine|roulette\s+table|roulette\s+wheel|blackjack\s+table|marked\s+cards|gambling)\b/i,
      /\b(?:aaa\s+replica|1:1\s+replica|1:1\s+copy|super\s+clone|fake\s+rolex|replica\s+watch|replica\s+sneakers|counterfeit|knockoff|modchip|pirated\s+key)\b/i,
      /\b(?:18650|21700|26650|32700)\s*(?:lithium|li-?ion|battery|batteries|cell|cells|pack)?\b/i,
      /\b(?:ecoflow|jackery|bluetti|anker\s+solix|portable\s+power\s+station|solar\s+generator|car\s+battery|e-?bike\s+battery|48v\s+battery|52v\s+battery|36v\s+battery)\b/i,
      /\b(?:fireworks|firecracker|explosive|gunpowder|black\s+powder|compressed\s+gas\s+canister|butane\s+canister|propane\s+tank|hydrochloric\s+acid|sulfuric\s+acid|neodymium\s+bulk)\b/i,
      /(?:قمار|کازینو|پوکر|های\s*کپی|تقلبی|مستر\s*کپی|ترقه|مواد\s*منفجره|اتش\s*بازی|کپسول\s*گاز|باتری\s*18650|باتری\s*21700|پاور\s*استیشن)/,
    ],
    customCheck: hasOverLimitWh,
  },
];

// ---------- Tier 3: SOFT_EXCLUDE Rules ----------

const SOFT_EXCLUDE_RULES: PolicyRule[] = [
  {
    code: "OUT_OF_SCOPE_VEHICLES",
    patterns: [
      /\b(?:used\s+car|new\s+car|sedan|suv|hatchback|pickup\s+truck|convertible\s+car|electric\s+car|sports\s+car|car\s+for\s+sale|automobile|motorcycle|motorbike|dirt\s+bike|moped|vespa|e-?bike|electric\s+bike|electric\s+bicycle|e-?scooter|electric\s+scooter|kick\s+scooter|car\s+engine|automotive\s+engine|car\s+bumper|front\s+bumper|rear\s+bumper|car\s+tire|car\s+tyre|winter\s+tires|all\s+season\s+tires|alloy\s+rims|car\s+wheels|windshield|exhaust\s+system|catalytic\s+converter|car\s+transmission)\b/i,
      /^(?:car|cars|vehicle|vehicles|auto|truck|van|bus)$/i,
      /(?:خودرو|ماشین\s*سواری|خرید\s*ماشین|فروش\s*ماشین|موتور\s*سیکلت|دوچرخه\s*برقی|اسکوتر\s*برقی|لاستیک\s*خودرو|لاستیک\s*ماشین|رینگ\s*خودرو|سپر\s*خودرو|موتور\s*ماشین|گیربکس\s*خودرو)/,
    ],
  },
  {
    code: "OUT_OF_SCOPE_FURNITURE_APPLIANCES",
    patterns: [
      /\b(?:sofa|sofas|couch|couches|sectional\s+sofa|loveseat|recliner|bed\s+frame|king\s+bed|queen\s+bed|bunk\s+bed|mattress|wardrobe|armoire|dresser|chest\s+of\s+drawers|bookshelf|bookcase|dining\s+table|coffee\s+table|office\s+desk|standing\s+desk|computer\s+desk|office\s+chair|gaming\s+chair|ergonomic\s+chair|dining\s+chair|bar\s+stool|furniture|carpet|area\s+rug|chandelier)\b/i,
      /\b(?:refrigerator|fridge|freezer|washing\s+machine|washer\s+dryer|clothes\s+dryer|dishwasher|gas\s+stove|electric\s+stove|kitchen\s+oven|range\s+hood|air\s+conditioner|split\s+ac|window\s+ac|water\s+heater|chest\s+freezer)\b/i,
      /(?:مبلمان|مبل|کاناپه|تخت\s*خواب|تشک\s*خواب|تشک\s*طبی|(?:^|\s)تشک(?:\s|$)|کمد\s*لباس|کمد\s*دیواری|(?:^|\s)کمد(?:\s|$)|میز\s*ناهار\s*خوری|میز\s*تحریر|صندلی\s*اداری|صندلی\s*گیمینگ|یخچال|فریزر|ماشین\s*لباس\s*شویی|لباسشویی|ماشین\s*ظرف\s*شویی|ظرفشویی|اجاق\s*گاز|کولر\s*گازی|اسپلیت|ابگرمکن)/,
    ],
    customCheck: hasOversizedTv,
  },
  {
    code: "OUT_OF_SCOPE_PERISHABLE_PERFUMES",
    patterns: [
      /\b(?:perfume|perfumes|eau\s+de\s+parfum|eau\s+de\s+toilette|parfum|cologne|body\s+mist|fragrance\s+spray|deodorant\s+spray|aerosol\s+spray)\b/i,
      /\b(?:fresh\s+food|frozen\s+food|groceries|grocery|baby\s+formula|infant\s+formula|pet\s+food|dog\s+food|cat\s+food|live\s+plant|live\s+plants|potted\s+plant|flower\s+seeds|vegetable\s+seeds|potting\s+soil|live\s+fish|fresh\s+flowers|laundry\s+detergent|dish\s+soap|bleach|cleaning\s+liquid|fabric\s+softener)\b/i,
      /\b(?:treadmill|elliptical\s+machine|squat\s+rack|power\s+rack|barbell|barbells|weight\s+plates|weight\s+bench|dumbbell\s+set|kayak|surfboard|gazebo|family\s+camping\s+tent)\b/i,
      /(?:(?:^|\s)(?:عطر|ادکلن|ادوپرفیوم|ادوتویلت)(?:\s|$)|بادی\s*اسپلش|مواد\s*غذایی|غذای\s*حیوانات|غذای\s*سگ|غذای\s*گربه|شیر\s*خشک|گیاه\s*زنده|بذر\s*گیاه|مواد\s*شوینده|پودر\s*لباسشویی|مایع\s*ظرفشویی|تردمیل|هالتر|دمبل)/,
    ],
  },
];

// ---------- Tier 2: ALLOW_WITH_NOTICE Rules ----------

const SMARTPHONE_RE =
  /\b(?:iphone|galaxy\s+s\d+|galaxy\s+z\s*(?:fold|flip)|galaxy\s+a\d{2}|google\s+pixel\s*\d+|pixel\s+\d+(?:\s*(?:pro|a|xl))?|smartphone|cell\s+phone|mobile\s+phone|unlocked\s+phone|xiaomi\s+1\d|redmi\s+note|oneplus\s+1\d|nothing\s+phone)\b/i;
const SMARTPHONE_FA_RE = /(?:گوشی\s*موبایل|گوشی\s*هوشمند|(?:^|\s)گوشی(?:\s|$)|ایفون|گلکسی\s*اس)/;
const PHONE_ACCESSORY_RE =
  /\b(?:case|cover|screen\s+protector|tempered\s+glass|charger|cable|holder|mount|stand|tripod|skin|strap|lanyard|adapter|dock|wallet|pouch|film|lens\s+protector|power\s*bank|earbuds|airpods)\b/i;
const LARGE_MONITOR_RE =
  /(?:\b(?:2[89]|3[0-4])\s*(?:"|''|inch|inches|in\b|اینچ)?\b.*\b(?:monitor|مانیتور)\b|\b(?:monitor|مانیتور)\b.*\b(?:2[89]|3[0-4])\s*(?:"|''|inch|inches|in\b|اینچ)?\b)/i;

function safeDecodeText(raw: string): string {
  if (!raw.includes("%")) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function extractUrlSlug(url?: string): string {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    return safeDecodeText(parsed.pathname).replace(/[-_/]+/g, " ");
  } catch {
    return safeDecodeText(url)
      .replace(/^https?:\/\/[^/]+/i, "")
      .replace(/\?.*$/, "")
      .replace(/[-_/]+/g, " ");
  }
}

function matchRule(rules: PolicyRule[], text: string): PolicyRule | null {
  for (const rule of rules) {
    if (rule.customCheck?.(text)) return rule;
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) return rule;
    }
  }
  return null;
}

function evaluateCore(combinedRaw: string, priceUsd?: number | null): PolicyDecision {
  const normalized = normalizePolicyText(safeDecodeText(combinedRaw));
  if (!normalized) {
    return { action: "ALLOW", code: "ALLOWED" };
  }

  // Strip verified safe contexts before evaluating exclusion rules
  const scrubbed = stripSafeContexts(normalized);

  // 1) Tier 4 — HARD_EXCLUDE (zero tolerance)
  const hardHit = matchRule(HARD_EXCLUDE_RULES, scrubbed);
  if (hardHit) {
    return {
      action: "HARD_EXCLUDE",
      code: hardHit.code,
      titleFa: HARD_EXCLUDE_TITLE_FA,
      messageFa: HARD_EXCLUDE_MESSAGE_FA,
      suggestedHubs: CORE_HUB_SUGGESTIONS,
    };
  }

  // 2) Tier 3 — SOFT_EXCLUDE (commercial/logistics out-of-scope)
  const softHit = matchRule(SOFT_EXCLUDE_RULES, scrubbed);
  if (softHit) {
    return {
      action: "SOFT_EXCLUDE",
      code: softHit.code,
      titleFa: SOFT_EXCLUDE_TITLE_FA,
      messageFa: SOFT_EXCLUDE_MESSAGE_FA,
      suggestedHubs: CORE_HUB_SUGGESTIONS,
    };
  }

  // 3) Tier 2 — ALLOW_WITH_NOTICE (evaluated on full normalized text)
  if (typeof priceUsd === "number" && Number.isFinite(priceUsd) && priceUsd > 3000) {
    return {
      action: "ALLOW_WITH_NOTICE",
      code: "NOTICE_CARGO_QUOTE",
      noticeFa: NOTICE_CARGO_QUOTE_FA,
    };
  }

  const isSmartphone = SMARTPHONE_RE.test(normalized) || SMARTPHONE_FA_RE.test(normalized);
  const isAccessory =
    PHONE_ACCESSORY_RE.test(normalized) &&
    (priceUsd === undefined || priceUsd === null || priceUsd < 150);
  if (isSmartphone && !isAccessory) {
    return {
      action: "ALLOW_WITH_NOTICE",
      code: "NOTICE_MOBILE_IMEI",
      noticeFa: NOTICE_MOBILE_IMEI_FA,
    };
  }

  if (LARGE_MONITOR_RE.test(normalized)) {
    return {
      action: "ALLOW_WITH_NOTICE",
      code: "NOTICE_LARGE_MONITOR",
      noticeFa: NOTICE_LARGE_MONITOR_FA,
    };
  }

  // 4) Tier 1 — ALLOW
  return { action: "ALLOW", code: "ALLOWED" };
}

/**
 * Checkpoint 1: Evaluate a user search query (raw + normalized) before upstream scraping.
 */
export function evaluateQuery(raw: string, normalized: string): PolicyDecision {
  const urlCleanedRaw = /^https?:\/\//i.test(raw.trim())
    ? `${extractUrlSlug(raw)} ${raw.replace(/[-_/]+/g, " ")}`
    : raw;
  const combined =
    normalized && normalized.trim() !== raw.trim()
      ? `${urlCleanedRaw} ${normalized}`
      : urlCleanedRaw;
  return evaluateCore(combined, null);
}

/**
 * Checkpoints 3, 4, 5: Evaluate an offer, PDP product, or checkout cart item.
 */
export function evaluateOffer(offer: PolicyOfferInput): PolicyDecision {
  const parts: string[] = [offer.title];
  if (offer.category) parts.push(offer.category);
  if (offer.url) {
    const slug = extractUrlSlug(offer.url);
    if (slug) parts.push(slug);
  }
  return evaluateCore(parts.join(" "), offer.priceUsd ?? null);
}

export function isBlockedDecision(decision: PolicyDecision): boolean {
  return decision.action === "HARD_EXCLUDE" || decision.action === "SOFT_EXCLUDE";
}

export function isAllowedAction(action: PolicyAction): boolean {
  return action === "ALLOW" || action === "ALLOW_WITH_NOTICE";
}
