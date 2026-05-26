import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { SyncIndicator } from "@/components/layout/SyncIndicator";
import { PWARegister } from "@/components/layout/PWARegister";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Cricket Tournament Manager",
  description: "Live cricket tournament scoring and management system",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Cricket TM" },
};

export const viewport: Viewport = {
  themeColor: "#1e3a5f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="font-sans bg-slate-50 text-slate-900 min-h-screen">
        <PWARegister />
        <SyncIndicator />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
