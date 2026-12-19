import { hero } from "@/config/content";
import { shopHero, shopSupportCta } from "@/config/catalog";
import { colors } from "@/config/theme";
import { site } from "@/config/site";
import {
  DEFAULT_DELIVERY_SETTINGS,
  type DeliverySettings,
} from "@/lib/delivery";
import {
  DEFAULT_GIFT_WRAP_SETTINGS,
  type GiftWrapSettings,
} from "@/lib/gift-wrap";

export type HeroBannerSize = "auto" | "compact" | "standard" | "tall" | "custom";
export type HeroTransitionEffect = "slide" | "fade" | "zoom" | "flip" | "ken-burns";

export type HeroSlide = {
  imageUrl: string;
  mobileImageUrl?: string;
  href: string;
  ctaLabel?: string;
};

export type AboutPillar = {
  icon: string;
  title: string;
  description: string;
};

export type HomepageVideoItem = {
  id: string;
  videoUrl: string;
  href: string;
  title: string;
  badge?: string;
};

export type RelationshipItem = {
  id: string;
  label: string;
  imageUrl: string;
  href: string;
};

export type HomeSectionKey =
  | "hero"
  | "categories"
  | "trending"
  | "videos"
  | "howItWorks"
  | "testimonials"
  | "trustBadges";

export type TrendingAnimationStyle = "grid" | "marquee" | "carousel" | "spotlight";

export type HomeSectionItem = {
  key: HomeSectionKey;
  label: string;
  enabled: boolean;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type SiteSettings = {
  theme: {
    brandColor: string;
    brandDarkColor: string;
    surfaceBg: string;
    sectionBg: string;
    fontPreset?: "playfair-inter" | "cormorant-dm" | "poppins-clean";
    buttonRadius?: "pill" | "rounded" | "square";
  };
  branding: {
    storeName: string;
    tagline: string;
    logoUrl: string;
    faviconUrl: string;
  };
  footer: {
    bio: string;
    address: string;
    instagramUrl: string;
    facebookUrl: string;
    youtubeUrl: string;
    showNewsletter: boolean;
  };
  homeLayout: {
    sections: HomeSectionItem[];
    trendingTitle: string;
    trendingHighlight: string;
    trendingAnimation?: TrendingAnimationStyle;
  };
  seo: {
    titleSuffix: string;
    defaultDescription: string;
    keywords: string;
    ogImageUrl: string;
  };
  marketing: {
    popupEnabled: boolean;
    popupTitle: string;
    popupBody: string;
    popupCouponCode: string;
    popupCtaLabel: string;
    popupCtaHref: string;
    popupImageUrl: string;
  };
  maintenance: {
    enabled: boolean;
    headline: string;
    message: string;
    returnNote: string;
  };
  policies: {
    privacyBody: string;
    shippingBody: string;
    termsBody: string;
    refundBody: string;
  };
  faq: {
    title: string;
    items: FaqItem[];
  };
  notifications: {
    emailOrderPlaced: boolean;
    emailOrderShipped: boolean;
    emailOrderDelivered: boolean;
    whatsappTemplate: string;
  };
  hero: {
    title: string;
    highlight: string;
    subtitle: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    imageUrl: string;
    images: string[];
    slides: HeroSlide[];
    bannerSize?: HeroBannerSize;
    desktopHeightPx?: number;
    mobileHeightPx?: number;
    imageFit?: "cover" | "contain";
    transitionEffect?: HeroTransitionEffect;
    autoPlaySeconds?: number;
  };
  announcement: {
    enabled: boolean;
    text: string;
    link: string;
  };
  contact: {
    whatsapp: string;
    email: string;
    hours: string;
  };
  shopPage: {
    title: string;
    highlight: string;
    subtitle: string;
    image: string;
    imageBadge: string;
    stat1: string;
    stat2: string;
    supportTitle: string;
    supportSubtitle: string;
    supportCtaLabel: string;
  };
  aboutPage: {
    eyebrow: string;
    title: string;
    highlight: string;
    subtitle: string;
    heroImage: string;
    imageBadge: string;
    storyHeading: string;
    storyParagraphs: string[];
    pillars: AboutPillar[];
    ctaLabel: string;
    ctaHref: string;
  };
  videoSection: {
    enabled: boolean;
    title: string;
    highlight: string;
    subtitle: string;
    hideHowItWorks: boolean;
    items: HomepageVideoItem[];
  };
  relationshipSection: {
    enabled: boolean;
    title: string;
    highlight: string;
    items: RelationshipItem[];
  };
  delivery: DeliverySettings;
  giftWrap: GiftWrapSettings;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  theme: {
    brandColor: colors.brand,
    brandDarkColor: colors.brandDark,
    surfaceBg: colors.surfaceBg,
    sectionBg: colors.sectionBg,
    fontPreset: "playfair-inter",
    buttonRadius: "pill",
  },
  branding: {
    storeName: site.name,
    tagline: site.tagline,
    logoUrl: "",
    faviconUrl: "",
  },
  footer: {
    bio: "Handcrafted personalized photo frames, glowing memory lamps, and bespoke hampers crafted uniquely for your loved ones.",
    address: "Studio WrapUrs, India",
    instagramUrl: "",
    facebookUrl: "",
    youtubeUrl: "",
    showNewsletter: true,
  },
  homeLayout: {
    sections: [
      { key: "hero", label: "Hero Banner Carousel", enabled: true },
      { key: "trending", label: "Trending Keepsakes", enabled: true },
      { key: "categories", label: "Bespoke Categories", enabled: true },
      { key: "videos", label: "Shoppable Video Reels", enabled: true },
      { key: "howItWorks", label: "How It Works", enabled: true },
      { key: "testimonials", label: "Customer Testimonials", enabled: true },
      { key: "trustBadges", label: "Trust & Guarantee Badges", enabled: true },
    ],
    trendingTitle: "Trending Keepsakes",
    trendingHighlight: "Keepsakes",
    trendingAnimation: "marquee",
  },
  seo: {
    titleSuffix: "WrapUrs — Personalized Gifts & Keepsakes",
    defaultDescription:
      "Handcrafted personalized photo lamps, engraved jewelry, memory frames, and bespoke gift hampers delivered across India.",
    keywords: "personalized gifts, photo lamp, custom gift hamper, wrapurs",
    ogImageUrl: "",
  },
  marketing: {
    popupEnabled: false,
    popupTitle: "Welcome to WrapUrs ✨",
    popupBody: "Enjoy flat ₹100 off your first personalized keepsake order.",
    popupCouponCode: "WRAP10",
    popupCtaLabel: "Shop Personalized Gifts",
    popupCtaHref: "/shop",
    popupImageUrl: "",
  },
  maintenance: {
    enabled: false,
    headline: "We're Crafting Something Special",
    message: "Our storefront is briefly undergoing scheduled updates. We'll be right back!",
    returnNote: "Need urgent order help? Reach us on WhatsApp.",
  },
  policies: {
    privacyBody:
      "We respect your privacy. Customer photos, messages, and contact details are used solely to craft and deliver your personalized keepsake.",
    shippingBody:
      "All personalized gifts are handcrafted to order and dispatched within 2–4 business days. Standard delivery across India takes 3–7 business days.",
    termsBody:
      "By placing an order on WrapUrs, you confirm that uploaded photos and custom text do not infringe third-party rights.",
    refundBody:
      "Because each item is custom-crafted to order, cancellations are accepted within 12 hours of ordering. Damaged or defective items are replaced free of charge.",
  },
  faq: {
    title: "Frequently Asked Questions",
    items: [
      {
        question: "How long does personalization & delivery take?",
        answer:
          "Most keepsakes are handcrafted within 2–3 business days and delivered across India in 3–6 business days.",
      },
      {
        question: "Can I preview or change my photo after ordering?",
        answer:
          "Yes! Contact us on WhatsApp with your Order Number within 6 hours of placing the order and our design team will assist.",
      },
      {
        question: "Do you include a gift message and hide the invoice price?",
        answer:
          "Yes, you can enable Gift Wrap and add a handwritten gift message right on the product page or cart.",
      },
    ],
  },
  notifications: {
    emailOrderPlaced: true,
    emailOrderShipped: true,
    emailOrderDelivered: true,
    whatsappTemplate:
      "Hi {{name}}, your WrapUrs order #{{orderNumber}} has been {{status}}! Track here: {{trackingUrl}}",
  },
  hero: {
    title: hero.title,
    highlight: hero.highlight,
    subtitle: hero.subtitle,
    primaryCtaLabel: hero.primaryCta.label,
    primaryCtaHref: hero.primaryCta.href,
    secondaryCtaLabel: hero.secondaryCta.label,
    secondaryCtaHref: hero.secondaryCta.href,
    imageUrl: hero.image,
    images: [hero.image],
    slides: [{ imageUrl: hero.image, href: hero.primaryCta.href || "/shop" }],
    bannerSize: "auto",
    desktopHeightPx: 480,
    mobileHeightPx: 240,
    imageFit: "cover",
    transitionEffect: "slide",
    autoPlaySeconds: 4.5,
  },
  announcement: {
    enabled: true,
    text: "✨ Handcrafted Personalized Gifts · Free Delivery Across India on Orders of ₹999 or More",
    link: "/shop",
  },
  contact: {
    whatsapp: site.contact.whatsapp,
    email: site.contact.email,
    hours: site.contact.hours,
  },
  shopPage: {
    title: shopHero.title,
    highlight: shopHero.highlight,
    subtitle: shopHero.subtitle,
    image: shopHero.image,
    imageBadge: shopHero.imageBadge,
    stat1: shopHero.stats[0]?.label ?? "100% Handcrafted",
    stat2: shopHero.stats[1]?.label ?? "Custom Engraved",
    supportTitle: shopSupportCta.title,
    supportSubtitle: shopSupportCta.subtitle,
    supportCtaLabel: shopSupportCta.cta,
  },
  aboutPage: {
    eyebrow: "Our Story",
    title: "Handcrafted With Heart",
    highlight: "Heart",
    subtitle:
      "WrapUrs turns your favourite photos, names, songs and memories into bespoke handcrafted keepsakes made to last.",
    heroImage: "/images/shop/hero.jpg",
    imageBadge: "Crafted in Mumbai",
    storyHeading: "Every gift carries a personal story",
    storyParagraphs: [
      "What started as a small boutique studio helping people turn everyday memories into meaningful gifts has grown into WrapUrs — a handcrafted personalization atelier trusted across India.",
      "From laser-etched photo lamps and custom name jewellery to multi-photo keepsake albums and musical plaques, every piece is reviewed manually by our makers before crafting and packed gift-ready.",
    ],
    pillars: [
      {
        icon: "volunteer_activism",
        title: "Handcrafted to Order",
        description: "Every keepsake is engraved, assembled and finished individually — never mass-produced.",
      },
      {
        icon: "visibility",
        title: "Reviewed Before Crafting",
        description: "Our design team manually checks every photo crop, name spelling and layout note.",
      },
      {
        icon: "featured_seasonal_and_gifts",
        title: "Gift-Ready Packaging",
        description: "Delivered in protective keepsake boxes across India, ready to surprise someone special.",
      },
    ],
    ctaLabel: "Explore the Shop",
    ctaHref: "/shop",
  },
  videoSection: {
    enabled: true,
    title: "Watch Keepsakes In Action",
    highlight: "Action",
    subtitle: "Tap any product reel to customize & order yours",
    hideHowItWorks: false,
    items: [],
  },
  relationshipSection: {
    enabled: true,
    title: "For Relationship",
    highlight: "Relationship",
    items: [
      { id: "rel-mother", label: "Mother", imageUrl: "", href: "/shop?tag=mother" },
      { id: "rel-father", label: "Father", imageUrl: "", href: "/shop?tag=father" },
      { id: "rel-husband", label: "Husband", imageUrl: "", href: "/shop?tag=husband" },
      { id: "rel-wife", label: "Wife", imageUrl: "", href: "/shop?tag=wife" },
      { id: "rel-sister", label: "Sister", imageUrl: "", href: "/shop?tag=sister" },
      { id: "rel-brother", label: "Brother", imageUrl: "", href: "/shop?tag=brother" },
      { id: "rel-couple", label: "Couple", imageUrl: "", href: "/shop?tag=couple" },
      { id: "rel-boyfriend", label: "Boyfriend", imageUrl: "", href: "/shop?tag=boyfriend" },
      { id: "rel-girlfriend", label: "Girlfriend", imageUrl: "", href: "/shop?tag=girlfriend" },
      { id: "rel-friend", label: "Friend", imageUrl: "", href: "/shop?tag=friend" },
    ],
  },
  delivery: DEFAULT_DELIVERY_SETTINGS,
  giftWrap: DEFAULT_GIFT_WRAP_SETTINGS,
};
