import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileTabBar } from "@/components/mobile-tab-bar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "StreamStar — Movies & Series, live",
    template: "%s · StreamStar",
  },
  description:
    "Stream live movie and series channels from India and around the world. Free, no signup, built on the open iptv-org API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} dark`}>
      <body className="bg-ink pb-[62px] text-[#f4f5f7] antialiased md:pb-0">
        <SiteHeader />
        <main className="min-h-[70vh]">{children}</main>
        <SiteFooter />
        <MobileTabBar />
      </body>
    </html>
  );
}
