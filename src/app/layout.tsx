import { Suspense } from "react";
import WebChoice from "./WebChoice";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./tokens.css";
import "./globals.css";
import "./immocalc.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  verification: { google: "TqhrbhR5DOlnyVolo9QclC0ogmExMmgWzNQ6-qhQ-ec" },
  title: "ImmoCalc | Immobilienanalyse",
  description: "Eigenständige App für Immobilienkalkulation, Deal-Analyse und Wertermittlung.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ImmoCalc",
  },
  icons: {
    icon: "/brand/favicon.png",
    shortcut: "/brand/favicon.ico",
    apple: "/brand/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Browser-Leiste: Hex nötig, entspricht --ic-bg hell/dunkel.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f6f7' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={inter.variable}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
        {process.env.MARKETING_MONKEY_SITE_TOKEN ? <Suspense fallback={null}><WebChoice /></Suspense> : null}
      </body>
    </html>
  );
}
