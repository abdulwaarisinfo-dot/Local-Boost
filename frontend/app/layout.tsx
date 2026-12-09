import type { Metadata } from "next";
import { Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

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
  title: "Local Boost",
  description: "Improve your Google Maps presence",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={urduFont.variable}>
      <body>{children}</body>
    </html>
  );
}
