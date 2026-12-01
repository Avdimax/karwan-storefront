// Site-wide constants: brand, nav, departments, spotlights, collections, copy.
// Single source of truth so the whole storefront can be rebranded in one file.
import type { StoreId } from "@/components/storefront/shared";

export const SITE = {
  name: "KARWAN",
  nameFa: "کاروان",
  tagline: "Shop the World. Delivered in Toman.",
  taglineFa: "خرید بی‌واسطه از بزرگ‌ترین فروشگاه‌های جهان — تحویل درب منزل در ایران",
  description:
    "KARWAN connects Iranian shoppers to Amazon, eBay, AliExpress and global brands with live Toman pricing, transparent landed customs cost, and air-freight delivery.",
  descriptionFa:
    "کاروان دروازه خرید مطمئن از آمازون، ایبی، علی‌اکسپرس و علی‌بابا با قیمت نهایی شفاف به تومان، تضمین اصالت کالا و ترخیص گمرکی تا درب منزل شما در سراسر ایران.",
  currencyNote: "Prices convert at the live free-market rate (TGJU).",
  currencyNoteFa: "محاسبه لحظه‌ای با نرخ بازار آزاد ارز (TGJU) و قفل نرخ در لحظه تسویه.",
  trustPromiseFa:
    "ارسال مستقیم از آمازون، ایبی و علی‌اکسپرس · تضمین اصالت و ترخیص گمرکی",
};

export const NAV_LINKS = [
  { href: "/collections", label: "Collections", labelFa: "دسته‌بندی‌ها" },
  { href: "/stores", label: "Stores", labelFa: "فروشگاه‌ها" },
  { href: "/deals", label: "Deals", labelFa: "تخفیف‌ها" },
  { href: "/journal", label: "Journal", labelFa: "مجله خرید" },
  { href: "/about", label: "About", labelFa: "درباره کاروان" },
] as const;

export interface DepartmentSubcategory {
  labelFa: string;
  labelEn: string;
  href: string;
}

export interface DepartmentItem {
  slug: string;
  titleFa: string;
  titleEn: string;
  taglineFa: string;
  href: string;
  accent: string;
  subcategories: DepartmentSubcategory[];
  featuredBrands: string[];
}

export const DEPARTMENT_TREE: DepartmentItem[] = [
  {
    slug: "electronics",
    titleFa: "دیجیتال و الکترونیک",
    titleEn: "Digital & Electronics",
    taglineFa: "گوشی، صوتی، دوربین و گجت‌های پرچم‌دار با ضمانت اصالت",
    href: "/collections/phones",
    accent: "#0ea5e9",
    subcategories: [
      { labelFa: "گوشی پرچم‌دار و آیفون", labelEn: "Flagship Phones", href: "/collections/phones" },
      { labelFa: "هدفون و ایرباد بی‌سیم", labelEn: "Headphones & Earbuds", href: "/collections/audio" },
      { labelFa: "دوربین، لنز و اکشن‌کم", labelEn: "Cameras & Action Cams", href: "/collections/cameras" },
      { labelFa: "پاوربانک و شارژر GaN", labelEn: "Power & GaN Chargers", href: "/collections/power" },
      { labelFa: "تبلت و آیپد", labelEn: "Tablets & iPad", href: "/search?q=ipad+air+tablet" },
      { labelFa: "کتابخوان کیندل", labelEn: "Kindle E-Readers", href: "/search?q=kindle+paperwhite" },
    ],
    featuredBrands: ["Apple", "Sony", "Samsung", "Anker", "Bose", "GoPro"],
  },
  {
    slug: "shoes",
    titleFa: "کفش و کتونی اورجینال",
    titleEn: "Authentic Sneakers & Shoes",
    taglineFa: "کتونی‌های رانینگ، جردن و نیوبالانس با ضمانت اصالت",
    href: "/search?q=nike+running+shoes",
    accent: "#f97316",
    subcategories: [
      { labelFa: "کتونی رانینگ نایک", labelEn: "Nike Running", href: "/search?q=nike+vomero+running+shoes" },
      { labelFa: "نیوبالانس و لایف‌استایل", labelEn: "New Balance 9060", href: "/search?q=new+balance+9060+sneakers" },
      { labelFa: "ایر جردن و بسکتبال", labelEn: "Air Jordan", href: "/search?q=air+jordan+sneakers" },
      { labelFa: "آدیداس و اولترابوست", labelEn: "Adidas Ultraboost", href: "/search?q=adidas+ultraboost+shoes" },
      { labelFa: "اسیکس و سالومون تریل", labelEn: "ASICS & Salomon", href: "/search?q=salomon+xt6+asics+gel" },
      { labelFa: "بوت و کفش زمستانی", labelEn: "Boots & Outdoor", href: "/search?q=timberland+waterproof+boots" },
    ],
    featuredBrands: ["Nike", "New Balance", "Adidas", "ASICS", "Jordan", "Salomon"],
  },
  {
    slug: "pc-parts",
    titleFa: "قطعات کامپیوتر و سخت‌افزار",
    titleEn: "PC Parts & Hardware",
    taglineFa: "کارت گرافیک RTX، پردازنده رایزن و حافظه‌های فوق‌سریع NVMe",
    href: "/search?q=rtx+gpu+ssd",
    accent: "#84cc16",
    subcategories: [
      { labelFa: "کارت گرافیک NVIDIA RTX", labelEn: "RTX Graphics Cards", href: "/search?q=nvidia+rtx+graphics+card" },
      { labelFa: "پردازنده AMD Ryzen و Intel", labelEn: "CPUs & Processors", href: "/search?q=amd+ryzen+9800x3d+cpu" },
      { labelFa: "حافظه SSD NVMe نسل ۵", labelEn: "NVMe SSD Storage", href: "/search?q=samsung+990+pro+nvme+ssd" },
      { labelFa: "مادربرد و رم DDR5", labelEn: "Motherboards & DDR5", href: "/search?q=ddr5+ram+motherboard" },
      { labelFa: "کیبورد مکانیکال و ماوس", labelEn: "Keyboards & Mice", href: "/search?q=logitech+mx+master+mechanical+keyboard" },
      { labelFa: "لپ‌تاپ گیمینگ و مهندسی", labelEn: "Gaming Laptops", href: "/collections/computers" },
    ],
    featuredBrands: ["NVIDIA", "AMD", "ASUS", "Samsung", "Logitech", "Corsair"],
  },
  {
    slug: "home",
    titleFa: "خانه و لوازم مدرن",
    titleEn: "Modern Home & Appliances",
    taglineFa: "جارو و حالت‌دهنده دایسون، اسپرسوساز و لوازم هوشمند منزل",
    href: "/collections/home",
    accent: "#c9a24b",
    subcategories: [
      { labelFa: "جاروبرقی و سشوار دایسون", labelEn: "Dyson Vacuum & Airwrap", href: "/search?q=dyson+vacuum+airwrap" },
      { labelFa: "اسپرسوساز و نسپرسو", labelEn: "Nespresso & Espresso", href: "/search?q=nespresso+vertuo+coffee" },
      { labelFa: "جارورباتیک هوشمند", labelEn: "Robot Vacuums", href: "/search?q=roborock+robot+vacuum" },
      { labelFa: "تصفیه هوا و رطوبت‌ساز", labelEn: "Air Purifiers", href: "/search?q=smart+air+purifier" },
      { labelFa: "نورپردازی هوشمند فیلیپس", labelEn: "Smart Lighting", href: "/search?q=philips+hue+led+lights" },
      { labelFa: "لوازم مدرن آشپزخانه", labelEn: "Kitchen Appliances", href: "/search?q=breville+kitchenaid+appliance" },
    ],
    featuredBrands: ["Dyson", "Nespresso", "Roborock", "Philips", "Breville", "DeLonghi"],
  },
  {
    slug: "lifestyle",
    titleFa: "ساعت و پوشیدنی",
    titleEn: "Watches & Wearables",
    taglineFa: "اپل واچ، ساعت‌های ورزشی گارمین و مدل‌های کلاسیک سوئیسی",
    href: "/collections/wearables",
    accent: "#a855f7",
    subcategories: [
      { labelFa: "اپل واچ و گلکسی واچ", labelEn: "Apple & Galaxy Watch", href: "/collections/wearables" },
      { labelFa: "ساعت ورزشی گارمین", labelEn: "Garmin Sport Watches", href: "/search?q=garmin+forerunner+watch" },
      { labelFa: "ساعت کلاسیک سیکو و تیسوت", labelEn: "Seiko & Tissot", href: "/search?q=seiko+tissot+automatic+watch" },
      { labelFa: "عینک هوشمند و اکسسوری", labelEn: "Smart Glasses", href: "/search?q=ray+ban+meta+smart+glasses" },
      { labelFa: "مچ‌بند و حلقه سلامتی", labelEn: "Fitness Trackers", href: "/search?q=fitness+tracker+smart+ring" },
      { labelFa: "بند و محافظ اورجینال", labelEn: "Watch Bands & Cases", href: "/search?q=apple+watch+titanium+band" },
    ],
    featuredBrands: ["Apple", "Garmin", "Samsung", "Seiko", "Casio", "Tissot"],
  },
  {
    slug: "wholesale",
    titleFa: "خرید عمده و تجاری",
    titleEn: "Wholesale & B2B Sourcing",
    taglineFa: "تأمین مستقیم از کارخانه‌ها و فروشندگان تأییدشده علی‌بابا",
    href: "/search?q=wholesale+bulk+electronics",
    accent: "#ff6a00",
    subcategories: [
      { labelFa: "لوازم جانبی موبایل عمده", labelEn: "Bulk Mobile Accessories", href: "/search?q=wholesale+usb+c+gan+charger" },
      { labelFa: "گجت‌های خانه هوشمند", labelEn: "Smart Home Bulk", href: "/search?q=smart+home+gadgets+tuya" },
      { labelFa: "قطعات و ماژول الکترونیکی", labelEn: "Electronic Modules", href: "/search?q=electronic+components+dev+board" },
      { labelFa: "تجهیزات فروشگاهی و لیبل‌پرینتر", labelEn: "Retail & Thermal Printers", href: "/search?q=thermal+label+printer" },
      { labelFa: "نورپردازی و تجهیزات استودیو", labelEn: "Studio Lighting Kits", href: "/search?q=led+studio+video+light" },
      { labelFa: "همه فروشگاه‌ها و هاب‌ها", labelEn: "All Global Stores", href: "/stores" },
    ],
    featuredBrands: ["Alibaba Direct", "Ugreen", "Baseus", "Anker B2B", "Xiaomi Eco", "Tuya"],
  },
];

export interface HeroSpotlight {
  id: string;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  store: StoreId;
  priceUsd: number;
  tagFa: string;
  image: string;
  href: string;
  accent: string;
}

export const HERO_SPOTLIGHTS: HeroSpotlight[] = [
  {
    id: "sony-wh1000xm5",
    titleFa: "هدفون بی‌سیم سونی WH-1000XM5",
    titleEn: "Sony WH-1000XM5 Wireless ANC",
    subtitleFa: "حذف نویز پیشرفته · ۳۰ ساعت شارژدهی",
    store: "amazon",
    priceUsd: 328.0,
    tagFa: "پرفروش آمازون آمریکا",
    image: "/images/catalog/headphones-dark.jpg",
    href: "/search?q=sony+wh-1000xm5+headphones",
    accent: "#0ea5e9",
  },
  {
    id: "nike-vomero-nb9060",
    titleFa: "کتونی اورجینال نایک و نیوبالانس",
    titleEn: "Nike Zoom Vomero 5 · Authenticity Guaranteed",
    subtitleFa: "بررسی اصالت در هاب · سایزبندی کامل EU/US",
    store: "ebay",
    priceUsd: 159.99,
    tagFa: "ضمانت اصالت ایبی",
    image: "/images/catalog/sneaker-red.jpg",
    href: "/search?q=nike+vomero+running+shoes",
    accent: "#f97316",
  },
  {
    id: "rtx-5070-ryzen-9800x3d",
    titleFa: "کارت گرافیک RTX 5070 و سخت‌افزار گیمینگ",
    titleEn: "NVIDIA GeForce RTX 5070 · 12GB GDDR7",
    subtitleFa: "آکبند کارخانه · ارسال هوایی بیمه‌شده",
    store: "amazon",
    priceUsd: 549.0,
    tagFa: "سخت‌افزار نسل جدید",
    image: "/images/catalog/pc-hardware.jpg",
    href: "/search?q=nvidia+rtx+graphics+card",
    accent: "#84cc16",
  },
];

export type CircleCategoryIcon =
  | "Smartphone"
  | "Footprints"
  | "Cpu"
  | "Headphones"
  | "Gamepad2"
  | "Watch"
  | "Home"
  | "Flame";

export interface CircleCategory {
  slug: string;
  labelFa: string;
  labelEn: string;
  href: string;
  iconName: CircleCategoryIcon;
  badgeFa?: string;
  accent?: string;
}

export const CIRCLE_CATEGORIES: CircleCategory[] = [
  {
    slug: "electronics",
    labelFa: "دیجیتال و الکترونیک",
    labelEn: "Electronics",
    href: "/collections/phones",
    iconName: "Smartphone",
    badgeFa: "رجیستری",
    accent: "#0ea5e9",
  },
  {
    slug: "shoes",
    labelFa: "کفش و کتونی",
    labelEn: "Sneakers",
    href: "/search?q=nike+running+shoes",
    iconName: "Footprints",
    badgeFa: "اورجینال",
    accent: "#f97316",
  },
  {
    slug: "pc-parts",
    labelFa: "قطعات کامپیوتر",
    labelEn: "PC Parts",
    href: "/search?q=rtx+gpu+ssd",
    iconName: "Cpu",
    badgeFa: "نسل جدید",
    accent: "#84cc16",
  },
  {
    slug: "audio",
    labelFa: "صوتی و هدفون",
    labelEn: "Audio",
    href: "/collections/audio",
    iconName: "Headphones",
    accent: "#c9a24b",
  },
  {
    slug: "gaming",
    labelFa: "گیمینگ و کنسول",
    labelEn: "Gaming",
    href: "/collections/gaming",
    iconName: "Gamepad2",
    accent: "#8b5cf6",
  },
  {
    slug: "wearables",
    labelFa: "ساعت و پوشیدنی",
    labelEn: "Watches",
    href: "/collections/wearables",
    iconName: "Watch",
    accent: "#ec4899",
  },
  {
    slug: "home",
    labelFa: "خانه و دایسون",
    labelEn: "Modern Home",
    href: "/collections/home",
    iconName: "Home",
    accent: "#d97706",
  },
  {
    slug: "deals",
    labelFa: "پیشنهادهای اقتصادی",
    labelEn: "Top Deals",
    href: "/deals",
    iconName: "Flame",
    badgeFa: "تخفیف",
    accent: "#ef4444",
  },
];

export interface Collection {
  slug: string;
  title: string;
  titleFa: string;
  query: string; // smart-search query powering the collection
  blurb: string;
  blurbFa?: string;
  glyph: string; // decorative symbol on the card
  accent?: string;
}

export const COLLECTIONS: Collection[] = [
  {
    slug: "audio",
    title: "Audio",
    titleFa: "صوتی و هدفون",
    query: "wireless earbuds",
    blurb: "Noise-canceling headphones, earbuds and studio speakers from global flagships.",
    blurbFa: "ایرباد، هدفون‌های حذف نویز و اسپیکرهای اورجینال از برندهای برتر دنیا.",
    glyph: "◍",
    accent: "#0ea5e9",
  },
  {
    slug: "phones",
    title: "Phones",
    titleFa: "گوشی و موبایل",
    query: "smartphone",
    blurb: "Flagship smartphones and unlocked global editions with transparent landed cost.",
    blurbFa: "پرچم‌داران روز دنیا و نسخه‌های آنلاک جهانی با محاسبه شفاف هزینه نهایی.",
    glyph: "▯",
    accent: "#0ea5e9",
  },
  {
    slug: "gaming",
    title: "Gaming",
    titleFa: "گیمینگ و کنسول",
    query: "gaming",
    blurb: "Consoles, controllers, headsets and pro esports peripherals.",
    blurbFa: "کنسول، کنترلر، هدست و تجهیزات حرفه‌ای گیمینگ با ارسال سریع.",
    glyph: "◈",
    accent: "#84cc16",
  },
  {
    slug: "computers",
    title: "Computers",
    titleFa: "لپ‌تاپ و کامپیوتر",
    query: "laptop",
    blurb: "Ultrabooks, MacBooks, gaming rigs and certified refurbished workstations.",
    blurbFa: "لپ‌تاپ‌های مهندسی، مک‌بوک و سخت‌افزار آکبند یا ریفربیشد تأییدشده.",
    glyph: "▤",
    accent: "#84cc16",
  },
  {
    slug: "wearables",
    title: "Wearables",
    titleFa: "ساعت و پوشیدنی",
    query: "smart watch",
    blurb: "Apple Watch, Garmin, Galaxy Watch and classic automatic timepieces.",
    blurbFa: "ساعت‌های هوشمند ورزشی، اپل واچ و مدل‌های کلاسیک اورجینال.",
    glyph: "◷",
    accent: "#a855f7",
  },
  {
    slug: "power",
    title: "Power",
    titleFa: "شارژر و پاوربانک",
    query: "power bank charger",
    blurb: "GaN fast chargers, MagSafe packs and travel adapters built to last.",
    blurbFa: "شارژرهای پرسرعت GaN، پاوربانک‌های انکر و کابل‌های استاندارد.",
    glyph: "⚡",
    accent: "#c9a24b",
  },
  {
    slug: "home",
    title: "Home",
    titleFa: "خانه و لوازم مدرن",
    query: "vacuum",
    blurb: "Dyson vacuums, espresso machines and smart home upgrades worth importing.",
    blurbFa: "لوازم مدرن منزل، جاروبرقی‌های دایسون و اسپرسوسازهای حرفه‌ای.",
    glyph: "⌂",
    accent: "#c9a24b",
  },
  {
    slug: "cameras",
    title: "Cameras",
    titleFa: "دوربین و تصویربرداری",
    query: "camera lens",
    blurb: "Mirrorless bodies, prime lenses, action cams and creator kits.",
    blurbFa: "دوربین‌های بدون‌آینه، لنزهای حرفه‌ای، اکشن‌کم GoPro و تجهیزات تصویربرداری.",
    glyph: "◎",
    accent: "#0ea5e9",
  },
];

export const DEAL_TIERS = [
  { cap: 25, label: "under $25", fa: "زیر ۲۵ دلار" },
  { cap: 50, label: "under $50", fa: "زیر ۵۰ دلار" },
  { cap: 100, label: "under $100", fa: "زیر ۱۰۰ دلار" },
  { cap: 250, label: "under $250", fa: "زیر ۲۵۰ دلار" },
] as const;

export const FAQ_ITEMS = [
  {
    q: "How does KARWAN find and verify products?",
    qFa: "کاروان چطور محصولات را پیدا و تأیید می‌کند؟",
    a: "Search in Persian or English, or paste any Amazon, eBay, or AliExpress product link. KARWAN fetches real-time offers across global stores, translates specs cleanly, and calculates your exact Toman doorstep price before checkout.",
    aFa: "کافیست نام کالا را به فارسی یا انگلیسی جست‌وجو کنید یا لینک مستقیم محصول در آمازون، ایبی یا علی‌اکسپرس را بچسبانید. کاروان بهترین پیشنهادها را با قیمت شفاف تومانی تا درب منزل نمایش می‌دهد.",
  },
  {
    q: "What is included in the landed Toman price?",
    qFa: "قیمت نهایی تحویل درب منزل شامل چه مواردی است؟",
    a: "The price you actually pay at your door: item price + international air shipping (8%, min $5) + customs & clearance (15% of item + shipping) + our service & guarantee fee (7%, min $2). No surprise fees at delivery.",
    aFa: "قیمت نهایی شامل بهای کالا در فروشگاه مبدا، حمل هوایی بین‌المللی، عوارض و ترخیص گمرکی، و کارمزد خرید و تضمین کاروان است؛ هنگام تحویل هیچ هزینه پنهانی دریافت نمی‌شود.",
  },
  {
    q: "Which currency do I pay in?",
    qFa: "با چه ارزی و چطور پرداخت می‌کنم؟",
    a: "You pay in Toman via Iranian bank cards (ZarinPal). USD figures are shown for complete transparency, converted at the live free-market rate (TGJU) and locked at checkout.",
    aFa: "پرداخت به‌صورت ریالی/تومانی با کلیه کارت‌های عضو شتاب از طریق درگاه امن زرین‌پال انجام می‌شود و نرخ ارز در لحظه تسویه قفل می‌گردد.",
  },
  {
    q: "How long does delivery to Iran take?",
    qFa: "زمان تحویل کالا در ایران چقدر است؟",
    a: "Air freight from our offshore consolidation hubs typically reaches major Iranian cities in 7–12 business days after payment. Every order includes a tracked KRW- code.",
    aFa: "پس از ثبت سفارش، مرسوله در هاب بین‌المللی کاروان بررسی و تجمیع شده و ظرف ۷ تا ۱۲ روز کاری با کد رهگیری اختصاصی به دست شما می‌رسد.",
  },
  {
    q: "Can I return a damaged or mismatched item?",
    qFa: "تضمین سلامت فیزیکی و امکان مرجوعی وجود دارد؟",
    a: "Yes — 7-day protection for items that arrive damaged or not-as-described. Contact support with your KRW- order code and our team resolves replacement or Toman refund.",
    aFa: "بله، تمامی سفارش‌ها دارای ۷ روز ضمانت سلامت فیزیکی و تطابق با سفارش هستند و در صورت بروز هرگونه مغایرت، پشتیبانی کاروان پیگیری و خسارت را جبران می‌کند.",
  },
  {
    q: "Are any items restricted for air import?",
    qFa: "آیا برخی کالاها محدودیت ارسال هوایی دارند؟",
    a: "Certain categories (oversized lithium batteries over 100Wh, pressurized liquids, or counterfeit goods) face air-freight rules and are flagged clearly before checkout.",
    aFa: "برخی اقلام خاص مانند باتری‌های پرظرفیت بالای ۱۰۰ وات‌ساعت یا مایعات تحت فشار مشمول مقررات حمل هوایی هستند که پیش از ثبت سفارش به شما اطلاع داده می‌شود.",
  },
];

export const HOW_IT_WORKS = [
  {
    n: "01",
    title: "Search or paste a link",
    titleFa: "جست‌وجو یا چسباندن لینک",
    body: "Search in Persian or English across Amazon, eBay and AliExpress — or paste any direct product URL.",
    bodyFa: "نام محصول را به فارسی یا انگلیسی جست‌وجو کنید یا لینک مستقیم آن را از آمازون، ایبی یا علی‌اکسپرس بچسبانید.",
  },
  {
    n: "02",
    title: "See exact Toman total",
    titleFa: "مشاهده قیمت شفاف تومانی",
    body: "View source USD alongside your exact landed Toman total — item, air freight, customs and service — before paying.",
    bodyFa: "ریز کامل قیمت کالا، حمل هوایی، گمرک و کارمزد را به تومان و با نرخ لحظه‌ای پیش از پرداخت ببینید.",
  },
  {
    n: "03",
    title: "Delivered to your door",
    titleFa: "ترخیص و تحویل درب منزل",
    body: "Pay securely in Toman via ZarinPal. Your parcel clears customs via our offshore hub with full KRW- tracking.",
    bodyFa: "با کارت شتاب به تومان پرداخت کنید؛ خرید، تجمیع، ترخیص گمرکی و ارسال تا درب منزل با کاروان است.",
  },
];
