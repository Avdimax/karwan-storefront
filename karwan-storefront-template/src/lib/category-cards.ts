// Category cards shown on the home page and the collections index (Amazon-style 4-up quads).
// Every tile links to a real search or collection — never to a product mock.
import type { CategoryCardData } from "@/components/kit/CategoryCard";

export const CARDS_ROW_1: CategoryCardData[] = [
  {
    kind: "quad",
    id: "digital",
    titleFa: "کالای دیجیتال پرطرفدار",
    moreFa: "همه‌ی کالاهای دیجیتال",
    moreHref: "/collections",
    tiles: [
      { labelFa: "هدفون", href: "/collections/audio", image: "/images/catalog/headphones-studio.jpg" },
      { labelFa: "گوشی موبایل", href: "/collections/phones", image: "/images/catalog/smartphone.jpg" },
      { labelFa: "تبلت", href: "/search?q=ipad+tablet", image: "/images/catalog/tablet.jpg" },
      { labelFa: "دوربین", href: "/collections/cameras", image: "/images/catalog/camera.jpg" },
    ],
  },
  {
    kind: "quad",
    id: "pc",
    titleFa: "قطعات و لوازم کامپیوتر",
    moreFa: "همه‌ی قطعات کامپیوتر",
    moreHref: "/collections/computers",
    tiles: [
      { labelFa: "کارت گرافیک", href: "/search?q=rtx+graphics+card", image: "/images/catalog/pc-hardware.jpg" },
      { labelFa: "پردازنده", href: "/search?q=ryzen+cpu", image: "/images/catalog/cpu-ryzen.jpg" },
      { labelFa: "حافظه SSD", href: "/search?q=nvme+ssd+1tb", image: "/images/catalog/ssd-drive.jpg" },
      { labelFa: "کیبورد", href: "/search?q=mechanical+keyboard", image: "/images/catalog/keyboard.jpg" },
    ],
  },
  {
    kind: "single",
    id: "sneakers",
    titleFa: "کتونی اورجینال",
    moreFa: "دیدن کتونی‌ها",
    moreHref: "/search?q=running+sneakers",
    image: "/images/catalog/sneaker-red.jpg",
    imageAlt: "کتونی ورزشی قرمز",
  },
  {
    kind: "quad",
    id: "wearables",
    titleFa: "ساعت و پوشیدنی",
    moreFa: "همه‌ی ساعت‌ها",
    moreHref: "/collections/wearables",
    tiles: [
      { labelFa: "ساعت هوشمند", href: "/search?q=smartwatch", image: "/images/catalog/smart-watch.jpg" },
      { labelFa: "ساعت ورزشی", href: "/search?q=gps+running+watch", image: "/images/catalog/sport-watch.jpg" },
      { labelFa: "ساعت کلاسیک", href: "/search?q=automatic+watch", image: "/images/catalog/watch-classic.jpg" },
      { labelFa: "هندزفری", href: "/search?q=wireless+earbuds", image: "/images/catalog/earbuds.jpg" },
    ],
  },
];

export const CARDS_ROW_2: CategoryCardData[] = [
  {
    kind: "quad",
    id: "gaming",
    titleFa: "دنیای گیمینگ",
    moreFa: "همه‌ی لوازم گیمینگ",
    moreHref: "/collections/gaming",
    tiles: [
      { labelFa: "دسته بازی", href: "/search?q=wireless+game+controller", image: "/images/catalog/controller.jpg" },
      { labelFa: "هدست VR", href: "/search?q=vr+headset", image: "/images/catalog/vr-headset.jpg" },
      { labelFa: "لپ‌تاپ گیمینگ", href: "/search?q=gaming+laptop", image: "/images/catalog/laptop-gaming.jpg" },
      { labelFa: "مانیتور", href: "/search?q=gaming+monitor+27", image: "/images/catalog/monitor.jpg" },
    ],
  },
  {
    kind: "quad",
    id: "home",
    titleFa: "لوازم کوچک خانه",
    moreFa: "همه‌ی لوازم خانه",
    moreHref: "/collections/home",
    tiles: [
      { labelFa: "قهوه‌ساز", href: "/search?q=espresso+machine", image: "/images/catalog/coffee-maker.jpg" },
      { labelFa: "جاروشارژی", href: "/search?q=cordless+vacuum", image: "/images/catalog/vacuum.jpg" },
      { labelFa: "اسپیکر", href: "/search?q=bluetooth+speaker", image: "/images/catalog/speaker.jpg" },
      { labelFa: "چراغ رومیزی", href: "/search?q=led+desk+lamp", image: "/images/catalog/lamp-decor.jpg" },
    ],
  },
  {
    kind: "single",
    id: "laptops",
    titleFa: "لپ‌تاپ برای کار و تحصیل",
    moreFa: "دیدن لپ‌تاپ‌ها",
    moreHref: "/search?q=laptop",
    image: "/images/catalog/laptop-pro.jpg",
    imageAlt: "لپ‌تاپ باز روی میز",
  },
  {
    kind: "single",
    id: "boots",
    titleFa: "کفش و بوت زمستانی",
    moreFa: "دیدن بوت‌ها",
    moreHref: "/search?q=winter+boots",
    image: "/images/catalog/boots.jpg",
    imageAlt: "بوت چرمی",
  },
];
