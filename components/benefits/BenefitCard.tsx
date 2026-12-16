'use client';

import React, { useState } from 'react';
import { BankName, Benefit } from '@/types';
import {
  formatBenefit,
  getMilitaryPayInfo,
  NO_PERFORMANCE_REQUIREMENT_TEXT,
} from '@/lib/benefit-calculator';
import {
  Landmark,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronUp,
  ChevronDown,
  Heart,
  ChevronRight,
} from 'lucide-react';

interface BenefitCardProps {
  benefit: Benefit;
  isBestMatch?: boolean;
  defaultExpanded?: boolean;
  isFavorite?: boolean;
  salaryBank?: BankName | '기타' | null;
  onToggleFavorite?: (id: string) => void;
  onSelect: (benefit: Benefit) => void;
}

function getCardDisplayName(benefit: Benefit): string {
  if (benefit.bank_name === 'IBK기업은행') return 'IBK 나라사랑카드';
  if (benefit.bank_name === '신한은행') return '신한 나라사랑카드';
  if (benefit.bank_name === '하나은행') return '하나 나라사랑카드';
  return `${benefit.bank_name} 나라사랑카드`;
}

function getRateBadgeParts(benefit: Benefit): { main: string; sub: string } {
  const rules = benefit.special_rules || {};
  const rate = rules.special_rate_percent || rules.rate_percent;

  if (rate && rate > 0) {
    const sub =
      rules.benefit_type === 'cashback'
        ? '캐시백'
        : rules.benefit_type === 'instant_discount'
        ? '현장할인'
        : rules.benefit_type === 'points'
        ? '포인트 적립'
        : '청구할인';
    return { main: `${rate}%`, sub };
  }

  if (rules.fixed_price && rules.fixed_price > 0) {
    return { main: `${rules.fixed_price.toLocaleString()}원`, sub: '균일가' };
  }

  if (rules.fixed_discount && rules.fixed_discount > 0) {
    return { main: `${rules.fixed_discount.toLocaleString()}원`, sub: '정액할인' };
  }

  if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    return { main: '무료', sub: '이용 혜택' };
  }

  if (rules.benefit_type === 'insurance') {
    return { main: '무료', sub: '보험 보장' };
  }

  return { main: '혜택', sub: '자세히 보기' };
}

export function BenefitCard({
  benefit,
  isBestMatch = false,
  defaultExpanded = false,
  isFavorite = false,
  salaryBank = null,
  onToggleFavorite,
  onSelect,
}: BenefitCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const summary = formatBenefit(benefit);
  const militaryPay = getMilitaryPayInfo(benefit);
  const isMySalaryBank = Boolean(
    salaryBank && salaryBank !== '기타' && benefit.bank_name === salaryBank
  );
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};
  const rateParts = getRateBadgeParts(benefit);

  const isAlwaysWaived = rules.spend_requirement_waived === true;
  const isMilitaryPayWaived =
    Boolean(cond.military_pay_transfer_waives_spend) ||
    Boolean(cond.military_pay_transfer_may_waive_spend);

  // 군급여 실적 면제는 프로필에 해당 은행을 급여은행으로 등록한 사용자에게만 바로 면제 안내 표시
  const isWaivedOrFree = isAlwaysWaived || (isMilitaryPayWaived && isMySalaryBank);

  const hasSpendRequirement =
    !isWaivedOrFree && summary.performanceRangeText !== NO_PERFORMANCE_REQUIREMENT_TEXT;

  const iconTheme =
    benefit.bank_name === 'IBK기업은행'
      ? 'bg-blue-50 text-blue-600'
      : benefit.bank_name === '신한은행'
      ? 'bg-indigo-50 text-indigo-600'
      : 'bg-amber-50 text-amber-600';

  return (
    <div
      className={`bg-white rounded-2xl overflow-hidden transition-all ${
        isBestMatch
          ? 'border border-[#4F46E5]/50 ring-1 ring-[#4F46E5]/15 shadow-sm'
          : 'border border-slate-200/80 shadow-xs hover:border-slate-300'
      }`}
    >
      <div className="p-4">
        {(isBestMatch || militaryPay.isRelated) && (
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {isBestMatch && (
              <span className="inline-block px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold">
                최대 혜택 추천
              </span>
            )}
            {militaryPay.isRelated && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  isMySalaryBank
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                    : 'bg-sky-50 text-sky-700 border border-sky-200/80'
                }`}
              >
                <Banknote className="w-3 h-3 shrink-0" />
                <span>{militaryPay.label}</span>
                {isMySalaryBank && <span className="text-emerald-600">· 내 급여은행</span>}
              </span>
            )}
          </div>
        )}
        {/* 상단 카드 정보 & 할인율 */}
        <div className="flex items-start justify-between gap-3">
          <div
            onClick={() => onSelect(benefit)}
            className="flex items-center gap-3 min-w-0 cursor-pointer group"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconTheme}`}
            >
              <Landmark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-extrabold text-slate-900 truncate group-hover:text-[#4F46E5] transition-colors">
                {getCardDisplayName(benefit)}
              </h3>
              <p className="text-xs text-slate-500 truncate mt-0.5">{benefit.title}</p>
            </div>
          </div>

          <div className="flex items-start gap-2 shrink-0">
            <div className="text-right">
              <div
                className={`text-[22px] font-black leading-none tracking-tight ${
                  isBestMatch ? 'text-[#4F46E5]' : 'text-slate-900'
                }`}
              >
                {rateParts.main}
              </div>
              <div className="text-[11px] font-medium text-slate-400 mt-1">
                {rateParts.sub}
              </div>
            </div>

            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(benefit.id);
                }}
                className={`p-1 rounded-full transition-colors ${
                  isFavorite
                    ? 'text-rose-500 bg-rose-50'
                    : 'text-slate-300 hover:text-slate-500'
                }`}
                aria-label="혜택 찜하기"
              >
                <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>
        </div>

        {/* 조건 안내 박스 */}
        {isWaivedOrFree ? (
          <div className="mt-3.5 bg-[#ECFDF5] border border-[#D1FAE5] rounded-xl p-3.5">
            <div className="flex items-center gap-1.5 text-[#047857] font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>실적 면제 혜택</span>
            </div>
            <p className="text-xs text-[#059669] mt-1 leading-relaxed">
              {rules.spend_requirement_waived
                ? '지난달 실적과 상관없이 바로 받을 수 있어요.'
                : '군 급여를 이 은행으로 받으면 지난달 실적이 없어도 돼요.'}
            </p>
          </div>
        ) : hasSpendRequirement ? (
          <div className="mt-3.5 bg-[#F8FAFC] border border-slate-100 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-xs font-medium text-slate-600">
              {summary.performanceRangeText}일 때 받을 수 있어요
            </span>
          </div>
        ) : (
          <div className="mt-3.5 bg-[#F8FAFC] border border-slate-100 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
            <span className="text-xs font-medium text-slate-600 truncate">
              {rules.rule_notes ||
                (militaryPay.isRelated
                  ? militaryPay.description
                  : '나라사랑카드로 결제하면 바로 적용돼요')}
            </span>
          </div>
        )}

        {/* 상세 토글 영역 */}
        <div className="mt-3.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <span>{isExpanded ? '한도·가맹점 접기' : '한도·가맹점 미리보기'}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {isExpanded && (
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400 shrink-0">할인 한도</span>
                <span className="font-bold text-slate-800 text-right">
                  {summary.maxBenefitText}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-400 shrink-0">대상 가맹점</span>
                <span className="font-semibold text-slate-800 text-right leading-relaxed">
                  {benefit.search_tags && benefit.search_tags.length > 0
                    ? benefit.search_tags.slice(0, 5).join(', ')
                    : benefit.detail}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                {benefit.detail}
              </p>
              <button
                type="button"
                onClick={() => onSelect(benefit)}
                className="w-full mt-1 py-2 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 text-[#4F46E5] font-bold text-xs flex items-center justify-center gap-1 transition-colors"
              >
                <span>실적별 한도와 조건 자세히 보기</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
