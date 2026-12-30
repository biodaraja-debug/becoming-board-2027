import type { Metadata, Viewport } from "next";
import {
  Caveat,
  Lobster,
  Pacifico,
  Playfair_Display,
  Poppins,
  Quicksand,
  Righteous,
} from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// Fonts are downloaded when the site is built and served from this site, so Google sees no visits.
const quicksand = Quicksand({ subsets: ["latin"], variable: "--f-quicksand" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600"], variable: "--f-poppins" });
const pacifico = Pacifico({ subsets: ["latin"], weight: "400", variable: "--f-pacifico" });
const righteous = Righteous({ subsets: ["latin"], weight: "400", variable: "--f-righteous" });
const lobster = Lobster({ subsets: ["latin"], weight: "400", variable: "--f-lobster", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", preload: false });
const caveat = Caveat({ subsets: ["latin"], variable: "--f-caveat", preload: false });
const fonts = [quicksand, poppins, pacifico, righteous, lobster, playfair, caveat]
  .map((f) => f.variable)
  .join(" ");

export const metadata: Metadata = {
  title: "The 2027 Becoming Board",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF9F0",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // Every page is made fresh, which the security policy needs.
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
