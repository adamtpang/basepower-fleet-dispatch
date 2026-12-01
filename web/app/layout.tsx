import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const IMAGE = "https://megawatt.fun/og.png?v=1";
export const metadata: Metadata = {
  metadataBase: new URL("https://megawatt.fun"),
  title: { default: "megawatt.fun: five things that slow down a home battery company", template: "%s · megawatt.fun" },
  description: "Five working tools, built from public data, for five things that slow a home battery company like Base Power down. Independent. Built by Adam Pang.",
  openGraph: { siteName: "megawatt.fun", type: "website", images: [{ url: IMAGE, width: 1200, height: 630, alt: "megawatt.fun by Adam Pang." }] },
  twitter: { card: "summary_large_image", images: [IMAGE] },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-muted/40 font-sans text-foreground">{children}</body>
    </html>
  );
}
