import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";

const galmuri = localFont({
  src: "./fonts/Galmuri14.woff2",
  display: "swap",
  variable: "--font-galmuri-local",
  weight: "400",
});

export const metadata: Metadata = {
  title: "Routine Log",
  description: "오늘의 루틴을 기록하는 작은 다이어리",
  applicationName: "Routine Log",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Routine Log", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#BCE3FA",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className={galmuri.variable}>
        <ServiceWorker />
        {children}
      </body>
    </html>
  );
}
