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
export const SITE_TITLE = '나사픽 · 나라사랑카드 혜택 찾기';
export const SITE_DESCRIPTION =
  '신한·하나·IBK 나라사랑카드 혜택을 한 번에 찾고 비교해요. 지난달 실적 조건과 군 급여 우대까지 쉽게 확인할 수 있어요.';
