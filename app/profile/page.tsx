'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile, BankName } from '@/types';
import { useUserProfile, DEFAULT_USER_PROFILE } from '@/lib/storage/profile-storage';
import { trackProfileUpdate } from '@/lib/analytics/ga';
import { Check, ArrowLeft, RotateCcw, AlertCircle, Star } from 'lucide-react';

const CARDS_OPTIONS: Array<{ id: string; name: string; bank: BankName; color: string }> = [
  { id: 'card-shinhan', name: '신한카드 나라사랑카드 체크', bank: '신한은행', color: 'border-blue-500 bg-blue-50/50 text-blue-900' },
  { id: 'card-hana', name: '하나 나라사랑카드 체크', bank: '하나은행', color: 'border-teal-500 bg-teal-50/50 text-teal-900' },
  { id: 'card-ibk', name: 'IBK 나라사랑카드', bank: 'IBK기업은행', color: 'border-indigo-500 bg-indigo-50/50 text-indigo-900' },
];

const SALARY_BANKS: Array<BankName | '기타'> = ['신한은행', '하나은행', 'IBK기업은행', '기타'];
const MILITARY_BRANCHES = ['육군', '해군', '공군', '해병대', '기타'] as const;

export default function ProfilePage() {
  const router = useRouter();
  const [profile, saveProfile] = useUserProfile();
  const [isSaved, setIsSaved] = useState(false);

  const updateProfile = (updater: (prev: UserProfile) => UserProfile) => {
    const next = updater(profile);
    saveProfile(next);
    trackProfileUpdate({
      ownedCardIds: next.owned_card_ids,
      primaryCardId: next.primary_card_id,
      salaryBank: next.salary_bank,
      militaryBranch: next.military_branch,
      hasEnlistmentDate: Boolean(next.enlistment_date),
    });
    setIsSaved(false);
  };

  const handleToggleCard = (cardId: string) => {
    updateProfile((prev) => {
      const exists = prev.owned_card_ids.includes(cardId);
      const updatedCards = exists
        ? prev.owned_card_ids.filter((id) => id !== cardId)
        : [...prev.owned_card_ids, cardId];
      const updatedPrimary =
        exists && prev.primary_card_id === cardId ? null : prev.primary_card_id;
      return {
        ...prev,
        owned_card_ids: updatedCards,
        primary_card_id: updatedPrimary,
      };
    });
  };

  const handleSelectPrimaryCard = (cardId: string) => {
    updateProfile((prev) => {
      const isDeselecting = prev.primary_card_id === cardId;
      if (isDeselecting) {
        return { ...prev, primary_card_id: null };
      }
      const nextOwned = prev.owned_card_ids.includes(cardId)
        ? prev.owned_card_ids
        : [...prev.owned_card_ids, cardId];
      return {
        ...prev,
        owned_card_ids: nextOwned,
        primary_card_id: cardId,
      };
    });
  };

  const handleSave = () => {
    saveProfile(profile);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleReset = () => {
    if (confirm('입력한 카드와 급여은행 정보를 모두 지울까요?')) {
      saveProfile(DEFAULT_USER_PROFILE);
      setIsSaved(true);
    }
  };

  return (
    <div className="p-4 space-y-6">
      {/* 뒤로가기 및 제목 */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 font-semibold p-1"
        >
          <ArrowLeft className="w-4 h-4" />
          돌아가기
        </button>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-[11px] text-slate-600 hover:text-red-600 font-medium transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          모두 지우기
        </button>
      </div>

      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          내 카드와 급여은행
        </h1>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
          가진 카드와 급여은행을 알려주시면 받을 수 있는 혜택을 바로 추려드려요.
        </p>
      </div>

      {/* 중요 정책 고지 Alert */}
      <div className="p-3.5 bg-indigo-50/80 border border-indigo-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-indigo-950">
        <AlertCircle className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed">
          입력한 정보는 이 기기에만 저장돼요. 실제 계좌와 연결되지 않으며, 맞춤 혜택을 찾기 위한 용도로만 쓰여요.
        </p>
      </div>

      {/* 1. 주로 쓰는 나라사랑카드 선택 (단일 선택) */}
      <div className="space-y-2">
        <div>
          <label className="block text-xs font-bold text-slate-900">
            주로 쓰는 나라사랑카드 (1개만 선택)
          </label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            고른 카드 혜택을 더 우선해서 추천하고, 홈에서 바로 몰아볼 수 있어요.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {CARDS_OPTIONS.map((c) => {
            const isPrimary = profile.primary_card_id === c.id;
            const shortLabel =
              c.bank === '신한은행'
                ? '신한'
                : c.bank === '하나은행'
                ? '하나'
                : 'IBK';
            return (
              <button
                key={`primary-${c.id}`}
                type="button"
                onClick={() => handleSelectPrimaryCard(c.id)}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1 ${
                  isPrimary
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isPrimary && <Star className="w-3.5 h-3.5 fill-current shrink-0" />}
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-2. 보유 나라사랑카드 선택 */}
      <div className="space-y-2.5">
        <label className="block text-xs font-bold text-slate-900">
          가지고 있는 나라사랑카드 (여러 개 고를 수 있어요)
        </label>
        <div className="space-y-2">
          {CARDS_OPTIONS.map((c) => {
            const isChecked = profile.owned_card_ids.includes(c.id);
            return (
              <div
                key={c.id}
                onClick={() => handleToggleCard(c.id)}
                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                  isChecked
                    ? `${c.color} shadow-xs`
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                }`}
              >
                <div>
                  <span className="text-xs font-bold block">{c.name}</span>
                  <span className="text-[11px] opacity-75 font-medium">{c.bank}</span>
                </div>
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                    isChecked
                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {isChecked && <Check className="w-3.5 h-3.5" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 군 급여 이체 은행 */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-900">
          군 급여를 받는 은행
        </label>
        <div className="grid grid-cols-2 gap-2">
          {SALARY_BANKS.map((bank) => {
            const isSelected = profile.salary_bank === bank;
            return (
              <button
                key={bank}
                type="button"
                onClick={() => {
                  updateProfile((prev) => ({
                    ...prev,
                    salary_bank: prev.salary_bank === bank ? null : bank,
                  }));
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                  isSelected
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {bank}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. 소속 군 선택 */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-900">
          소속 군
        </label>
        <div className="flex gap-1.5 flex-wrap">
          {MILITARY_BRANCHES.map((branch) => {
            const isSelected = profile.military_branch === branch;
            return (
              <button
                key={branch}
                type="button"
                onClick={() => {
                  updateProfile((prev) => ({
                    ...prev,
                    military_branch: prev.military_branch === branch ? null : branch,
                  }));
                }}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {branch}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 입대 날짜 */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-900">
          입대일
        </label>
        <input
          type="date"
          value={profile.enlistment_date || ''}
          onChange={(e) => {
            updateProfile((prev) => ({ ...prev, enlistment_date: e.target.value || null }));
          }}
          className="w-full bg-white text-slate-900 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
        />
      </div>

      {/* 5. 저장 버튼 및 토스트 */}
      <div className="pt-2">
        <button
          onClick={handleSave}
          className="w-full py-3.5 bg-[#4F46E5] hover:bg-indigo-700 active:scale-[0.99] text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
        >
          <span>내 조건 저장하기</span>
        </button>

        {isSaved && (
          <div className="mt-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium text-center flex items-center justify-center gap-1.5 animate-in fade-in duration-200">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>저장했어요. 이제 내 조건에 맞는 혜택을 볼 수 있어요.</span>
          </div>
        )}
      </div>
    </div>
  );
}

