import type { StoreId } from "@/components/storefront/shared";

// ── STYLE 1: 4-Column Neutral Quad-Tile Discovery Grid ──
export interface QuadTile {
  labelFa: string;
  labelEn: string;
  href: string;
  image: string;
  /** Soft pastel backdrop (e.g. "#FCE7F3") or "photo" for full-bleed lifestyle crop */
  tintBg: string;
}

export interface QuadCategoryCard {
  id: string;
  titleFa: string;
  titleEn: string;
  href: string;
  tiles: [QuadTile, QuadTile, QuadTile, QuadTile];
}

// ── STYLE 2: Full-Width Colored-Band Horizontal Product Lineup ──
export type BandTheme = "emerald" | "slate-teal" | "obsidian-emerald";

export interface BandLeadTile {
  titleFa: string;
  subtitleFa: string;
  ctaFa: string;
  image: string;
  href: string;
}

export interface BandProductItem {
  id: string;
  store: StoreId;
  externalId: string;
  titleFa: string;
  titleEn: string;
  image: string;
  priceUsd: number;
  originalPriceUsd?: number;
  discountPct?: number;
  dealLabelFa?: string;
  href: string;
}

export interface ThemedLineupBandData {
  id: string;
  titleFa: string;
  titleEn: string;
  href: string;
  theme: BandTheme;
  leadTile: BandLeadTile;
  items: BandProductItem[];
}

// ── STYLE 3: Colored Campaign 4-Column Bento Cards (Dual Modes) ──
export type CampaignTheme = "crimson" | "emerald" | "obsidian-gold";

export interface CampaignMoodCard {
  variant: "mood-quad";
  id: string;
  titleFa: string;
  titleEn: string;
  href: string;
  theme: CampaignTheme;
  tiles: [QuadTile, QuadTile, QuadTile, QuadTile];
}

export interface CampaignPricedTile {
  titleFa: string;
  image: string;
  priceUsd: number;
  originalPriceUsd?: number;
  store: StoreId;
  href: string;
}

export interface CampaignPricedCard {
  variant: "priced-quad";
  id: string;
  titleFa: string;
  titleEn: string;
  href: string;
  theme: CampaignTheme;
  items: [CampaignPricedTile, CampaignPricedTile, CampaignPricedTile, CampaignPricedTile];
}

export type CampaignBentoCard = CampaignMoodCard | CampaignPricedCard;

// ─────────────────────────────────────────────────────────────────────────────
// STYLE 1 — QUAD DISCOVERY ROW 1 (4 cards × 4 tiles = 16 visual entry points)
// ─────────────────────────────────────────────────────────────────────────────
export const QUAD_DISCOVERY_ROW_1: QuadCategoryCard[] = [
  {
    id: "pc-gaming-upgrade",
    titleFa: "ارتقای کامپیوتر و گیمینگ",
    titleEn: "Level up your PC here",
    href: "/search?q=rtx+gpu+ssd",
    tiles: [
      {
        labelFa: "لپ‌تاپ گیمینگ و مهندسی",
        labelEn: "Gaming Laptops",
        href: "/collections/computers",
        image: "/images/catalog/laptop-gaming.jpg",
        tintBg: "#FCE7F3",
      },
      {
        labelFa: "کارت گرافیک و پردازنده",
        labelEn: "GPUs & CPUs",
        href: "/search?q=nvidia+rtx+graphics+card",
        image: "/images/catalog/pc-hardware.jpg",
        tintBg: "#E0F2FE",
      },
      {
        labelFa: "حافظه پرسرعت NVMe SSD",
        labelEn: "NVMe SSDs",
        href: "/search?q=samsung+990+pro+nvme+ssd",
        image: "/images/catalog/ssd-drive.jpg",
        tintBg: "#F3E8FF",
      },
      {
        labelFa: "مانیتور گیمینگ و حرفه‌ای",
        labelEn: "Gaming Monitors",
        href: "/search?q=gaming+monitor+oled",
        image: "/images/catalog/monitor.jpg",
        tintBg: "#FCE7F3",
      },
    ],
  },
  {
    id: "sneaker-trends",
    titleFa: "ترندهای کفش و کتونی",
    titleEn: "Fashion trends in Shoes",
    href: "/search?q=nike+running+shoes",
    tiles: [
      {
        labelFa: "کتونی رانینگ نایک",
        labelEn: "Nike Running",
        href: "/search?q=nike+vomero+running+shoes",
        image: "/images/catalog/sneaker-red.jpg",
        tintBg: "#FCE7F3",
      },
      {
        labelFa: "نیوبالانس و لایف‌استایل",
        labelEn: "New Balance Lifestyle",
        href: "/search?q=new+balance+9060+sneakers",
        image: "/images/catalog/sneaker-light.jpg",
        tintBg: "#FEF3C7",
      },
      {
        labelFa: "بوت و کفش طبیعت‌گردی",
        labelEn: "Outdoor & Boots",
        href: "/search?q=timberland+waterproof+boots",
        image: "/images/catalog/boots.jpg",
        tintBg: "#DBEAFE",
      },
      {
        labelFa: "همه کتونی‌های اورجینال",
        labelEn: "All Sneakers",
        href: "/search?q=adidas+ultraboost+shoes",
        image: "/images/catalog/sneaker-sport.jpg",
        tintBg: "#FFEDD5",
      },
    ],
  },
  {
    id: "flagship-tech-mobile",
    titleFa: "دیجیتال و موبایل پرچم‌دار",
    titleEn: "Flagship Tech & Mobile",
    href: "/collections/phones",
    tiles: [
      {
        labelFa: "گوشی‌های پرچم‌دار",
        labelEn: "Flagship Phones",
        href: "/collections/phones",
        image: "/images/catalog/smartphone.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "تبلت و آیپد پرو",
        labelEn: "Tablets & iPad",
        href: "/search?q=ipad+air+tablet",
        image: "/images/catalog/tablet.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "ساعت هوشمند پرچم‌دار",
        labelEn: "Smartwatches",
        href: "/collections/wearables",
        image: "/images/catalog/smart-watch.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "دوربین‌های بدون‌آینه",
        labelEn: "Mirrorless Cameras",
        href: "/collections/cameras",
        image: "/images/catalog/camera.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    id: "finds-under-100",
    titleFa: "پیشنهادهای زیر ۱۰۰ دلار",
    titleEn: "Finds Under $100",
    href: "/deals",
    tiles: [
      {
        labelFa: "ایرباد بی‌سیم باکیفیت",
        labelEn: "Wireless Earbuds",
        href: "/collections/audio",
        image: "/images/catalog/earbuds.jpg",
        tintBg: "#FCE7F3",
      },
      {
        labelFa: "شارژرهای پرسرعت GaN",
        labelEn: "GaN Chargers",
        href: "/collections/power",
        image: "/images/catalog/gadget.jpg",
        tintBg: "#FEF3C7",
      },
      {
        labelFa: "ماوس حرفه‌ای و ارگونومیک",
        labelEn: "Mechanical Mice",
        href: "/search?q=logitech+mx+master+mouse",
        image: "/images/catalog/mouse.jpg",
        tintBg: "#DCFCE7",
      },
      {
        labelFa: "مچ‌بند و ردیاب هوشمند",
        labelEn: "Smart Trackers",
        href: "/search?q=xiaomi+smart+band+tracker",
        image: "/images/catalog/sport-watch.jpg",
        tintBg: "#E0F2FE",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// STYLE 1 — QUAD DISCOVERY ROW 2 (4 cards × 4 tiles = 16 visual entry points)
// ─────────────────────────────────────────────────────────────────────────────
export const QUAD_DISCOVERY_ROW_2: QuadCategoryCard[] = [
  {
    id: "gaming-console-world",
    titleFa: "دنیای گیمینگ و کنسول",
    titleEn: "Video games & accessories",
    href: "/collections/gaming",
    tiles: [
      {
        labelFa: "دسته بازی و کنترلر پرو",
        labelEn: "Pro Controllers",
        href: "/search?q=dualsense+edge+controller",
        image: "/images/catalog/controller.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "هدست واقعیت مجازی VR",
        labelEn: "Handheld & VR",
        href: "/search?q=vr+headset+meta+quest",
        image: "/images/catalog/vr-headset.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "هدست گیمینگ و استودیو",
        labelEn: "Gaming Headsets",
        href: "/collections/audio",
        image: "/images/catalog/headphones-dark.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "کیبورد مکانیکال کاستوم",
        labelEn: "Keyboards",
        href: "/search?q=keychron+mechanical+keyboard",
        image: "/images/catalog/keyboard.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    id: "modern-home-harmony",
    titleFa: "هارمونی خانه مدرن",
    titleEn: "Home harmony",
    href: "/collections/home",
    tiles: [
      {
        labelFa: "اسپرسوساز و قهوه‌ساز",
        labelEn: "Espresso & Coffee",
        href: "/search?q=nespresso+vertuo+coffee",
        image: "/images/catalog/coffee-maker.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "جارورباتیک و دایسون",
        labelEn: "Dyson & Vacuums",
        href: "/search?q=dyson+v15+vacuum",
        image: "/images/catalog/vacuum.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "نورپردازی و چراغ مدرن",
        labelEn: "Mood Lighting",
        href: "/search?q=modern+desk+lamp+philips+hue",
        image: "/images/catalog/lamp-decor.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "دکور و لوازم خانه هوشمند",
        labelEn: "Modern Decor",
        href: "/collections/home",
        image: "/images/catalog/home-modern.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    id: "watches-everyday-style",
    titleFa: "ساعت و استایل روزمره",
    titleEn: "Watches & Everyday Style",
    href: "/collections/wearables",
    tiles: [
      {
        labelFa: "اپل واچ اولترا تیتانیوم",
        labelEn: "Apple Watch Ultra",
        href: "/search?q=apple+watch+ultra+2",
        image: "/images/catalog/smart-watch.jpg",
        tintBg: "#F3E8FF",
      },
      {
        labelFa: "ساعت مچی اتوماتیک کلاسیک",
        labelEn: "Classic Automatic",
        href: "/search?q=seiko+tissot+automatic+watch",
        image: "/images/catalog/watch-classic.jpg",
        tintBg: "#DBEAFE",
      },
      {
        labelFa: "ساعت ورزشی GPS گارمین",
        labelEn: "Sport GPS",
        href: "/search?q=garmin+forerunner+watch",
        image: "/images/catalog/sport-watch.jpg",
        tintBg: "#FEF3C7",
      },
      {
        labelFa: "اکسسوری و پک سفر",
        labelEn: "Travel Gear",
        href: "/collections/power",
        image: "/images/catalog/laptop-pro.jpg",
        tintBg: "#DCFCE7",
      },
    ],
  },
  {
    id: "global-store-bestsellers",
    titleFa: "پرفروش‌های فروشگاه‌های جهانی",
    titleEn: "Global Store Bestsellers",
    href: "/stores",
    tiles: [
      {
        labelFa: "برگزیده‌های آمازون آمریکا",
        labelEn: "Amazon US Picks",
        href: "/stores",
        image: "/images/catalog/speaker.jpg",
        tintBg: "#FEF3C7",
      },
      {
        labelFa: "ریفربیشدهای تأییدشده ایبی",
        labelEn: "eBay Refurbished",
        href: "/search?q=refurbished+iphone+15+pro",
        image: "/images/catalog/laptop-pro.jpg",
        tintBg: "#DBEAFE",
      },
      {
        labelFa: "گجت‌های خاص علی‌اکسپرس",
        labelEn: "AliExpress Gems",
        href: "/search?q=ugreen+gan+usb+c+charger",
        image: "/images/catalog/gadget.jpg",
        tintBg: "#FFE4E6",
      },
      {
        labelFa: "تأمین مستقیم علی‌بابا",
        labelEn: "Alibaba Direct",
        href: "/search?q=wholesale+bulk+electronics",
        image: "/images/catalog/gift-flatlay.jpg",
        tintBg: "#FFEDD5",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// STYLE 2 — STACKED COLORED-BAND PRODUCT LINEUPS (3 bands × 9–10 compact items)
// ─────────────────────────────────────────────────────────────────────────────
export const THEMED_LINEUP_BANDS: ThemedLineupBandData[] = [
  {
    id: "amazon-digital-audio-bestsellers",
    titleFa: "پرفروش‌ترین‌های دیجیتال و صوتی آمازون",
    titleEn: "Amazon Digital & Audio Bestsellers",
    href: "/collections/audio",
    theme: "emerald",
    leadTile: {
      titleFa: "برترین‌های صوتی و گجت آمازون",
      subtitleFa: "حذف نویز پرچم‌دار با تحویل مستقیم",
      ctaFa: "مشاهده لاین",
      image: "/images/catalog/headphones-dark.jpg",
      href: "/collections/audio",
    },
    items: [
      {
        id: "band1-sony-xm5",
        store: "amazon",
        externalId: "KRW-AUD-XM5-AMZ",
        titleFa: "هدفون سونی WH-1000XM5 بی‌سیم",
        titleEn: "Sony WH-1000XM5 Wireless ANC",
        image: "/images/catalog/headphones-dark.jpg",
        priceUsd: 328.0,
        originalPriceUsd: 399.99,
        discountPct: 18,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=sony+wh-1000xm5+headphones",
      },
      {
        id: "band1-airpods-pro2",
        store: "amazon",
        externalId: "KRW-AUD-APP2-AMZ",
        titleFa: "ایرپاد پرو ۲ اپل نسخه USB-C",
        titleEn: "Apple AirPods Pro 2 USB-C",
        image: "/images/catalog/earbuds.jpg",
        priceUsd: 189.99,
        originalPriceUsd: 249.0,
        discountPct: 24,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=airpods+pro+2",
      },
      {
        id: "band1-bose-qc-ultra",
        store: "amazon",
        externalId: "KRW-AUD-BOSE-AMZ",
        titleFa: "هدفون بوز QuietComfort Ultra",
        titleEn: "Bose QuietComfort Ultra",
        image: "/images/catalog/headphones-studio.jpg",
        priceUsd: 349.0,
        originalPriceUsd: 429.0,
        discountPct: 19,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=bose+quietcomfort+ultra",
      },
      {
        id: "band1-kindle-paperwhite",
        store: "amazon",
        externalId: "KRW-ELC-KDL-AMZ",
        titleFa: "کتابخوان کیندل Paperwhite 16GB",
        titleEn: "Kindle Paperwhite 16GB",
        image: "/images/catalog/tablet.jpg",
        priceUsd: 159.99,
        href: "/search?q=kindle+paperwhite",
      },
      {
        id: "band1-galaxy-watch-7",
        store: "amazon",
        externalId: "KRW-WCH-GW7-AMZ",
        titleFa: "ساعت هوشمند سامسونگ Watch 7",
        titleEn: "Samsung Galaxy Watch 7 44mm",
        image: "/images/catalog/smart-watch.jpg",
        priceUsd: 269.99,
        originalPriceUsd: 299.99,
        discountPct: 10,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=samsung+galaxy+watch+7",
      },
      {
        id: "band1-anker-prime",
        store: "amazon",
        externalId: "KRW-PWR-ANK27-AMZ",
        titleFa: "پاوربانک انکر Prime ۲۵۰ وات",
        titleEn: "Anker Prime 27,650mAh 250W",
        image: "/images/catalog/gadget.jpg",
        priceUsd: 129.99,
        originalPriceUsd: 179.99,
        discountPct: 28,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=anker+prime+power+bank",
      },
      {
        id: "band1-gopro-hero13",
        store: "ebay",
        externalId: "KRW-CAM-GPRO13-EBY",
        titleFa: "دوربین اکشن GoPro HERO13 Black",
        titleEn: "GoPro HERO13 Black 5.3K60 Action Camera",
        image: "/images/catalog/camera.jpg",
        priceUsd: 349.0,
        originalPriceUsd: 399.99,
        discountPct: 13,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=gopro+hero+13+action+camera",
      },
      {
        id: "band1-sennheiser-m4",
        store: "ebay",
        externalId: "KRW-AUD-SEN-EBY",
        titleFa: "هدفون سنهایزر Momentum 4",
        titleEn: "Sennheiser Momentum 4 Wireless",
        image: "/images/catalog/speaker.jpg",
        priceUsd: 279.95,
        originalPriceUsd: 379.95,
        discountPct: 26,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=sennheiser+momentum+4",
      },
      {
        id: "band1-ipad-air",
        store: "amazon",
        externalId: "KRW-ELC-IPAD-AMZ",
        titleFa: "تبلت آیپد ایر ۱۱ اینچ تراشه M2",
        titleEn: "Apple iPad Air 11-inch M2",
        image: "/images/catalog/tablet.jpg",
        priceUsd: 559.0,
        originalPriceUsd: 599.0,
        discountPct: 7,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=ipad+air+tablet",
      },
      {
        id: "band1-sony-a7iv",
        store: "ebay",
        externalId: "KRW-CAM-A74-EBY",
        titleFa: "دوربین سونی Alpha a7 IV فول‌فریم",
        titleEn: "Sony Alpha a7 IV Mirrorless",
        image: "/images/catalog/camera.jpg",
        priceUsd: 2198.0,
        href: "/search?q=sony+alpha+a7+iv+camera",
      },
    ],
  },
  {
    id: "pc-parts-gaming-pro",
    titleFa: "برترین قطعات کامپیوتر و تجهیزات گیمینگ",
    titleEn: "Top PC Hardware & Gaming Gear",
    href: "/search?q=rtx+gpu+ssd",
    theme: "slate-teal",
    leadTile: {
      titleFa: "سخت‌افزار نسل جدید گیمینگ",
      subtitleFa: "آکبند کارخانه با ارسال هوایی بیمه‌شده",
      ctaFa: "مشاهده قطعات",
      image: "/images/catalog/pc-hardware.jpg",
      href: "/search?q=rtx+gpu+ssd",
    },
    items: [
      {
        id: "band2-rtx-5070",
        store: "amazon",
        externalId: "KRW-PC-5070-AMZ",
        titleFa: "کارت گرافیک ایسوس RTX 5070 OC",
        titleEn: "ASUS Dual GeForce RTX 5070 OC",
        image: "/images/catalog/pc-hardware.jpg",
        priceUsd: 549.0,
        href: "/search?q=nvidia+rtx+graphics+card",
      },
      {
        id: "band2-ryzen-9800x3d",
        store: "amazon",
        externalId: "KRW-PC-9800-AMZ",
        titleFa: "پردازنده AMD Ryzen 7 9800X3D",
        titleEn: "AMD Ryzen 7 9800X3D AM5 CPU",
        image: "/images/catalog/cpu-ryzen.jpg",
        priceUsd: 479.0,
        href: "/search?q=amd+ryzen+9800x3d+cpu",
      },
      {
        id: "band2-samsung-990pro",
        store: "amazon",
        externalId: "KRW-PC-990P-AMZ",
        titleFa: "اس‌اس‌دی سامسونگ 990 PRO ۲ ترابایت",
        titleEn: "Samsung 990 PRO 2TB NVMe SSD",
        image: "/images/catalog/ssd-drive.jpg",
        priceUsd: 169.99,
        originalPriceUsd: 219.99,
        discountPct: 23,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=samsung+990+pro+nvme+ssd",
      },
      {
        id: "band2-keychron-q1",
        store: "amazon",
        externalId: "KRW-PC-KEYQ1-AMZ",
        titleFa: "کیبورد مکانیکال Keychron Q1 Pro",
        titleEn: "Keychron Q1 Pro Wireless Keyboard",
        image: "/images/catalog/keyboard.jpg",
        priceUsd: 189.0,
        href: "/search?q=keychron+mechanical+keyboard",
      },
      {
        id: "band2-mx-master-3s",
        store: "amazon",
        externalId: "KRW-PC-MX3S-AMZ",
        titleFa: "ماوس بی‌سیم لاجیتک MX Master 3S",
        titleEn: "Logitech MX Master 3S Mouse",
        image: "/images/catalog/mouse.jpg",
        priceUsd: 94.99,
        originalPriceUsd: 119.99,
        discountPct: 21,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=logitech+mx+master+3s",
      },
      {
        id: "band2-dualsense-edge",
        store: "amazon",
        externalId: "KRW-GAM-DSE-AMZ",
        titleFa: "دسته بازی سونی DualSense Edge",
        titleEn: "Sony PS5 DualSense Edge Pro",
        image: "/images/catalog/controller.jpg",
        priceUsd: 199.0,
        href: "/search?q=dualsense+edge+controller",
      },
      {
        id: "band2-rog-strix-g16",
        store: "ebay",
        externalId: "KRW-PC-ROG16-EBY",
        titleFa: "لپ‌تاپ گیمینگ ASUS ROG Strix G16",
        titleEn: "ASUS ROG Strix G16 RTX 4070",
        image: "/images/catalog/laptop-gaming.jpg",
        priceUsd: 1399.0,
        originalPriceUsd: 1599.0,
        discountPct: 13,
        dealLabelFa: "پیشنهاد محدود",
        href: "/collections/computers",
      },
      {
        id: "band2-oled-monitor",
        store: "amazon",
        externalId: "KRW-PC-MON-AMZ",
        titleFa: "مانیتور گیمینگ ۲۷ اینچ OLED 240Hz",
        titleEn: "LG UltraGear 27-inch OLED 240Hz",
        image: "/images/catalog/monitor.jpg",
        priceUsd: 649.0,
        originalPriceUsd: 799.0,
        discountPct: 19,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=gaming+monitor+oled",
      },
      {
        id: "band2-8bitdo-ultimate",
        store: "aliexpress",
        externalId: "KRW-GAM-8BIT-ALI",
        titleFa: "کنترلر بی‌سیم 8BitDo Ultimate 2.4G",
        titleEn: "8BitDo Ultimate Hall Effect",
        image: "/images/catalog/controller.jpg",
        priceUsd: 49.99,
        originalPriceUsd: 64.99,
        discountPct: 23,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=8bitdo+wireless+controller",
      },
    ],
  },
  {
    id: "authentic-sneakers-gifts-under-200",
    titleFa: "منتخب کتونی‌های اورجینال و هدایای زیر ۲۰۰ دلار",
    titleEn: "Authentic Sneakers & Gifts Under $200",
    href: "/search?q=nike+running+shoes",
    theme: "obsidian-emerald",
    leadTile: {
      titleFa: "اصالت تضمین‌شده با استایل روز",
      subtitleFa: "سایزبندی کامل مستقیم از فروشگاه‌های معتبر",
      ctaFa: "خرید مطمئن",
      image: "/images/catalog/sneaker-red.jpg",
      href: "/search?q=nike+running+shoes",
    },
    items: [
      {
        id: "band3-nike-vomero5",
        store: "ebay",
        externalId: "KRW-SHO-VOM5-EBY",
        titleFa: "کتونی نایک Zoom Vomero 5 اورجینال",
        titleEn: "Nike Zoom Vomero 5 Running",
        image: "/images/catalog/sneaker-red.jpg",
        priceUsd: 159.99,
        href: "/search?q=nike+vomero+running+shoes",
      },
      {
        id: "band3-nb-9060",
        store: "ebay",
        externalId: "KRW-SHO-NB9060-EBY",
        titleFa: "کتونی نیوبالانس 9060 Sea Salt",
        titleEn: "New Balance 9060 Sneakers",
        image: "/images/catalog/sneaker-light.jpg",
        priceUsd: 149.99,
        originalPriceUsd: 175.0,
        discountPct: 14,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=new+balance+9060+sneakers",
      },
      {
        id: "band3-jordan-1",
        store: "ebay",
        externalId: "KRW-SHO-AJ1-EBY",
        titleFa: "کتونی نایک Air Jordan 1 Retro OG",
        titleEn: "Nike Air Jordan 1 Retro High",
        image: "/images/catalog/sneaker-red.jpg",
        priceUsd: 184.0,
        href: "/search?q=air+jordan+1+retro",
      },
      {
        id: "band3-adidas-ub",
        store: "amazon",
        externalId: "KRW-SHO-UB-AMZ",
        titleFa: "کفش آدیداس Ultraboost Light",
        titleEn: "Adidas Ultraboost Light",
        image: "/images/catalog/sneaker-sport.jpg",
        priceUsd: 138.5,
        originalPriceUsd: 190.0,
        discountPct: 27,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=adidas+ultraboost+shoes",
      },
      {
        id: "band3-salomon-xt6",
        store: "ebay",
        externalId: "KRW-SHO-SAL-EBY",
        titleFa: "کتونی سالومون XT-6 Gore-Tex",
        titleEn: "Salomon XT-6 Gore-Tex Trail",
        image: "/images/catalog/sneaker-sport.jpg",
        priceUsd: 198.0,
        href: "/search?q=salomon+xt6+trail+sneakers",
      },
      {
        id: "band3-timberland-boots",
        store: "amazon",
        externalId: "KRW-SHO-TMB-AMZ",
        titleFa: "بوت چرمی ضدآب تیمبرلند ۶ اینچ",
        titleEn: "Timberland Waterproof Leather Boots",
        image: "/images/catalog/boots.jpg",
        priceUsd: 168.0,
        originalPriceUsd: 198.0,
        discountPct: 15,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=timberland+waterproof+boots",
      },
      {
        id: "band3-nespresso-pop",
        store: "amazon",
        externalId: "KRW-HOM-NESP-AMZ",
        titleFa: "اسپرسوساز کپسولی نسپرسو Vertuo Pop+",
        titleEn: "Nespresso Vertuo Pop+ Coffee Maker",
        image: "/images/catalog/coffee-maker.jpg",
        priceUsd: 129.0,
        originalPriceUsd: 159.0,
        discountPct: 19,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=nespresso+vertuo+coffee",
      },
      {
        id: "band3-seiko-5",
        store: "ebay",
        externalId: "KRW-WCH-SEIK-EBY",
        titleFa: "ساعت اتوماتیک سیکو ۵ اسپرت SRPD55",
        titleEn: "Seiko 5 Sports SRPD55 Automatic",
        image: "/images/catalog/watch-classic.jpg",
        priceUsd: 229.0,
        originalPriceUsd: 295.0,
        discountPct: 22,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=seiko+automatic+watch",
      },
      {
        id: "band3-wanbo-projector",
        store: "aliexpress",
        externalId: "KRW-HOM-PROJ-ALI",
        titleFa: "مینی پروژکتور هوشمند وانبو T2 Max",
        titleEn: "Wanbo T2 Max 1080P Smart Projector",
        image: "/images/catalog/home-modern.jpg",
        priceUsd: 118.0,
        originalPriceUsd: 149.0,
        discountPct: 21,
        dealLabelFa: "پیشنهاد محدود",
        href: "/search?q=mini+smart+projector",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// STYLE 3 — CAMPAIGN BENTO ROW 1 (3 mood-quad + 1 priced-quad, Crimson shell)
// ─────────────────────────────────────────────────────────────────────────────
export const CAMPAIGN_BENTO_ROW_1: CampaignBentoCard[] = [
  {
    variant: "mood-quad",
    id: "tech-flash-deals",
    titleFa: "تخفیف‌های شگفت‌انگیز فناوری",
    titleEn: "Flash Tech Deals",
    href: "/deals",
    theme: "crimson",
    tiles: [
      {
        labelFa: "صوتی و هدفون",
        labelEn: "Audio Deals",
        href: "/collections/audio",
        image: "/images/catalog/headphones-studio.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "لپ‌تاپ اولترابوک",
        labelEn: "Ultrabooks",
        href: "/collections/computers",
        image: "/images/catalog/laptop-pro.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "دوربین و اکشن‌کم",
        labelEn: "Cameras",
        href: "/collections/cameras",
        image: "/images/catalog/camera.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "موبایل و تبلت",
        labelEn: "Mobile & Tablet",
        href: "/collections/phones",
        image: "/images/catalog/smartphone.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    variant: "mood-quad",
    id: "gaming-curated-picks",
    titleFa: "پیشنهادهای منتخب گیمینگ",
    titleEn: "Curated Gaming Picks",
    href: "/collections/gaming",
    theme: "crimson",
    tiles: [
      {
        labelFa: "مانیتور ۲۴۰ هرتز",
        labelEn: "240Hz Monitors",
        href: "/search?q=gaming+monitor+oled",
        image: "/images/catalog/monitor.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "هدست VR متا کوئست",
        labelEn: "VR Headsets",
        href: "/search?q=vr+headset+meta+quest",
        image: "/images/catalog/vr-headset.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "کنترلر بی‌سیم پرو",
        labelEn: "Pro Controllers",
        href: "/search?q=dualsense+edge+controller",
        image: "/images/catalog/controller.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "لپ‌تاپ گیمینگ ROG",
        labelEn: "Gaming Laptops",
        href: "/collections/computers",
        image: "/images/catalog/laptop-gaming.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    variant: "mood-quad",
    id: "smart-accessories-gifts",
    titleFa: "اکسسوری و هدایای هوشمند",
    titleEn: "Smart Accessories & Gifts",
    href: "/deals",
    theme: "crimson",
    tiles: [
      {
        labelFa: "پک‌های هدیه ویژه",
        labelEn: "Gift Boxes",
        href: "/deals",
        image: "/images/catalog/gift-flatlay.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "شارژر و پاوربانک",
        labelEn: "GaN Power",
        href: "/collections/power",
        image: "/images/catalog/gadget.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "اسپیکر بلوتوثی",
        labelEn: "Portable Speakers",
        href: "/search?q=bluetooth+speaker",
        image: "/images/catalog/speaker.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "ساعت و مچ‌بند",
        labelEn: "Smart Wearables",
        href: "/collections/wearables",
        image: "/images/catalog/smart-watch.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    variant: "priced-quad",
    id: "audio-bestsellers-priced",
    titleFa: "پرفروش‌های صوتی و هدفون",
    titleEn: "Audio & Headphone Bestsellers",
    href: "/collections/audio",
    theme: "crimson",
    items: [
      {
        titleFa: "هدفون سونی WH-1000XM5",
        image: "/images/catalog/headphones-dark.jpg",
        priceUsd: 328.0,
        originalPriceUsd: 399.99,
        store: "amazon",
        href: "/search?q=sony+wh-1000xm5+headphones",
      },
      {
        titleFa: "ایرپاد پرو ۲ اپل USB-C",
        image: "/images/catalog/earbuds.jpg",
        priceUsd: 189.99,
        originalPriceUsd: 249.0,
        store: "amazon",
        href: "/search?q=airpods+pro+2",
      },
      {
        titleFa: "هدفون بوز QC Ultra",
        image: "/images/catalog/headphones-studio.jpg",
        priceUsd: 349.0,
        originalPriceUsd: 429.0,
        store: "amazon",
        href: "/search?q=bose+quietcomfort+ultra",
      },
      {
        titleFa: "اسپیکر پرتابل بلوتوثی",
        image: "/images/catalog/speaker.jpg",
        priceUsd: 119.0,
        originalPriceUsd: 149.0,
        store: "aliexpress",
        href: "/search?q=bluetooth+speaker",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// STYLE 3 — CAMPAIGN BENTO ROW 2 (2 crimson priced + 1 emerald mood + 1 emerald priced)
// ─────────────────────────────────────────────────────────────────────────────
export const CAMPAIGN_BENTO_ROW_2: CampaignBentoCard[] = [
  {
    variant: "priced-quad",
    id: "coffee-modern-kitchen-priced",
    titleFa: "قهوه و لوازم مدرن آشپزخانه",
    titleEn: "Coffee & Modern Kitchen",
    href: "/collections/home",
    theme: "crimson",
    items: [
      {
        titleFa: "اسپرسوساز نسپرسو Vertuo",
        image: "/images/catalog/coffee-maker.jpg",
        priceUsd: 129.0,
        originalPriceUsd: 159.0,
        store: "amazon",
        href: "/search?q=nespresso+vertuo+coffee",
      },
      {
        titleFa: "جارورباتیک هوشمند خانگی",
        image: "/images/catalog/vacuum.jpg",
        priceUsd: 389.0,
        originalPriceUsd: 499.0,
        store: "amazon",
        href: "/search?q=roborock+robot+vacuum",
      },
      {
        titleFa: "آباژور و نورپردازی مدرن",
        image: "/images/catalog/lamp-decor.jpg",
        priceUsd: 68.0,
        originalPriceUsd: 89.0,
        store: "aliexpress",
        href: "/search?q=modern+desk+lamp",
      },
      {
        titleFa: "تجهیزات مدرن منزل دایسون",
        image: "/images/catalog/home-modern.jpg",
        priceUsd: 599.99,
        store: "ebay",
        href: "/search?q=dyson+v15+vacuum",
      },
    ],
  },
  {
    variant: "priced-quad",
    id: "pro-keyboard-mouse-priced",
    titleFa: "تجهیزات کیبورد و ماوس حرفه‌ای",
    titleEn: "Pro Keyboard & Mouse Gear",
    href: "/search?q=keychron+mechanical+keyboard",
    theme: "crimson",
    items: [
      {
        titleFa: "کیبورد مکانیکال Keychron Q1",
        image: "/images/catalog/keyboard.jpg",
        priceUsd: 189.0,
        store: "amazon",
        href: "/search?q=keychron+mechanical+keyboard",
      },
      {
        titleFa: "ماوس لاجیتک MX Master 3S",
        image: "/images/catalog/mouse.jpg",
        priceUsd: 94.99,
        originalPriceUsd: 119.99,
        store: "amazon",
        href: "/search?q=logitech+mx+master+3s",
      },
      {
        titleFa: "کنترلر 8BitDo Ultimate",
        image: "/images/catalog/controller.jpg",
        priceUsd: 49.99,
        originalPriceUsd: 64.99,
        store: "aliexpress",
        href: "/search?q=8bitdo+wireless+controller",
      },
      {
        titleFa: "مانیتور ۲۷ اینچ استودیویی",
        image: "/images/catalog/monitor.jpg",
        priceUsd: 379.0,
        originalPriceUsd: 449.0,
        store: "ebay",
        href: "/search?q=gaming+monitor+oled",
      },
    ],
  },
  {
    variant: "mood-quad",
    id: "special-sneakers-running-world",
    titleFa: "دنیای کتونی‌های خاص و رانینگ",
    titleEn: "Special Sneakers & Running",
    href: "/search?q=nike+running+shoes",
    theme: "emerald",
    tiles: [
      {
        labelFa: "نایک رانینگ اورجینال",
        labelEn: "Nike Running",
        href: "/search?q=nike+vomero+running+shoes",
        image: "/images/catalog/sneaker-red.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "نیوبالانس Sea Salt",
        labelEn: "New Balance 9060",
        href: "/search?q=new+balance+9060+sneakers",
        image: "/images/catalog/sneaker-light.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "آدیداس و سالومون تریل",
        labelEn: "Adidas & Salomon",
        href: "/search?q=salomon+xt6+trail+sneakers",
        image: "/images/catalog/sneaker-sport.jpg",
        tintBg: "photo",
      },
      {
        labelFa: "بوت چرمی و طبیعت‌گردی",
        labelEn: "Leather Boots",
        href: "/search?q=timberland+waterproof+boots",
        image: "/images/catalog/boots.jpg",
        tintBg: "photo",
      },
    ],
  },
  {
    variant: "priced-quad",
    id: "top-pc-upgrade-parts-priced",
    titleFa: "برترین قطعات ارتقای سیستم",
    titleEn: "Top PC Upgrade Parts",
    href: "/search?q=rtx+gpu+ssd",
    theme: "emerald",
    items: [
      {
        titleFa: "کارت گرافیک RTX 5070 OC",
        image: "/images/catalog/pc-hardware.jpg",
        priceUsd: 549.0,
        store: "amazon",
        href: "/search?q=nvidia+rtx+graphics+card",
      },
      {
        titleFa: "حافظه سامسونگ 990 PRO ۲TB",
        image: "/images/catalog/ssd-drive.jpg",
        priceUsd: 169.99,
        originalPriceUsd: 219.99,
        store: "amazon",
        href: "/search?q=samsung+990+pro+nvme+ssd",
      },
      {
        titleFa: "مک‌بوک ایر M3 حافظه ۵۱۲",
        image: "/images/catalog/laptop-pro.jpg",
        priceUsd: 1149.0,
        store: "amazon",
        href: "/collections/computers",
      },
      {
        titleFa: "لپ‌تاپ گیمینگ ROG Strix",
        image: "/images/catalog/laptop-gaming.jpg",
        priceUsd: 1399.0,
        originalPriceUsd: 1599.0,
        store: "ebay",
        href: "/collections/computers",
      },
    ],
  },
];
