import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";

export const metadata: Metadata = {
  title: "Routine Log",
  description: "영상으로 기록하는 나만의 루틴",
  applicationName: "Routine Log",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Routine Log", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>
        <ServiceWorker />
        {children}
      </body>
    </html>
  );
}
