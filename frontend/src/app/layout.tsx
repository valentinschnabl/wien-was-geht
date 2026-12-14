import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
// Font Awesome bundled from npm instead of the cdnjs CDN (no third-party request)
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./leaflet.css";
import "./globals.css";
import { serializeJsonLd } from "@/lib/json-ld";

// Self-hosted at build time by next/font: visitors' browsers never contact Google (GDPR)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.wienwasgeht.at";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Events heute in Wien — Veranstaltungen & Live-Karte | WienWasGeht",
    template: "%s | WienWasGeht",
  },
  description:
    "Was geht heute in Wien? Finde tagesaktuelle Events, Konzerte, Club-Partys, Theater, Ausstellungen & Kultur-Highlights auf der interaktiven Live-Wien-Karte. Discover the best Vienna events today & tonight.",
  authors: [{ name: "WienWasGeht", url: "mailto:simplyycoding@gmail.com" }],
  creator: "WienWasGeht",
  publisher: "WienWasGeht",
  applicationName: "WienWasGeht",
  category: "events",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "de-AT": "/",
      "en-US": "/?lang=en",
      "x-default": "/",
    },
  },
  openGraph: {
    title: "Events heute in Wien — Veranstaltungen & Live-Karte | WienWasGeht",
    description:
      "Was geht heute in Wien? Entdecke tagesaktuelle Events, Live-Konzerte, Nightlife & Kultur auf der interaktiven Karte von Wien. Vienna events today & tonight.",
    url: siteUrl,
    siteName: "WienWasGeht",
    locale: "de_AT",
    type: "website",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "WienWasGeht — Interaktive Live-Event-Karte für Wien",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Events heute in Wien — Veranstaltungen & Live-Karte | WienWasGeht",
    description:
      "Tagesaktuelle Veranstaltungen, Club-Nächte, Konzerte und Kultur-Highlights in Wien auf der Live-Karte. What's on in Vienna today.",
    images: [`${siteUrl}/og-image.png`],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Schema.org Structured Data (WebSite + WebApplication)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        "url": siteUrl,
        "name": "WienWasGeht",
        "description": "Tagesaktuelle Events und Veranstaltungen in Wien auf einer interaktiven Live-Karte.",
        "inLanguage": ["de-AT", "en-US"],
      },
      {
        "@type": "WebApplication",
        "@id": `${siteUrl}/#app`,
        "name": "WienWasGeht — Wiener Event-Live-Karte",
        "url": siteUrl,
        "applicationCategory": "LifestyleApplication",
        "operatingSystem": "All",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "EUR",
        },
        "about": {
          "@type": "Thing",
          "name": "Events in Wien heute",
          "description": "Echtzeit-Veranstaltungskalender für Musik, Kultur, Nightlife, Konzerte und Sport in Wien.",
        },
      },
    ],
  };

  return (
    <html lang="de" className={inter.variable}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="icon" type="image/png" sizes="48x48" href="/icon-48x48.png" />
        <link rel="icon" type="image/png" sizes="96x96" href="/icon-96x96.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192x192.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      </head>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
