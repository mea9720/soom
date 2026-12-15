import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: "سوم SOOM | منصة شراء السيارات والمزادات الحية الأولى في سوريا 🇸🇾",
  description:
    "منصة سووم للسيارات المعتمدة في سوريا - تصفح آلاف السيارات للبيع المباشر من المعارض الموثقة، وشارك في المزادات الحية بكل ثقة وبأفضل الأسعار.",
  keywords: [
    "سيارات للبيع في سوريا",
    "مزاد سيارات سوريا",
    "سوق السيارات السوري",
    "سووم",
    "معارض السيارات دمشق",
    "شراء سيارات بالتقسيط سوريا"
  ],
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary selection:text-background font-sans">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
