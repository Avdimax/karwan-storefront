import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Vazirmatn } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SiteHeader } from "@/components/kit/SiteHeader";
import { SiteFooter } from "@/components/kit/SiteFooter";
import { ebayIsLive } from "@/lib/catalog/rails";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-fa-var",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-var",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-var",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "کاروان | KARWAN — خرید بی‌واسطه از فروشگاه‌های جهانی با تحویل در ایران",
    template: "%s · کاروان | KARWAN",
  },
  description:
    "کاروان (KARWAN) پلتفرم هوشمند خرید برون‌مرزی از آمازون، ایبی و علی‌اکسپرس برای ایران؛ با قیمت شفاف تومانی و دلاری، محاسبه دقیق گمرک و ارسال هوایی ۷ تا ۱۲ روزه.",
  keywords: [
    "کاروان",
    "خرید از آمازون",
    "خرید از ایبی",
    "خرید از علی اکسپرس",
    "خرید خارجی",
    "KARWAN",
    "cross-border commerce",
    "Amazon",
    "eBay",
    "AliExpress",
    "Iran",
    "Toman",
  ],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  applicationName: "کاروان | KARWAN",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    siteName: "کاروان | KARWAN",
    locale: "fa_IR",
    type: "website",
    title: "کاروان | KARWAN — خرید بی‌واسطه با تحویل در ایران",
    description:
      "خرید از آمازون، ایبی و علی‌اکسپرس با قیمت نهایی تومانی، محاسبه‌ی شفاف گمرک و ارسال هوایی تا درب منزل.",
  },
  twitter: {
    card: "summary_large_image",
    title: "کاروان | KARWAN",
    description: "Shop Amazon & AliExpress · delivered to Iran",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#16233f",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link
          rel="icon"
          href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230a0b0d'/%3E%3Cpath d='M8 24V8l8 9 8-9v16' stroke='%23c9a24b' stroke-width='3' fill='none'/%3E%3C/svg%3E"
        />
      </head>
      <body className="antialiased bg-background text-foreground">
        <SiteHeader stores={ebayIsLive() ? ["amazon", "aliexpress", "ebay"] : ["amazon", "aliexpress"]} />
        <main id="main" className="pb-20 lg:pb-0">
          {children}
        </main>
        <SiteFooter />
        <Toaster />
      </body>
    </html>
  );
}
