import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Figtree, Playfair_Display } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// Fonts are downloaded when the site is built and served from this site, so Google sees no visits.
const bodoni = Bodoni_Moda({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--f-bodoni" });
const playfair = Playfair_Display({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-playfair" });
const figtree = Figtree({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-figtree" });
const fonts = [bodoni, playfair, figtree].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: "The 2027 Becoming Board",
  appleWebApp: { capable: true, title: "Becoming", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FDFAF6",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // Every page is made fresh, which the security policy needs.
  return (
    <html lang="en" className={fonts}>
      <body>{children}</body>
    </html>
  );
}
