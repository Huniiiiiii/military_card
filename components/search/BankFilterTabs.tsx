'use client';

import React from 'react';
import { BankName } from '@/types';

interface BankFilterTabsProps {
  selectedBank: BankName | 'ALL';
  onChange: (bank: BankName | 'ALL') => void;
}

const BANKS: Array<{ id: BankName | 'ALL'; label: string; activeColor: string }> = [
  { id: 'ALL', label: '전체 카드', activeColor: 'bg-slate-900 text-white border-slate-900' },
  { id: '신한은행', label: '신한카드', activeColor: 'bg-blue-600 text-white border-blue-600' },
  { id: '하나은행', label: '하나카드', activeColor: 'bg-teal-600 text-white border-teal-600' },
  { id: 'IBK기업은행', label: 'IBK기업', activeColor: 'bg-indigo-600 text-white border-indigo-600' },
];

export function BankFilterTabs({ selectedBank, onChange }: BankFilterTabsProps) {
  return (
    <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60">
      {BANKS.map((b) => {
        const isSelected = selectedBank === b.id;
        return (
          <button
            key={b.id}
            onClick={() => onChange(b.id)}
            className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
              isSelected
                ? `${b.activeColor} shadow-sm`
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {b.label}
          </button>
        );
      })}
    </div>
  );
}

