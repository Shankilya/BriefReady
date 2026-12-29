import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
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
    <html lang="en" className={inter.variable}>
      <body className="font-sans min-h-screen antialiased">{children}</body>
    </html>
  );
}
