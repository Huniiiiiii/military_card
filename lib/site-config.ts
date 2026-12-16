/**
 * 사이트 기본 URL 해석 (Vercel 프로덕션/프리뷰 도메인 및 커스텀 도메인 자동 대응)
 */
function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getSiteUrl(): string {
  const customUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (customUrl && !customUrl.includes('your-domain')) {
    return normalizeBaseUrl(customUrl);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return normalizeBaseUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  }
  if (process.env.VERCEL_URL) {
    return normalizeBaseUrl(process.env.VERCEL_URL);
  }
  return 'http://localhost:3000';
}

export const SITE_NAME = '나사픽';
export const SITE_TITLE = '나사픽 · 여기 나라사랑카드 되나? 혜택 바로 찾기';
export const SITE_DESCRIPTION =
  '결제 전 "여기 나라사랑카드 되나?" 궁금할 때. 가게 이름만 검색하면 신한·하나·IBK 중 가장 큰 혜택을 바로 찾아드려요.';
