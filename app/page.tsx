'use client';

import React, { useState, useEffect, useTransition, useMemo, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Benefit, BankName, CardRule, SearchFilterState } from '@/types';
import { getBenefitRepository } from '@/lib/repositories';
import { parseBankQuery, getLocalExpandedKeywords } from '@/lib/repositories/benefit-search-helper';
import { getCardBankById } from '@/lib/benefit-calculator';
import { useUserProfile } from '@/lib/storage/profile-storage';
import { useRecentSearches, useFavoriteBenefits } from '@/lib/storage/user-prefs-storage';
import { INITIAL_BENEFITS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { getPopularKeywordsForSlot, getPopularTimeSlot } from '@/data/popular-keywords';
import { BankFilterTabs } from '@/components/search/BankFilterTabs';
import { CategoryChips } from '@/components/search/CategoryChips';
import { BenefitCard } from '@/components/benefits/BenefitCard';
import { BenefitDetailModal } from '@/components/benefits/BenefitDetailModal';
import { BrandLogo } from '@/components/brand/BrandLogo';
import {
  trackSearch,
  trackQuickCategory,
  trackPopularKeyword,
  trackRecentSearch,
  trackFilterChange,
  trackBenefitDetailView,
  trackFavoriteToggle,
} from '@/lib/analytics/ga';
import {
  ChevronRight,
  ShoppingCart,
  TrainFront,
  Film,
  Coffee,
  X,
  ArrowLeft,
  Search,
  SlidersHorizontal,
  CheckCircle2,
  RefreshCcw,
  ArrowUp,
  Minus,
  Sparkles,
  Star,
  ChevronDown,
  Check,
} from 'lucide-react';

const QUICK_CATEGORIES = [
  {
    label: 'PX/편의점',
    category: 'PX/군마트',
    icon: ShoppingCart,
    iconColor: 'text-orange-500',
  },
  {
    label: '교통/기차',
    category: '대중교통',
    icon: TrainFront,
    iconColor: 'text-blue-500',
  },
  {
    label: '영화/문화',
    category: '문화/여가',
    icon: Film,
    iconColor: 'text-purple-500',
  },
  {
    label: '카페/외식',
    category: '카페/외식',
    icon: Coffee,
    iconColor: 'text-amber-700',
  },
];

function subscribePopularSlot(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  let currentSlot = getPopularTimeSlot();
  const interval = window.setInterval(() => {
    const nextSlot = getPopularTimeSlot();
    if (nextSlot !== currentSlot) {
      currentSlot = nextSlot;
      callback();
    }
  }, 60 * 1000);
  return () => window.clearInterval(interval);
}

function getClientPopularSlot() {
  return getPopularTimeSlot();
}

function getServerPopularSlot() {
  return 0;
}

const CATEGORY_DISPLAY_MAP: Record<string, string> = {
  'PX/군마트': 'PX/편의점',
  대중교통: '교통/기차',
  '문화/여가': '영화/문화',
  '카페/외식': '카페/외식',
};

const ROLLING_PLACEHOLDERS = [
  '잠깐! 여기 나라사랑카드 되나?',
  '올영, 다이소 할인 찾아보기',
  '결제 전에 3초만 검색해 보세요',
  '스벅, 메가커피 최대 20% 캐시백',
  '그냥 긁기 아까운 혜택, 바로 확인!',
  'PX·군마트 최대 50% 할인',
  '휴가 나왔는데 어디서 할인받지?',
  '배민, 쿠팡이츠 배달 캐시백',
  '내 카드 중에 뭐가 제일 이득일까?',
  'KTX, SRT 휴가 기차 할인',
];

const ROLLING_PLACEHOLDER_ITEMS = [...ROLLING_PLACEHOLDERS, ROLLING_PLACEHOLDERS[0]];
const PLACEHOLDER_INTERVAL_MS = 10000;
const PLACEHOLDER_TRANSITION_MS = 500;
const ADMIN_TAP_THRESHOLD = 5;
const ADMIN_TAP_RESET_MS = 1500;

export default function HomePage() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [bankFilter, setBankFilter] = useState<BankName | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [selectedOwnedBank, setSelectedOwnedBank] = useState<BankName | null>(null);
  const [showOwnedCardMenu, setShowOwnedCardMenu] = useState(false);
  const [salaryTransferOnly, setSalaryTransferOnly] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  const [benefits, setBenefits] = useState<Benefit[]>(INITIAL_BENEFITS);
  const [cardRules, setCardRules] = useState<CardRule[]>(INITIAL_CARD_RULES);
  const [profile] = useUserProfile();
  const [selectedBenefit, setSelectedBenefit] = useState<Benefit | null>(null);
  const [isPending, startTransition] = useTransition();
  const [normalizedResult, setNormalizedResult] = useState<{
    query: string;
    keywords: string[];
  } | null>(null);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderTransition, setPlaceholderTransition] = useState(true);

  const { recentSearches, addSearch, removeSearch, clearSearches } = useRecentSearches();
  const { favoriteIds, toggleFavorite } = useFavoriteBenefits();
  const popularSlot = useSyncExternalStore(
    subscribePopularSlot,
    getClientPopularSlot,
    getServerPopularSlot
  );
  const popularKeywords = useMemo(
    () => getPopularKeywordsForSlot(popularSlot, 3),
    [popularSlot]
  );

  const resultsInputRef = useRef<HTMLInputElement>(null);
  const ownedDropdownRef = useRef<HTMLDivElement>(null);
  const adminTapCountRef = useRef(0);
  const adminTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTrackedSearchRef = useRef<string>('');
  const repository = useMemo(() => getBenefitRepository(), []);

  useEffect(() => {
    return () => {
      if (adminTapTimerRef.current) {
        clearTimeout(adminTapTimerRef.current);
      }
    };
  }, []);

  const handleAdminHeadingTap = () => {
    adminTapCountRef.current += 1;

    if (adminTapTimerRef.current) {
      clearTimeout(adminTapTimerRef.current);
    }

    if (adminTapCountRef.current >= ADMIN_TAP_THRESHOLD) {
      adminTapCountRef.current = 0;
      router.push('/admin');
      return;
    }

    adminTapTimerRef.current = setTimeout(() => {
      adminTapCountRef.current = 0;
    }, ADMIN_TAP_RESET_MS);
  };

  useEffect(() => {
    if (!showOwnedCardMenu) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        ownedDropdownRef.current &&
        !ownedDropdownRef.current.contains(event.target as Node)
      ) {
        setShowOwnedCardMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showOwnedCardMenu]);

  const isSearchMode =
    keyword.trim().length > 0 ||
    bankFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    ownedOnly ||
    salaryTransferOnly;

  // 메인 검색창 예시 검색어 10초 간격 세로 롤링
  useEffect(() => {
    if (isSearchMode) return;

    const interval = setInterval(() => {
      setPlaceholderTransition(true);
      setPlaceholderIndex((prev) =>
        prev >= ROLLING_PLACEHOLDERS.length ? 1 : prev + 1
      );
    }, PLACEHOLDER_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isSearchMode]);

  useEffect(() => {
    if (placeholderIndex !== ROLLING_PLACEHOLDERS.length) return;

    const resetTimer = setTimeout(() => {
      setPlaceholderTransition(false);
      setPlaceholderIndex(0);
    }, PLACEHOLDER_TRANSITION_MS);

    return () => clearTimeout(resetTimer);
  }, [placeholderIndex]);

  // 카드 통합 한도 규칙 로드
  useEffect(() => {
    let ignore = false;
    repository
      .getCardRules()
      .then((rules) => {
        if (!ignore) {
          setCardRules(rules);
        }
      })
      .catch((err) => {
        console.warn('Failed to load card rules:', err);
      });
    return () => {
      ignore = true;
    };
  }, [repository]);

  // 검색 및 필터 변경 시 데이터 조회 (로컬 줄임말/초성/오타 보정 + Gemini 자연어 보강)
  useEffect(() => {
    let ignore = false;
    const trimmed = keyword.trim();
    const effectiveBankFilter: BankName | 'ALL' =
      ownedOnly && selectedOwnedBank ? selectedOwnedBank : bankFilter;
    const filterState: SearchFilterState = {
      keyword,
      bankFilter: effectiveBankFilter,
      categoryFilter,
      ownedOnly,
      salaryTransferOnly,
    };
    const { detectedBank, remainingTokens } = parseBankQuery(trimmed);
    let timer: ReturnType<typeof setTimeout> | undefined;

    startTransition(async () => {
      try {
        const results = await repository.searchBenefits(keyword, filterState, profile);
        if (ignore) return;
        setBenefits(results);

        // 은행 단독 검색이거나 짧은 단일 키워드/줄임말이 로컬에서 이미 정확히 매칭된 경우 AI 재검색 생략
        const isPureBankQuery = Boolean(detectedBank && remainingTokens.length === 0);
        const isCrispLocalMatch = results.length > 0 && remainingTokens.length <= 1;

        if (trimmed.length < 2 || isPureBankQuery || isCrispLocalMatch) {
          setNormalizedResult(null);
          setIsNormalizing(false);
          return;
        }

        // 로컬 검색 결과가 없거나 복합 자연어 질문인 경우 Gemini로 검색어 확장
        timer = setTimeout(async () => {
          if (ignore) return;
          setIsNormalizing(true);
          try {
            const res = await fetch('/api/search/normalize', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query: trimmed }),
            });
            if (!res.ok || ignore) return;

            const data = await res.json();
            const aiKeywords: string[] = Array.isArray(data?.normalizedKeywords)
              ? data.normalizedKeywords
              : [];

            if (!ignore && data?.usedGemini && aiKeywords.length > 0) {
              setNormalizedResult({ query: trimmed, keywords: aiKeywords });
              const expandedQuery = aiKeywords.join(' ');
              const effectiveFilterState: SearchFilterState =
                detectedBank && filterState.bankFilter === 'ALL'
                  ? { ...filterState, bankFilter: detectedBank }
                  : filterState;
              const aiResults = await repository.searchBenefits(
                expandedQuery,
                effectiveFilterState,
                profile
              );
              if (!ignore && aiResults.length > 0) {
                setBenefits(aiResults);
              }
            } else if (!ignore) {
              setNormalizedResult(null);
            }
          } catch (err) {
            console.warn('Gemini query normalization skipped:', err);
          } finally {
            if (!ignore) {
              setIsNormalizing(false);
            }
          }
        }, 350);
      } catch (err) {
        console.warn('Failed to search benefits:', err);
      }
    });

    return () => {
      ignore = true;
      if (timer) clearTimeout(timer);
    };
  }, [keyword, bankFilter, categoryFilter, ownedOnly, selectedOwnedBank, salaryTransferOnly, profile, repository]);

  // 검색어 입력이 안정화된 뒤 GA4 search 이벤트 전송 (800ms 디바운스 + 중복 방지)
  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      lastTrackedSearchRef.current = '';
      return;
    }

    const usedAi = Boolean(
      normalizedResult?.query === trimmed && normalizedResult.keywords.length > 0
    );
    const signature = `${trimmed}|${bankFilter}|${categoryFilter}|${ownedOnly}|${salaryTransferOnly}|${benefits.length}|${usedAi}`;

    const timer = setTimeout(() => {
      if (lastTrackedSearchRef.current === signature) return;
      lastTrackedSearchRef.current = signature;
      trackSearch({
        searchTerm: trimmed,
        resultsCount: benefits.length,
        bankFilter,
        categoryFilter,
        ownedOnly,
        salaryTransferOnly,
        usedAi,
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [
    keyword,
    bankFilter,
    categoryFilter,
    ownedOnly,
    salaryTransferOnly,
    benefits.length,
    normalizedResult,
  ]);

  const handleResetFilters = () => {
    setKeyword('');
    setBankFilter('ALL');
    setCategoryFilter('ALL');
    setOwnedOnly(false);
    setSelectedOwnedBank(null);
    setShowOwnedCardMenu(false);
    setSalaryTransferOnly(false);
    setShowFilterDrawer(false);
  };

  const handleTriggerKeywordSearch = (term: string) => {
    setBankFilter('ALL');
    setCategoryFilter('ALL');
    setKeyword(term);
    addSearch(term);
  };

  const handleSelectQuickCategory = (cat: string, label: string) => {
    setKeyword('');
    setCategoryFilter(cat);
    trackQuickCategory(cat, label);
  };

  const handleSelectBenefit = (benefit: Benefit) => {
    setSelectedBenefit(benefit);
    trackBenefitDetailView({
      benefitId: benefit.id,
      benefitTitle: benefit.title,
      bankName: benefit.bank_name,
      isMySalaryBank: Boolean(
        profile?.salary_bank &&
          profile.salary_bank !== '기타' &&
          benefit.bank_name === profile.salary_bank
      ),
      source: 'search',
    });
  };

  const handleToggleFavorite = (benefitId: string) => {
    const isRemoving = favoriteIds.includes(benefitId);
    const target = benefits.find((b) => b.id === benefitId);
    toggleFavorite(benefitId);
    trackFavoriteToggle({
      action: isRemoving ? 'remove' : 'add',
      benefitId,
      benefitTitle: target?.title,
      bankName: target?.bank_name,
      source: 'search',
    });
  };

  const handleHomeInputChange = (val: string) => {
    setKeyword(val);
    if (val.trim().length > 0) {
      setTimeout(() => {
        resultsInputRef.current?.focus();
      }, 20);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (keyword.trim()) {
      addSearch(keyword.trim());
    }
  };

  const activeNormalizedKeywords =
    keyword.trim().length >= 2 && normalizedResult?.query === keyword.trim()
      ? normalizedResult.keywords
      : [];

  const localExpandedKeywords = useMemo(
    () => (keyword.trim().length >= 2 ? getLocalExpandedKeywords(keyword) : []),
    [keyword]
  );

  const isBankOnlySearch = useMemo(() => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return bankFilter !== 'ALL';
    }
    const { detectedBank, remainingTokens } = parseBankQuery(trimmed);
    return Boolean(detectedBank && remainingTokens.length === 0);
  }, [keyword, bankFilter]);

  const activeCategoryLabel =
    categoryFilter !== 'ALL' ? CATEGORY_DISPLAY_MAP[categoryFilter] || categoryFilter : '';

  const ownedCardCount = profile?.owned_card_ids?.length || 0;
  const primaryBank = getCardBankById(profile?.primary_card_id);
  const hasSalaryBank = Boolean(profile?.salary_bank && profile.salary_bank !== '기타');

  const ownedCardOptions = useMemo(() => {
    const bankSet = new Set<BankName>();
    for (const id of profile?.owned_card_ids || []) {
      const bank = getCardBankById(id);
      if (bank) bankSet.add(bank);
    }
    if (primaryBank) {
      bankSet.add(primaryBank);
    }

    const toShortLabel = (bank: BankName) =>
      bank === '신한은행' ? '신한' : bank === '하나은행' ? '하나' : 'IBK';
    const toCardLabel = (bank: BankName) =>
      bank === '신한은행'
        ? '신한 나라사랑카드'
        : bank === '하나은행'
        ? '하나 나라사랑카드'
        : 'IBK 나라사랑카드';

    return Array.from(bankSet)
      .map((bank) => ({
        bank,
        shortLabel: toShortLabel(bank),
        cardLabel: toCardLabel(bank),
        isPrimary: bank === primaryBank,
      }))
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  }, [profile?.owned_card_ids, primaryBank]);

  const activeOwnedOption =
    ownedOnly && selectedOwnedBank
      ? ownedCardOptions.find((opt) => opt.bank === selectedOwnedBank) || null
      : null;

  const profileStatusText = (() => {
    const parts = [
      primaryBank ? `주 사용 ${primaryBank}` : ownedCardCount > 0 ? `내 카드 ${ownedCardCount}개` : null,
      hasSalaryBank ? `${profile.salary_bank} 급여` : null,
    ].filter(Boolean);

    return parts.length > 0
      ? `${parts.join(' · ')} 기준 최대 혜택순`
      : '가장 크게 받을 수 있는 혜택순으로 보고 있어요';
  })();

  const profileCtaText =
    ownedCardCount > 0 || hasSalaryBank || primaryBank
      ? `내 카드·급여은행 바꾸기 (${[
          primaryBank ? `주 사용 ${primaryBank.replace('은행', '').replace('기업', '')}` : ownedCardCount > 0 ? `카드 ${ownedCardCount}개` : null,
          hasSalaryBank ? `${profile.salary_bank} 급여` : null,
        ]
          .filter(Boolean)
          .join(' · ')})`
      : '내 카드 등록하고 맞춤 혜택 보기';

  // ------------------------------------------------------------------
  // 1. 홈 랜딩 화면 (이미지 1)
  // ------------------------------------------------------------------
  if (!isSearchMode) {
    return (
      <div className="min-h-full bg-[#F9FAFC]">
        <div className="px-5 pt-6 pb-6 space-y-5">
          {/* 0. 상단 중앙 브랜드 로고 */}
          <BrandLogo className="pt-1 pb-1" />

          {/* 1. 검색 입력창 */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none z-10" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => handleHomeInputChange(e.target.value)}
              aria-label="혜택 검색"
              className="w-full bg-white border border-slate-200/90 rounded-2xl pl-10 pr-4 py-3.5 text-sm font-medium text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
            />
            {!keyword && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 right-4 h-5 overflow-hidden"
              >
                <div
                  className={
                    placeholderTransition
                      ? 'transition-transform duration-500 ease-in-out'
                      : ''
                  }
                  style={{ transform: `translateY(-${placeholderIndex * 20}px)` }}
                >
                  {ROLLING_PLACEHOLDER_ITEMS.map((text, idx) => (
                    <div
                      key={`${idx}-${text}`}
                      className="h-5 leading-5 text-sm font-medium text-slate-400 truncate"
                    >
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* 2. 최근 검색어 */}
          {recentSearches.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">최근 검색어</h2>
                <button
                  type="button"
                  onClick={clearSearches}
                  className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors"
                >
                  모두 지우기
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((term) => (
                  <div
                    key={term}
                    className="inline-flex items-center gap-1.5 bg-white border border-slate-100 shadow-2xs rounded-full px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        trackRecentSearch(term);
                        handleTriggerKeywordSearch(term);
                      }}
                      className="hover:text-[#4F46E5] transition-colors"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSearch(term)}
                      className="text-slate-300 hover:text-slate-500 transition-colors"
                      aria-label={`${term} 삭제`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. 자주 찾는 혜택 (4개 아이콘 그리드) */}
          <section className="space-y-3">
            <h2
              onClick={handleAdminHeadingTap}
              className="text-sm font-extrabold text-slate-900 select-none inline-block"
            >
              많이 찾는 혜택
            </h2>
            <div className="grid grid-cols-4 gap-3">
              {QUICK_CATEGORIES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSelectQuickCategory(item.category, item.label)}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <div className="w-full aspect-square bg-white rounded-2xl border border-slate-100 shadow-xs flex items-center justify-center group-hover:border-indigo-200 group-hover:shadow-md transition-all group-active:scale-95">
                      <Icon className={`w-6 h-6 ${item.iconColor}`} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 group-hover:text-slate-900">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. 내 주사용카드 혜택 몰아보기 & 프로필 등록 */}
          <div className="space-y-2.5">
            {primaryBank ? (
              <button
                type="button"
                onClick={() => handleTriggerKeywordSearch(primaryBank)}
                className="w-full flex items-center justify-between rounded-xl bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50/40 px-4 py-3 text-slate-900 shadow-xs active:scale-[0.99] transition-all text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Star className="w-4 h-4 text-[#4F46E5] fill-[#4F46E5] shrink-0" />
                  <span className="text-sm font-bold tracking-tight truncate">
                    내 주사용카드 혜택 몰아보기
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <span className="text-xs font-bold text-[#4F46E5]">{primaryBank}</span>
                  <ChevronRight className="w-4 h-4 text-[#4F46E5]" />
                </div>
              </button>
            ) : (
              <Link
                href="/profile"
                className="w-full flex items-center justify-between rounded-xl bg-white border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30 px-4 py-3 text-slate-800 shadow-xs active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Star className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-sm font-bold tracking-tight truncate">
                    내 주사용카드 혜택 몰아보기
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <span className="text-xs font-semibold text-slate-400">카드 고르기</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            )}

            <Link
              href="/profile"
              className="flex items-center justify-between rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-3 text-white shadow-xs active:scale-[0.99] transition-all"
            >
              <span className="text-sm font-bold tracking-tight">{profileCtaText}</span>
              <ChevronRight className="w-4 h-4 text-white/90" />
            </Link>
          </div>

          {/* 5. 실시간 검색 순위 */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-extrabold text-slate-900">지금 인기 있는 혜택</h2>
            <div className="space-y-1">
              {popularKeywords.map((item) => (
                <button
                  key={item.rank}
                  type="button"
                  onClick={() => {
                    trackPopularKeyword(item.rank, item.keyword, item.query);
                    handleTriggerKeywordSearch(item.query);
                  }}
                  className="w-full flex items-center justify-between py-2.5 px-1 rounded-xl hover:bg-white/80 transition-colors text-left group"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="text-sm font-extrabold text-[#4F46E5] w-3 text-center">
                      {item.rank}
                    </span>
                    <span className="text-sm font-medium text-slate-800 group-hover:text-[#4F46E5] transition-colors">
                      {item.keyword}
                    </span>
                  </div>
                  {item.badge === 'NEW' && (
                    <span className="text-[10px] font-extrabold text-rose-500 tracking-wide">
                      NEW
                    </span>
                  )}
                  {item.badge === 'DASH' && (
                    <Minus className="w-3.5 h-3.5 text-slate-300" />
                  )}
                  {item.badge === 'UP' && (
                    <ArrowUp className="w-3.5 h-3.5 text-rose-500" />
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. 검색 결과 화면 (이미지 2, 3)
  // ------------------------------------------------------------------
  return (
    <div className="min-h-full bg-[#F9FAFC]">
      {/* 상단 검색 바 헤더 */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-4 py-3 border-b border-slate-100 flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleResetFilters}
          className="p-1.5 -ml-1 text-slate-700 hover:bg-slate-100 rounded-full transition-colors shrink-0"
          aria-label="홈으로 돌아가기"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <form onSubmit={handleSearchSubmit} className="flex-1 relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            ref={resultsInputRef}
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={activeCategoryLabel || '올영, 스벅, 은행 이름으로 찾아보세요'}
            className="w-full bg-[#F1F5F9] text-slate-900 placeholder:text-slate-600 pl-9 pr-8 py-2 rounded-full text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:bg-white transition-all"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600"
              aria-label="검색어 지우기"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={() => setShowFilterDrawer((prev) => !prev)}
          className={`p-2 rounded-full transition-colors shrink-0 ${
            showFilterDrawer || bankFilter !== 'ALL' || salaryTransferOnly
              ? 'bg-[#EEF2FF] text-[#4F46E5]'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
          aria-label="상세 필터 열기"
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>
      </header>

      {/* 은행 단독 검색 시 검색창 바로 아래 카테고리 칩 노출 */}
      {isBankOnlySearch && (
        <div className="bg-white border-b border-slate-100 px-4 py-2">
          <CategoryChips
            selectedCategory={categoryFilter}
            onChange={(cat) => {
              setCategoryFilter(cat);
              trackFilterChange('category', cat);
            }}
          />
        </div>
      )}

      {/* 확장형 상세 필터 패널 */}
      {showFilterDrawer && (
        <div className="bg-white border-b border-slate-100 px-4 py-3 space-y-3">
          <BankFilterTabs
            selectedBank={bankFilter}
            onChange={(bank) => {
              setBankFilter(bank);
              trackFilterChange('bank', bank);
            }}
          />
          {!isBankOnlySearch && (
            <CategoryChips
              selectedCategory={categoryFilter}
              onChange={(cat) => {
                setCategoryFilter(cat);
                trackFilterChange('category', cat);
              }}
            />
          )}
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => {
                const next = !salaryTransferOnly;
                setSalaryTransferOnly(next);
                trackFilterChange('salary_transfer_only', next);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                salaryTransferOnly
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              {hasSalaryBank ? `${profile.salary_bank} 급여 우대만 보기` : '급여 우대 혜택만 보기'}
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
            >
              <RefreshCcw className="w-3 h-3" />
              조건 지우기
            </button>
          </div>
        </div>
      )}

      <div className="px-4 py-4 space-y-4">
        {/* 검색 결과 요약 & 전체 / 내 카드 토글 */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[19px] font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>
                혜택 <span className="text-[#4F46E5]">{benefits.length}</span>개
              </span>
              {isPending && (
                <span className="text-[11px] font-medium text-[#4F46E5] animate-pulse">
                  찾는 중...
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{profileStatusText}</span>
            </div>
            {(isNormalizing || activeNormalizedKeywords.length > 0 || localExpandedKeywords.length > 0) && (
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-[#4F46E5] text-[11px] font-semibold">
                  <Sparkles className="w-3 h-3" />
                  {isNormalizing
                    ? '비슷한 혜택을 함께 찾고 있어요...'
                    : activeNormalizedKeywords.length > 0
                    ? `함께 찾은 키워드: ${activeNormalizedKeywords.join(' · ')}`
                    : `비슷한 키워드: ${localExpandedKeywords.join(' · ')}`}
                </span>
              </div>
            )}
          </div>

          {/* 전체 / 내 카드 토글 & 보유 카드 드롭다운 */}
          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => {
                setOwnedOnly(false);
                setSelectedOwnedBank(null);
                setShowOwnedCardMenu(false);
                trackFilterChange('owned_only', false);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                !ownedOnly
                  ? 'bg-[#4F46E5] text-white shadow-xs shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              전체
            </button>

            <div className="relative" ref={ownedDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  if (ownedCardOptions.length === 0) {
                    setOwnedOnly(true);
                    setSelectedOwnedBank(null);
                    trackFilterChange('owned_only', true);
                    return;
                  }
                  if (!ownedOnly) {
                    setOwnedOnly(true);
                    trackFilterChange('owned_only', true);
                  }
                  setShowOwnedCardMenu((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  ownedOnly
                    ? 'bg-[#4F46E5] text-white shadow-xs shadow-indigo-500/20'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {activeOwnedOption?.isPrimary && (
                  <Star className="w-3 h-3 text-amber-300 fill-amber-300 shrink-0" />
                )}
                <span>
                  {activeOwnedOption
                    ? activeOwnedOption.shortLabel
                    : `내 카드${ownedCardOptions.length > 0 ? ` (${ownedCardOptions.length})` : ''}`}
                </span>
                {ownedCardOptions.length > 0 && (
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showOwnedCardMenu ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>

              {showOwnedCardMenu && ownedCardOptions.length > 0 && (
                <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-2xl border border-slate-200/90 shadow-lg shadow-slate-900/10 py-1.5 z-30">
                  {ownedCardOptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setOwnedOnly(true);
                        setSelectedOwnedBank(null);
                        setShowOwnedCardMenu(false);
                        trackFilterChange('owned_only', true);
                      }}
                      className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors ${
                        ownedOnly && !selectedOwnedBank
                          ? 'bg-indigo-50 text-[#4F46E5]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>내 카드 전체 ({ownedCardOptions.length})</span>
                      {ownedOnly && !selectedOwnedBank && (
                        <Check className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                      )}
                    </button>
                  )}

                  {ownedCardOptions.map((opt) => {
                    const isSelected = ownedOnly && selectedOwnedBank === opt.bank;
                    return (
                      <button
                        key={opt.bank}
                        type="button"
                        onClick={() => {
                          setOwnedOnly(true);
                          setSelectedOwnedBank(opt.bank);
                          setShowOwnedCardMenu(false);
                          if (isBankOnlySearch && keyword.trim()) {
                            setKeyword(opt.bank);
                          }
                          trackFilterChange('bank', opt.bank);
                        }}
                        className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                          isSelected
                            ? 'bg-indigo-50 text-[#4F46E5]'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span className="truncate">{opt.cardLabel}</span>
                          {opt.isPrimary && (
                            <Star
                              className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0"
                              aria-label="주 사용 카드"
                            />
                          )}
                        </span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 보유 카드 미설정 안내 (내 카드 탭 선택 시) */}
        {ownedOnly && (!profile?.owned_card_ids || profile.owned_card_ids.length === 0) && (
          <Link
            href="/profile"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-700 font-semibold"
          >
            <span>가지고 있는 카드를 고르면 내 혜택만 모아볼 수 있어요</span>
            <span className="underline shrink-0 ml-2">카드 고르기</span>
          </Link>
        )}

        {/* 결과 카드 리스트 */}
        {benefits.length > 0 ? (
          <div className="space-y-3.5">
            {benefits.map((benefit, index) => (
              <BenefitCard
                key={benefit.id}
                benefit={benefit}
                isBestMatch={index === 0}
                defaultExpanded={index === 0}
                isFavorite={favoriteIds.includes(benefit.id)}
                salaryBank={profile?.salary_bank}
                onToggleFavorite={handleToggleFavorite}
                onSelect={handleSelectBenefit}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center space-y-3 mt-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-500">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800">딱 맞는 혜택을 아직 못 찾았어요</h4>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                가게 이름을 다르게 입력하거나, 선택한 조건을 풀어볼까요?
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              전체 혜택 다시 보기
            </button>
          </div>
        )}
      </div>

      {/* 혜택 상세 모달 */}
      <BenefitDetailModal
        benefit={selectedBenefit}
        cardRules={cardRules}
        salaryBank={profile?.salary_bank}
        onClose={() => setSelectedBenefit(null)}
      />
    </div>
  );
}
