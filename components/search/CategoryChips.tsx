'use client';

import React from 'react';

interface CategoryChipsProps {
  selectedCategory: string;
  onChange: (category: string) => void;
}

const CATEGORIES = [
  'ALL',
  'PX/군마트',
  '대중교통',
  '편의점',
  '카페/외식',
  '배달/쇼핑',
  'OTT/디지털',
  '문화/여가',
  '도서/어학',
  '통신/보험',
];

export function CategoryChips({ selectedCategory, onChange }: CategoryChipsProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all border ${
              isSelected
                ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm shadow-indigo-500/20'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {cat === 'ALL' ? '전체 카테고리' : cat}
          </button>
        );
      })}
    </div>
  );
}

