'use client';

import React, { useState, useEffect, useTransition, useMemo } from 'react';
import { Benefit, BankName, CardRule, SearchFilterState } from '@/types';
import { getBenefitRepository } from '@/lib/repositories';
import { useUserProfile } from '@/lib/storage/profile-storage';
import { INITIAL_BENEFITS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { SearchBar } from '@/components/search/SearchBar';
import { BankFilterTabs } from '@/components/search/BankFilterTabs';
import { CategoryChips } from '@/components/search/CategoryChips';
import { ProfileFilterBar } from '@/components/search/ProfileFilterBar';
import { BenefitCard } from '@/components/benefits/BenefitCard';
import { BenefitDetailModal } from '@/components/benefits/BenefitDetailModal';
import { Sparkles, SlidersHorizontal, RefreshCcw } from 'lucide-react';

export default function HomePage() {
  const [keyword, setKeyword] = useState('');
  const [bankFilter, setBankFilter] = useState<BankName | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [salaryTransferOnly, setSalaryTransferOnly] = useState(false);

  const [benefits, setBenefits] = useState<Benefit[]>(INITIAL_BENEFITS);
  const [cardRules, setCardRules] = useState<CardRule[]>(INITIAL_CARD_RULES);
  const [profile] = useUserProfile();
  const [selectedBenefit, setSelectedBenefit] = useState<Benefit | null>(null);
  const [isPending, startTransition] = useTransition();

  const repository = useMemo(() => getBenefitRepository(), []);

  // 카드 라이프 통합 규칙 로드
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
  };

  return (
    <div className="p-4 space-y-4">
      {/* 1. 검색바 & 추천 태그 */}
      <SearchBar
        value={keyword}
        onChange={setKeyword}
        onSelectTag={(tag) => setKeyword(tag)}
      />

      {/* 2. 카드사 선택 탭 */}
      <BankFilterTabs
        selectedBank={bankFilter}
        onChange={setBankFilter}
      />

      {/* 3. 카테고리 칩 바 */}
      <CategoryChips
        selectedCategory={categoryFilter}
        onChange={setCategoryFilter}
      />

      {/* 4. 내 프로필 기반 빠른 필터 (보유 카드, 급여이체) */}
      <ProfileFilterBar
        profile={profile}
        ownedOnly={ownedOnly}
        salaryTransferOnly={salaryTransferOnly}
        onToggleOwnedOnly={() => setOwnedOnly((prev) => !prev)}
        onToggleSalaryTransferOnly={() => setSalaryTransferOnly((prev) => !prev)}
      />

      {/* 5. 검색 결과 상태 표시 바 */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>
            검색 결과 <strong className="text-slate-900">{benefits.length}</strong>건
          </span>
          {isPending && (
            <span className="text-[10px] text-blue-600 animate-pulse font-normal">
              (검색 중...)
            </span>
          )}
        </div>

        {(keyword || bankFilter !== 'ALL' || categoryFilter !== 'ALL' || ownedOnly || salaryTransferOnly) && (
          <button
            onClick={handleResetFilters}
            className="text-[11px] text-slate-600 hover:text-slate-700 flex items-center gap-1 font-medium transition-colors"
          >
            <RefreshCcw className="w-3 h-3" />
            초기화
          </button>
        )}
      </div>

      {/* 6. 혜택 리스트 */}
      {benefits.length > 0 ? (
        <div className="grid grid-cols-1 gap-3">
          {benefits.map((benefit) => (
            <BenefitCard
              key={benefit.id}
              benefit={benefit}
              onSelect={setSelectedBenefit}
            />
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-200/70 mx-auto flex items-center justify-center text-slate-600">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-800">
              조건에 맞는 혜택이 없습니다
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
              검색어나 필터 조건을 변경해 보세요. 전월 실적 조건은 혜택별로 약관 구간이 다릅니다.
            </p>
          </div>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            모든 필터 초기화
          </button>
        </div>
      )}

      {/* 7. 혜택 상세 모달 */}
      <BenefitDetailModal
        benefit={selectedBenefit}
        cardRules={cardRules}
        onClose={() => setSelectedBenefit(null)}
      />
    </div>
  );
}
