import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, IBM_Plex_Mono, Jost } from "next/font/google";
import "./globals.css";
import { site } from "@/config/site";
import { auth } from "@/auth";
import { MotionProvider } from "@/components/motion";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { DeliverySettingsProvider } from "@/components/providers/DeliverySettingsProvider";
import { getSiteSettings } from "@/services/settings.service";
import { getCategoryTreeForNav } from "@/services/category.service";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { StoreAdminBar } from "@/components/layout/StoreAdminBar";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { MarketingPopup } from "@/components/layout/MarketingPopup";
import { CartDrawer } from "@/features/cart";

// Editorial type system — see src/config/theme.ts for how the utilities map to these.
const display = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const body = Jost({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings().catch(() => null);
  const storeName = settings?.branding?.storeName || site.name;
  const titleDefault = settings?.seo?.titleSuffix || `${site.name} — ${site.tagline}`;
  const description = settings?.seo?.defaultDescription || site.description;
  const keywords = settings?.seo?.keywords
    ? settings.seo.keywords.split(",").map((k) => k.trim()).filter(Boolean)
    : [
        "personalized gifts",
        "custom photo lamp",
        "engraved gifts India",
        "handcrafted keepsakes",
        "photo frame gift",
        "WrapUrs",
      ];
  const ogImage = settings?.seo?.ogImageUrl;
  const favicon = settings?.branding?.faviconUrl;

  return {
    metadataBase: new URL(site.url),
    title: {
      default: titleDefault,
      template: `%s | ${storeName}`,
    },
    description,
    keywords,
    ...(favicon ? { icons: { icon: favicon, apple: favicon } } : {}),
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: storeName,
      title: titleDefault,
      description,
      url: site.url,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: titleDefault,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    robots: { index: true, follow: true },
  };
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const viewport: Viewport = {
  themeColor: "#B96CB4",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, navCategories, session] = await Promise.all([
    getSiteSettings(),
    getCategoryTreeForNav(),
    auth().catch(() => null),
  ]);
  const isAdmin = session?.user?.role === "ADMIN";
  const { theme, announcement } = settings;

  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      style={{
        "--color-brand": /^#[0-9a-f]{6}$/i.test(theme.brandColor) ? theme.brandColor : "#B96CB4",
        "--color-brand-dark": /^#[0-9a-f]{6}$/i.test(theme.brandDarkColor) ? theme.brandDarkColor : "#854880",
        "--color-surface": /^#[0-9a-f]{6}$/i.test(theme.surfaceBg) ? theme.surfaceBg : "#FCF6FC",
        "--color-section": /^#[0-9a-f]{6}$/i.test(theme.sectionBg) ? theme.sectionBg : "#F7EAF6",
      } as React.CSSProperties}
    >
      <body>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <AuthProvider>
          <DeliverySettingsProvider
            delivery={settings.delivery}
            giftWrap={settings.giftWrap}
            whatsapp={settings.contact.whatsapp}
          >
            <MotionProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[14px] focus:bg-brand focus:px-4 focus:py-2 focus:font-mono uppercase tracking-[0.12em] focus:text-white"
              >
                Skip to content
              </a>
              <SiteHeader announcement={announcement} categories={navCategories} />
              <main id="main" className="overflow-x-clip">{children}</main>
              <SiteFooter />
              <WhatsAppButton />
              <MarketingPopup marketing={settings.marketing} />
              {isAdmin ? <StoreAdminBar /> : null}
              <CartDrawer />
            </MotionProvider>
          </DeliverySettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
