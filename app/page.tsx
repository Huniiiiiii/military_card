'use client';

import React, { useState, useEffect, useTransition, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Benefit, BankName, CardRule, SearchFilterState } from '@/types';
import { getBenefitRepository } from '@/lib/repositories';
import { useUserProfile } from '@/lib/storage/profile-storage';
import { useRecentSearches, useFavoriteBenefits } from '@/lib/storage/user-prefs-storage';
import { INITIAL_BENEFITS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { BankFilterTabs } from '@/components/search/BankFilterTabs';
import { CategoryChips } from '@/components/search/CategoryChips';
import { BenefitCard } from '@/components/benefits/BenefitCard';
import { BenefitDetailModal } from '@/components/benefits/BenefitDetailModal';
import {
  Shield,
  Bell,
  UserCog,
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

const POPULAR_KEYWORDS = [
  { rank: 1, keyword: 'IBK 나라사랑카드 혜택', query: 'IBK', badge: 'NEW' as const },
  { rank: 2, keyword: '군인 적금 금리 비교', query: '적금', badge: 'DASH' as const },
  { rank: 3, keyword: '휴가 중 영화 할인', query: '영화', badge: 'UP' as const },
];

const CATEGORY_DISPLAY_MAP: Record<string, string> = {
  'PX/군마트': 'PX/편의점',
  대중교통: '교통/기차',
  '문화/여가': '영화/문화',
  '카페/외식': '카페/외식',
};

export default function HomePage() {
  const [keyword, setKeyword] = useState('');
  const [bankFilter, setBankFilter] = useState<BankName | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [salaryTransferOnly, setSalaryTransferOnly] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showBellToast, setShowBellToast] = useState(false);

  const [benefits, setBenefits] = useState<Benefit[]>(INITIAL_BENEFITS);
  const [cardRules, setCardRules] = useState<CardRule[]>(INITIAL_CARD_RULES);
  const [profile] = useUserProfile();
  const [selectedBenefit, setSelectedBenefit] = useState<Benefit | null>(null);
  const [isPending, startTransition] = useTransition();

  const { recentSearches, addSearch, removeSearch, clearSearches } = useRecentSearches();
  const { favoriteIds, toggleFavorite } = useFavoriteBenefits();

  const resultsInputRef = useRef<HTMLInputElement>(null);
  const repository = useMemo(() => getBenefitRepository(), []);

  const isSearchMode =
    keyword.trim().length > 0 ||
    bankFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    ownedOnly ||
    salaryTransferOnly;

  // 카드 통합 한도 규칙 로드
  useEffect(() => {
    let ignore = false;
    repository.getCardRules().then((rules) => {
      if (!ignore) {
        setCardRules(rules);
      }
    });
    return () => {
      ignore = true;
    };
  }, [repository]);

  // 검색 및 필터 변경 시 데이터 조회
  useEffect(() => {
    const filterState: SearchFilterState = {
      keyword,
      bankFilter,
      categoryFilter,
      ownedOnly,
      salaryTransferOnly,
    };

    startTransition(async () => {
      const results = await repository.searchBenefits(keyword, filterState, profile);
      setBenefits(results);
    });
  }, [keyword, bankFilter, categoryFilter, ownedOnly, salaryTransferOnly, profile, repository]);

  const handleResetFilters = () => {
    setKeyword('');
    setBankFilter('ALL');
    setCategoryFilter('ALL');
    setOwnedOnly(false);
    setSalaryTransferOnly(false);
    setShowFilterDrawer(false);
  };

  const handleTriggerKeywordSearch = (term: string) => {
    setCategoryFilter('ALL');
    setKeyword(term);
    addSearch(term);
  };

  const handleSelectQuickCategory = (cat: string) => {
    setKeyword('');
    setCategoryFilter(cat);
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

  const activeCategoryLabel =
    categoryFilter !== 'ALL' ? CATEGORY_DISPLAY_MAP[categoryFilter] || categoryFilter : '';

  const profileStatusText = profile?.salary_bank
    ? `${profile.salary_bank} 프로필 적용 중`
    : profile?.owned_card_ids?.length
    ? `내 보유 카드 ${profile.owned_card_ids.length}개 설정됨`
    : '전체 카드 프로필 적용 중';

  // ------------------------------------------------------------------
  // 1. 홈 랜딩 화면 (이미지 1)
  // ------------------------------------------------------------------
  if (!isSearchMode) {
    return (
      <div className="min-h-full bg-[#F9FAFC]">
        {/* 상단 헤더 */}
        <header className="px-5 pt-4 pb-2 flex items-center justify-between bg-[#F9FAFC]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#4F46E5] flex items-center justify-center text-white shadow-sm shadow-indigo-500/30">
              <Shield className="w-4 h-4 fill-white/20" />
            </div>
            <span className="text-[19px] font-extrabold tracking-tight text-slate-900">
              혜택모아
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowBellToast(true);
              setTimeout(() => setShowBellToast(false), 2500);
            }}
            className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors relative"
            aria-label="알림"
          >
            <Bell className="w-5 h-5" />
          </button>
        </header>

        {showBellToast && (
          <div className="mx-5 mt-1 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-medium text-center shadow-md">
            최신 나라사랑카드 약관 혜택이 반영되어 있습니다.
          </div>
        )}

        <div className="px-5 pt-3 pb-6 space-y-6">
          {/* 군 생활 정보 등록 배너 카드 */}
          <Link
            href="/profile"
            className="block rounded-2xl bg-gradient-to-br from-[#5B4DF4] via-[#4F46E5] to-[#4338CA] p-5 text-white relative overflow-hidden shadow-lg shadow-indigo-500/20 active:scale-[0.99] transition-transform"
          >
            <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
            <div className="absolute -right-2 -bottom-8 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
            <UserCog className="w-16 h-16 text-white/15 absolute right-4 bottom-3 pointer-events-none" />

            <div className="relative z-10">
              <p className="text-xs font-medium text-indigo-100">더 정확한 혜택 계산을 위해</p>
              <h1 className="text-[19px] font-extrabold tracking-tight mt-1">
                내 군 생활 정보 등록하기
              </h1>
              <div className="mt-3.5 inline-flex items-center gap-0.5 text-xs font-semibold text-white/95">
                <span>
                  {profile?.salary_bank || profile?.owned_card_ids?.length
                    ? '프로필 수정하러 가기'
                    : '지금 설정하러 가기'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>

          {/* 검색 입력창 + AI 검색 안내 */}
          <div className="space-y-2.5">
            <form onSubmit={handleSearchSubmit}>
              <input
                type="text"
                value={keyword}
                onChange={(e) => handleHomeInputChange(e.target.value)}
                placeholder="'밤에 타는 것' 혹은 '펴니점' 검색"
                className="w-full bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 text-center focus:text-left shadow-xs focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
              />
            </form>

            <div className="flex items-center justify-center gap-2 px-1">
              <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold shrink-0">
                AI 검색
              </span>
              <span className="text-[11px] text-slate-400 truncate">
                &ldquo;오타가 있어도, 문장으로 물어봐도 찰떡같이 찾아요&rdquo;
              </span>
            </div>
          </div>

          {/* 자주 찾는 혜택 (4개 아이콘 그리드) */}
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900">자주 찾는 혜택</h2>
            <div className="grid grid-cols-4 gap-3">
              {QUICK_CATEGORIES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleSelectQuickCategory(item.category)}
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

          {/* 최근 검색어 */}
          {recentSearches.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900">최근 검색어</h2>
                <button
                  type="button"
                  onClick={clearSearches}
                  className="text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors"
                >
                  전체 삭제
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
                      onClick={() => handleTriggerKeywordSearch(term)}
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

          {/* 인기 검색 키워드 */}
          <section className="space-y-2.5">
            <h2 className="text-sm font-extrabold text-slate-900">인기 검색 키워드</h2>
            <div className="space-y-1">
              {POPULAR_KEYWORDS.map((item) => (
                <button
                  key={item.rank}
                  type="button"
                  onClick={() => handleTriggerKeywordSearch(item.query)}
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
                    <span className="text-xs font-bold text-slate-300">-</span>
                  )}
                  {item.badge === 'UP' && (
                    <span className="text-[10px] font-bold text-rose-500">▲</span>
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
            placeholder={activeCategoryLabel || '혜택, 가맹점, 카드 검색'}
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

      {/* 확장형 상세 필터 패널 */}
      {showFilterDrawer && (
        <div className="bg-white border-b border-slate-100 px-4 py-3 space-y-3">
          <BankFilterTabs selectedBank={bankFilter} onChange={setBankFilter} />
          <CategoryChips selectedCategory={categoryFilter} onChange={setCategoryFilter} />
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => setSalaryTransferOnly((prev) => !prev)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                salaryTransferOnly
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              급여이체 우대만 보기
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
            >
              <RefreshCcw className="w-3 h-3" />
              초기화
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
                검색 결과 <span className="text-[#4F46E5]">{benefits.length}</span>건
              </span>
              {isPending && (
                <span className="text-[11px] font-medium text-[#4F46E5] animate-pulse">
                  검색 중...
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>{profileStatusText}</span>
            </div>
          </div>

          {/* 전체 / 내 카드 토글 */}
          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => setOwnedOnly(false)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                !ownedOnly
                  ? 'bg-[#4F46E5] text-white shadow-xs shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              전체
            </button>
            <button
              type="button"
              onClick={() => setOwnedOnly(true)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                ownedOnly
                  ? 'bg-[#4F46E5] text-white shadow-xs shadow-indigo-500/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              내 카드
            </button>
          </div>
        </div>

        {/* 보유 카드 미설정 안내 (내 카드 탭 선택 시) */}
        {ownedOnly && (!profile?.owned_card_ids || profile.owned_card_ids.length === 0) && (
          <Link
            href="/profile"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-700 font-semibold"
          >
            <span>보유 카드를 선택하면 내 카드 혜택만 모아볼 수 있어요</span>
            <span className="underline shrink-0 ml-2">설정하기</span>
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
                onToggleFavorite={toggleFavorite}
                onSelect={setSelectedBenefit}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center space-y-3 mt-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-500">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800">조건에 맞는 혜택이 없습니다</h4>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                검색어나 필터 조건을 변경해 보세요.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              모든 필터 초기화
            </button>
          </div>
        )}
      </div>

      {/* 혜택 상세 모달 */}
      <BenefitDetailModal
        benefit={selectedBenefit}
        cardRules={cardRules}
        onClose={() => setSelectedBenefit(null)}
      />
    </div>
  );
}
