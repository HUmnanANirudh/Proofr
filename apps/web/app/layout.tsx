import type { Metadata } from "next";
import { Hedvig_Letters_Serif, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { SafeModeBanner } from "@/components/layout/safe-mode-banner";

const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const hedvig = Hedvig_Letters_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-hedvig",
});

export const metadata: Metadata = {
  title: "Coldmail",
  description: "Warm outreach to Indian startup founders",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrument.variable} ${hedvig.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <SafeModeBanner />
        {children}
      </body>
    </html>
  );
}
