import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Road To IABA East Java Chapter",
  description: "Manajemen peserta, undangan, dan kehadiran Road To IABA.",
  icons: {
    icon: "/Logo%20IABA.jpeg",
    shortcut: "/Logo%20IABA.jpeg",
    apple: "/Logo%20IABA.jpeg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">
        <Providers>
          <Suspense fallback={<div className="min-h-screen bg-[#f3f6fc]" />}>
            {children}
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
