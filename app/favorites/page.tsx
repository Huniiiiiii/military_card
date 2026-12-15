'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Benefit, CardRule } from '@/types';
import { getBenefitRepository } from '@/lib/repositories';
import { useUserProfile } from '@/lib/storage/profile-storage';
import { useFavoriteBenefits } from '@/lib/storage/user-prefs-storage';
import { INITIAL_BENEFITS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { BenefitCard } from '@/components/benefits/BenefitCard';
import { BenefitDetailModal } from '@/components/benefits/BenefitDetailModal';
import { trackBenefitDetailView, trackFavoriteToggle } from '@/lib/analytics/ga';
import { Heart, Search } from 'lucide-react';

export default function FavoritesPage() {
  const [allBenefits, setAllBenefits] = useState<Benefit[]>(INITIAL_BENEFITS);
  const [cardRules, setCardRules] = useState<CardRule[]>(INITIAL_CARD_RULES);
  const [selectedBenefit, setSelectedBenefit] = useState<Benefit | null>(null);
  const [profile] = useUserProfile();
  const { favoriteIds, toggleFavorite } = useFavoriteBenefits();

  const repository = useMemo(() => getBenefitRepository(), []);

  useEffect(() => {
    let ignore = false;
    Promise.all([repository.getBenefits(), repository.getCardRules()])
      .then(([benefits, rules]) => {
        if (!ignore) {
          setAllBenefits(benefits);
          setCardRules(rules);
        }
      })
      .catch((err) => {
        console.warn('Failed to load favorites data:', err);
      });
    return () => {
      ignore = true;
    };
  }, [repository]);

  const favoriteBenefits = useMemo(
    () => allBenefits.filter((b) => favoriteIds.includes(b.id)),
    [allBenefits, favoriteIds]
  );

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
      source: 'favorites',
    });
  };

  const handleToggleFavorite = (benefitId: string) => {
    const target = allBenefits.find((b) => b.id === benefitId);
    toggleFavorite(benefitId);
    trackFavoriteToggle({
      action: favoriteIds.includes(benefitId) ? 'remove' : 'add',
      benefitId,
      benefitTitle: target?.title,
      bankName: target?.bank_name,
      source: 'favorites',
    });
  };

  return (
    <div className="min-h-full bg-[#F9FAFC] px-5 py-5 space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">찜한 혜택</h1>
        <p className="text-xs text-slate-500 mt-1">
          자주 사용하는 군 장병 혜택을 모아두고 빠르게 확인하세요.
        </p>
      </div>

      {favoriteBenefits.length > 0 ? (
        <div className="space-y-3.5">
          {favoriteBenefits.map((benefit) => (
            <BenefitCard
              key={benefit.id}
              benefit={benefit}
              isFavorite={true}
              salaryBank={profile?.salary_bank}
              onToggleFavorite={handleToggleFavorite}
              onSelect={handleSelectBenefit}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center space-y-3 mt-6">
          <div className="w-12 h-12 rounded-full bg-rose-50 mx-auto flex items-center justify-center text-rose-500">
            <Heart className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-800">아직 찜한 혜택이 없어요</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              혜택 검색 결과에서 하트 아이콘을 눌러 관심 혜택을 저장해 보세요.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4F46E5] hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>혜택 찾으러 가기</span>
          </Link>
        </div>
      )}

      <BenefitDetailModal
        benefit={selectedBenefit}
        cardRules={cardRules}
        salaryBank={profile?.salary_bank}
        onClose={() => setSelectedBenefit(null)}
      />
    </div>
  );
}
