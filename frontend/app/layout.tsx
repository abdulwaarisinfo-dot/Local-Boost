import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Noto_Nastaliq_Urdu } from "next/font/google";
import { BRAND_NAME, BRAND_DESCRIPTION } from "@/lib/constants";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Self-hosted via next/font/google (downloaded at build time, served from
// this domain). System fonts are the fallback for environments where the
// download is unavailable.
const urduFont = Noto_Nastaliq_Urdu({
  weight: ["400"],
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-urdu",
  fallback: ["Jameel Noori Nastaleeq", "Alvi Nastaleeq", "serif"],
});

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: BRAND_DESCRIPTION,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${urduFont.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
