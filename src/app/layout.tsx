import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/shared/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: "BolKhata — Voice Kirana Calculator & Udhaar Khata",
  description: "Voice-first kirana counter calculator and udhaar credit ledger.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BolKhata",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-100 text-slate-900">
        <ServiceWorkerRegister />
        <div className="mx-auto min-h-dvh w-full max-w-md bg-white shadow-sm flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
