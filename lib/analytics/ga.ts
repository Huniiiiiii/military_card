'use client';

export const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_ID || '').trim();

export function isGAEnabled(): boolean {
  return (
    GA_MEASUREMENT_ID.length > 0 &&
    !GA_MEASUREMENT_ID.includes('XXXXXXXX') &&
    GA_MEASUREMENT_ID.startsWith('G-')
  );
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackPageView(url: string): void {
  if (typeof window === 'undefined' || !isGAEnabled() || typeof window.gtag !== 'function') {
    return;
  }
  window.gtag('event', 'page_view', {
    page_path: url,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined' || !isGAEnabled() || typeof window.gtag !== 'function') {
    return;
  }

  const cleanedParams: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        cleanedParams[key] = value;
      }
    }
  }

  window.gtag('event', eventName, cleanedParams);
}

// ------------------------------------------------------------------
// 나사픽 도메인 전용 GA4 이벤트 헬퍼
// ------------------------------------------------------------------

export function trackSearch(params: {
  searchTerm: string;
  resultsCount: number;
  bankFilter: string;
  categoryFilter: string;
  ownedOnly: boolean;
  salaryTransferOnly: boolean;
  usedAi?: boolean;
}): void {
  trackEvent('search', {
    search_term: params.searchTerm,
    results_count: params.resultsCount,
    bank_filter: params.bankFilter,
    category_filter: params.categoryFilter,
    owned_only: params.ownedOnly,
    salary_transfer_only: params.salaryTransferOnly,
    used_ai: Boolean(params.usedAi),
  });
}

export function trackQuickCategory(category: string, label: string): void {
  trackEvent('select_quick_category', {
    category,
    label,
  });
}

export function trackPopularKeyword(rank: number, keyword: string, query: string): void {
  trackEvent('select_popular_keyword', {
    rank,
    keyword,
    query,
  });
}

export function trackRecentSearch(searchTerm: string): void {
  trackEvent('select_recent_search', {
    search_term: searchTerm,
  });
}

export function trackFilterChange(
  filterType: 'bank' | 'category' | 'owned_only' | 'salary_transfer_only',
  filterValue: string | boolean
): void {
  trackEvent('apply_filter', {
    filter_type: filterType,
    filter_value: String(filterValue),
  });
}

export function trackBenefitDetailView(params: {
  benefitId: string;
  benefitTitle: string;
  bankName: string;
  isMySalaryBank: boolean;
  source: 'search' | 'favorites';
}): void {
  trackEvent('view_benefit_detail', {
    benefit_id: params.benefitId,
    benefit_title: params.benefitTitle,
    bank_name: params.bankName,
    is_my_salary_bank: params.isMySalaryBank,
    source: params.source,
  });
}

export function trackFavoriteToggle(params: {
  action: 'add' | 'remove';
  benefitId: string;
  benefitTitle?: string;
  bankName?: string;
  source: 'search' | 'favorites';
}): void {
  trackEvent('toggle_favorite', {
    action: params.action,
    benefit_id: params.benefitId,
    benefit_title: params.benefitTitle,
    bank_name: params.bankName,
    source: params.source,
  });
}

export function trackProfileUpdate(params: {
  ownedCardIds: string[];
  primaryCardId?: string | null;
  salaryBank: string | null;
  militaryBranch: string | null;
  hasEnlistmentDate: boolean;
}): void {
  trackEvent('update_profile', {
    owned_card_count: params.ownedCardIds.length,
    owned_cards: params.ownedCardIds.join(',') || 'none',
    primary_card_id: params.primaryCardId || 'none',
    salary_bank: params.salaryBank || 'none',
    military_branch: params.militaryBranch || 'none',
    has_enlistment_date: params.hasEnlistmentDate,
  });
}
