import type { Metadata, Viewport } from "next";
import { AlertsRunner } from "@/components/AlertsRunner";
import "./globals.css";

export const metadata: Metadata = {
  title: "BEYONDtheVEIL",
  description: "Your chart, today's sky, and the energy of the day.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#070d1a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body>{children}<AlertsRunner /></body>
    </html>
  );
}
