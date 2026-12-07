import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { SafeModeBanner } from "@/components/layout/safe-mode-banner";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "Coldmail",
  description: "Warm outreach to Indian startup founders",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="min-h-screen font-sans antialiased">
        <SafeModeBanner />
        {children}
      </body>
    </html>
  );
}
