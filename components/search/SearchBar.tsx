'use client';

import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSelectTag?: (tag: string) => void;
}

const QUICK_TAGS = ['PX', '대중교통', '배달의민족', '스타벅스', '넷플릭스', '편의점'];

export function SearchBar({ value, onChange, onSelectTag }: SearchBarProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 w-4 h-4 text-slate-600 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="가맹점, 혜택 키워드 검색 (예: PX, 배달, 교통)"
          className="w-full bg-slate-100/90 text-slate-900 placeholder:text-slate-600 pl-10 pr-9 py-2.5 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all border border-transparent focus:border-blue-400"
        />
        {value && (
          <button
            onClick={() => onChange('')}
            className="absolute right-3 p-0.5 text-slate-600 hover:text-slate-600 rounded-full"
            aria-label="검색어 지우기"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 추천 빠른 검색 태그 */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <span className="text-[11px] font-medium text-slate-600 shrink-0">추천:</span>
        {QUICK_TAGS.map((tag) => (
          <button
            key={tag}
            onClick={() => onSelectTag?.(tag)}
            className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-600 shrink-0 transition-colors border border-slate-200/60"
          >
            #{tag}
          </button>
        ))}
      </div>
    </div>
  );
}

