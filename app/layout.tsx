// app/layout.tsx
import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from 'sonner' // 👈 IMPORT THIS

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Al-Adab Group of Schools", template: "%s | Al-Adab" },
  description: "Western education and Islamic upbringing under one roof. Al-Adab Group of Schools, Ibadan.",
  
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${display.variable} font-sans antialiased`}>
        {children}
        {/* 👇 ADD THIS COMPONENT HERE */}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}