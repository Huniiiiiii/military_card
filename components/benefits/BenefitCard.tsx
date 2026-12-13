'use client';

import React from 'react';
import { Benefit } from '@/types';
import { formatBenefit } from '@/lib/benefit-calculator';
import { ChevronRight, CalendarCheck, Sparkles } from 'lucide-react';

interface BenefitCardProps {
  benefit: Benefit;
  onSelect: (benefit: Benefit) => void;
}

export function BenefitCard({ benefit, onSelect }: BenefitCardProps) {
  const summary = formatBenefit(benefit);

  // 은행별 테마 스타일
  const bankTheme =
    benefit.bank_name === '신한은행'
      ? {
          badge: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-600',
          hoverBorder: 'hover:border-blue-300',
        }
      : benefit.bank_name === '하나은행'
      ? {
          badge: 'bg-teal-50 text-teal-700 border-teal-200',
          dot: 'bg-teal-600',
          hoverBorder: 'hover:border-teal-300',
        }
      : {
          badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          dot: 'bg-indigo-600',
          hoverBorder: 'hover:border-indigo-300',
        };

  return (
    <div
      onClick={() => onSelect(benefit)}
      className={`group bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 ${bankTheme.hoverBorder} active:scale-[0.99]`}
    >
      <div>
        {/* 상단: 카드사 뱃지 & 할인율 텍스트 */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold border flex items-center gap-1 ${bankTheme.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${bankTheme.dot}`} />
              {benefit.bank_name.replace('은행', '')}
            </span>
            {benefit.special_rules.limit_scope === 'card_life_service_integrated' && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                통합한도
              </span>
            )}
          </div>

          {summary.rateDisplayText && (
            <span className="text-xs font-extrabold text-blue-600 bg-blue-50/80 px-2 py-0.5 rounded-full">
              {summary.rateDisplayText}
            </span>
          )}
        </div>

        {/* 혜택 제목 */}
        <h3 className="font-bold text-slate-900 text-sm leading-snug group-hover:text-blue-600 transition-colors">
          {benefit.title}
        </h3>

        {/* 혜택 설명 요약 (2줄 클램프) */}
        <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
          {benefit.detail}
        </p>
      </div>

      {/* 하단: 실적 조건 범위 & 최대 혜택 한도 */}
      <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs">
          {/* 전월실적 요약 문구 */}
          <div className="flex items-center gap-1 text-slate-600 font-medium">
            <CalendarCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>{summary.performanceRangeText}</span>
          </div>

          {/* 최대 월 혜택 문구 */}
          <div className="flex items-center gap-1 font-bold text-slate-900 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{summary.maxBenefitText}</span>
          </div>
        </div>

        {/* 조건 및 추가 뱃지 목록 */}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1 flex-wrap">
            {summary.badgeList.map((badge, idx) => (
              <span
                key={idx}
                className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  badge.variant === 'blue'
                    ? 'bg-blue-50 text-blue-700'
                    : badge.variant === 'green'
                    ? 'bg-emerald-50 text-emerald-700'
                    : badge.variant === 'amber'
                    ? 'bg-amber-50 text-amber-700'
                    : badge.variant === 'purple'
                    ? 'bg-purple-50 text-purple-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {badge.label}
              </span>
            ))}
          </div>

          <span className="text-[11px] text-slate-600 font-medium flex items-center group-hover:text-blue-600">
            상세
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </div>
  );
}
