'use client';

import React from 'react';
import { UserProfile } from '@/types';
import { CreditCard, Landmark, Check } from 'lucide-react';
import Link from 'next/link';

interface ProfileFilterBarProps {
  profile: UserProfile | null;
  ownedOnly: boolean;
  salaryTransferOnly: boolean;
  onToggleOwnedOnly: () => void;
  onToggleSalaryTransferOnly: () => void;
}

export function ProfileFilterBar({
  profile,
  ownedOnly,
  salaryTransferOnly,
  onToggleOwnedOnly,
  onToggleSalaryTransferOnly,
}: ProfileFilterBarProps) {
  const ownedCount = profile?.owned_card_ids?.length || 0;
  const salaryBank = profile?.salary_bank;

  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
      {/* 보유 카드 필터 버튼 */}
      <button
        onClick={onToggleOwnedOnly}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border shrink-0 ${
          ownedOnly
            ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-xs'
            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
        }`}
      >
        <CreditCard className="w-3.5 h-3.5" />
        <span>내 카드만 보기</span>
        {ownedCount > 0 ? (
          <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] flex items-center justify-center font-bold">
            {ownedCount}
          </span>
        ) : (
          <Link href="/profile" className="underline text-[10px] text-blue-600 ml-0.5" onClick={(e) => e.stopPropagation()}>
            고르기
          </Link>
        )}
        {ownedOnly && <Check className="w-3 h-3 text-blue-600 ml-0.5" />}
      </button>

      {/* 급여 이체 은행 필터 버튼 */}
      <button
        onClick={onToggleSalaryTransferOnly}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border shrink-0 ${
          salaryTransferOnly
            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-xs'
            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
        }`}
      >
        <Landmark className="w-3.5 h-3.5" />
        <span>
          {salaryBank ? `${salaryBank} 급여 우대만` : '급여 우대만 보기'}
        </span>
        {salaryTransferOnly && <Check className="w-3 h-3 text-emerald-600 ml-0.5" />}
      </button>
    </div>
  );
}

