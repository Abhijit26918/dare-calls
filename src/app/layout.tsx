import type { Metadata, Viewport } from "next";
import { Baloo_2, Bricolage_Grotesque, Geist_Mono } from "next/font/google";
import { siteUrl } from "@/lib/config";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700", "800"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Dare Calls · the calls everyone dreads, now with AI",
  description:
    "Convince Papa for your love marriage. Ask your boss for a raise. Survive a ruthless interview. Real voice calls with AI characters, and a scorecard to share.",
  openGraph: {
    title: "Dare Calls",
    description: "The calls everyone dreads, now with AI. Can you convince Papa?",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff4dc",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${bricolage.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-hidden">{children}</body>
    </html>
  );
}
