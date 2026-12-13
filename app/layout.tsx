import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { MobileLayout } from '@/components/layout/MobileLayout';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: '혜택모아 · 나라사랑카드 혜택 통합 검색',
  description: '신한, 하나, IBK 나라사랑카드 혜택 통합 검색 및 전월실적 구간별 맞춤 비교',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F1F4F9] font-sans text-slate-900">
        <MobileLayout>{children}</MobileLayout>
      </body>
    </html>
  );
}
