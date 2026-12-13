import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ALG-BOOKS | نظام إدارة وتقسيم وطباعة المذكرات والكتب",
  description: "نظام ALG-BOOKS لإدارة وتقسيم وطباعة المذكرات والكتب - م/ وائل الجمال",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body style={{ fontFamily: "'Cairo', sans-serif" }}>{children}</body>
    </html>
  );
}
