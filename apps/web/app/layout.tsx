import type { Metadata } from "next";
import "./globals.css";
import { SafeModeBanner } from "@/components/safe-mode-banner";

export const metadata: Metadata = {
  title: "Coldmail",
  description: "Warm outreach to Indian startup founders",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <SafeModeBanner />
        {children}
      </body>
    </html>
  );
}
