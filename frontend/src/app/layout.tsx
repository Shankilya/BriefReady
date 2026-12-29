import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
});

export const metadata: Metadata = {
  title: "BriefReady — Evidence-Verified Project Briefs",
  description:
    "Convert vague client project requests into structured, editable, evidence-verified project briefs without turning assumptions into requirements.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="font-sans bg-[#F7F8FA] text-[#111827] min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
