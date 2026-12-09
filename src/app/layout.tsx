import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans, Mukta } from "next/font/google";
import "./globals.css";

const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"], adjustFontFallback: false });
const body = DM_Sans({ variable: "--font-body", subsets: ["latin"], adjustFontFallback: false });
/** Per-glyph fallback for ₹ (U+20B9): its devanagari subset carries the rupee sign. */
const rupee = Mukta({ variable: "--font-rupee", subsets: ["devanagari"], weight: ["400", "600", "700"], preload: false });

export const metadata: Metadata = {
  title: "Agent Trio · AI event planner",
  description: "Three AI agents plan your event's schedule, budget and checklist. One of them checks every number and sends mistakes back.",
};

export const viewport: Viewport = { themeColor: "#15121a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${rupee.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
