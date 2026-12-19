import type { Metadata } from "next";
import { Barlow_Condensed, Barlow_Semi_Condensed, Birthstone, Orelega_One, Source_Sans_3 } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import type { ReactNode } from "react";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  weight: ["400", "600"],
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  weight: ["700", "800"],
  subsets: ["latin"],
  display: "swap",
});

const birthstone = Birthstone({
  variable: "--font-birthstone",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const barlowSemiCondensed = Barlow_Semi_Condensed({
  variable: "--font-barlow-semi-condensed",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const orelegaOne = Orelega_One({
  variable: "--font-orelega-one",
  weight: "400",
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const fineday = localFont({
  src: "./fonts/Fineday-StyleOne.ttf",
  variable: "--font-fineday",
  weight: "400",
  preload: false,
});

const meLy = localFont({
  src: "./fonts/CDAMeLyDisplay-Bold.woff2",
  variable: "--font-me-ly",
  weight: "700",
  preload: false,
});

const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "El Solar Timbero | Cuban Music, Dance & Community | Weekly Socials on Monday @ Guantanamera NYC",
    template: "%s | El Solar Timbero",
  },

  description:
    "El Solar Timbero brings Cuban music, dance, and community together in New York City. We host weekly dance socials every Monday @ Guantanamera NYC. " +
    "Discover upcoming events featuring timba, son, rumba, reparto, y lo mejor de la música cubana!",

  openGraph: {
    title: "El Solar Timbero",
    description: "Cuban music, dance, and community in New York City. Timba, son, rumba, y lo mejor de la música cubana. " + "Hosting weekly dance socials every Monday @ Guantanamera NYC",
    type: "website",
    locale: "en_US",
    siteName: "El Solar Timbero",
  },

  twitter: {
    card: "summary_large_image",
    title: "El Solar Timbero",
    description: "Cuban music, dance, and community in New York City. Hosting dance socials every Monday @ Guantanamera NYC.",
  },
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${sourceSans.variable} ${birthstone.variable} ${barlowCondensed.variable} ${barlowSemiCondensed.variable} ${orelegaOne.variable} ${fineday.variable} ${meLy.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
