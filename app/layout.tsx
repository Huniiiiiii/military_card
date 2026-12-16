import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { MobileLayout } from '@/components/layout/MobileLayout';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { Analytics } from '@vercel/analytics/next';
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from '@/lib/site-config';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

function extractVerificationToken(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const contentMatch = trimmed.match(/content=["']([^"']+)["']/i);
  return (contentMatch ? contentMatch[1] : trimmed).trim() || undefined;
}

const siteUrl = getSiteUrl();
const googleVerification = extractVerificationToken(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION);
const naverVerification = extractVerificationToken(process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION);

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4F46E5',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    '나사픽',
    '나라사랑카드',
    '나라사랑카드 혜택',
    '나라사랑카드 비교',
    '신한 나라사랑카드',
    '하나 나라사랑카드',
    'IBK 나라사랑카드',
    '기업은행 나라사랑카드',
    '군인 카드 혜택',
    'PX 할인',
    '군마트 캐시백',
    '군급여 우대',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/nasapick-icon.png',
    shortcut: '/nasapick-icon.png',
    apple: '/nasapick-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: siteUrl,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/nasapick-og.png',
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/nasapick-og.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    ...(googleVerification ? { google: googleVerification } : {}),
    ...(naverVerification
      ? {
          other: {
            'naver-site-verification': naverVerification,
          },
        }
      : {}),
  },
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  alternateName: SITE_TITLE,
  url: siteUrl,
  description: SITE_DESCRIPTION,
  inLanguage: 'ko-KR',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F1F4F9] font-sans text-slate-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <GoogleAnalytics />
        <Analytics />
        <MobileLayout>{children}</MobileLayout>
      </body>
    </html>
  );
}
