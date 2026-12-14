'use client';

import React from 'react';
import { BankName, Benefit, CardRule } from '@/types';
import { formatCurrencyKorean, formatBenefit, getMilitaryPayInfo } from '@/lib/benefit-calculator';
import { X, AlertTriangle, ShieldCheck, Tag, Info, Banknote } from 'lucide-react';

interface BenefitDetailModalProps {
  benefit: Benefit | null;
  cardRules: CardRule[];
  salaryBank?: BankName | '기타' | null;
  onClose: () => void;
}

export function BenefitDetailModal({
  benefit,
  cardRules,
  salaryBank = null,
  onClose,
}: BenefitDetailModalProps) {
  if (!benefit) return null;

  const summary = formatBenefit(benefit);
  const militaryPay = getMilitaryPayInfo(benefit);
  const isMySalaryBank = Boolean(
    salaryBank && salaryBank !== '기타' && benefit.bank_name === salaryBank
  );
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};
  const isMilitaryPayWaivedForMe =
    isMySalaryBank &&
    Boolean(cond.military_pay_transfer_waives_spend || cond.military_pay_transfer_may_waive_spend);
  const spendTiers = rules.spend_tiers || [];
  const purchaseTiers = rules.purchase_tiers || [];

  // 이 카드의 통합 한도 규칙 찾기 (Supabase UUID / Mock card_id 모두 호환)
  const relevantCardRule = cardRules.find(
    (cr) => cr.card_id === benefit.card_id || cr.bank_name === benefit.bank_name
  );
  const isIntegratedCapApplied = rules.limit_scope === 'card_life_service_integrated';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom-6 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 헤더 */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-700">
              {benefit.bank_name}
            </span>
            <span className="text-xs text-slate-600 font-medium">상세 혜택 안내</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-600 hover:text-slate-700 hover:bg-slate-200/60 rounded-full transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 모달 본문 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-slate-800">
          {/* 제목 및 핵심 요약 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                {benefit.title}
              </h2>
              {summary.rateDisplayText && (
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-blue-600 text-white shrink-0">
                  {summary.rateDisplayText}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 mt-2 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
              {benefit.detail}
            </p>
          </div>

          {/* 핵심 요약 하이라이트 카드 */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-100/80">
              <span className="text-[11px] font-semibold text-blue-600 block">전월 실적 조건</span>
              <span className="text-xs font-bold text-blue-950 mt-0.5 block">
                {isMilitaryPayWaivedForMe
                  ? `실적 면제 (기본: ${summary.performanceRangeText})`
                  : summary.performanceRangeText}
              </span>
            </div>
            <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-100/80">
              <span className="text-[11px] font-semibold text-amber-700 block">최대 제공 한도</span>
              <span className="text-xs font-bold text-amber-950 mt-0.5 block">
                {summary.maxBenefitText}
              </span>
            </div>
          </div>

          {/* 군 급여 이체 관련 안내 */}
          {militaryPay.isRelated && (
            <div
              className={`rounded-xl p-3 flex items-start gap-2.5 border ${
                isMySalaryBank
                  ? 'bg-emerald-50/80 border-emerald-200/80'
                  : 'bg-sky-50/80 border-sky-200/80'
              }`}
            >
              <Banknote
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isMySalaryBank ? 'text-emerald-600' : 'text-sky-600'
                }`}
              />
              <div>
                <span
                  className={`text-xs font-bold block ${
                    isMySalaryBank ? 'text-emerald-900' : 'text-sky-900'
                  }`}
                >
                  {militaryPay.label}
                  {isMySalaryBank && ' · 내 급여은행 적용'}
                </span>
                <p
                  className={`text-[11px] mt-0.5 leading-relaxed ${
                    isMySalaryBank ? 'text-emerald-800' : 'text-sky-800'
                  }`}
                >
                  {militaryPay.description}
                </p>
              </div>
            </div>
          )}

          {/* 1. 전월실적 구간별 상세 혜택 표 (spend_tiers) */}
          {spendTiers.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  전월 실적 구간별 혜택 표
                </h3>
                <span className="text-[10px] text-slate-600">공식 약관 기준</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                      <th className="py-2 px-3">전월 이용 실적</th>
                      <th className="py-2 px-3 text-right">월 최대 혜택</th>
                      <th className="py-2 px-3 text-right">이용 횟수/조건</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {spendTiers.map((tier, idx) => {
                      const minText =
                        tier.min_spend !== undefined
                          ? formatCurrencyKorean(tier.min_spend)
                          : '0원';
                      const maxText =
                        tier.max_spend !== undefined
                          ? ` ~ ${formatCurrencyKorean(tier.max_spend)} 미만`
                          : ' 이상';

                      const capText =
                        tier.monthly_cap !== undefined
                          ? `월 최대 ${tier.monthly_cap.toLocaleString()}원`
                          : tier.eligible
                          ? '혜택 적용'
                          : '-';

                      const countText = tier.monthly_count_limit
                        ? `월 ${tier.monthly_count_limit}회`
                        : tier.conditions?.military_pay_transfer
                        ? '급여이체자'
                        : '제한 없음';

                      return (
                        <tr key={idx} className="hover:bg-slate-50/80">
                          <td className="py-2 px-3 font-medium text-slate-800">
                            {minText}
                            {maxText}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-blue-600">
                            {capText}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">
                            {countText}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : rules.spend_requirement_waived ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>이 혜택은 전월 이용 실적에 관계없이 기본 제공되는 혜택입니다.</span>
            </div>
          ) : null}

          {/* 2. 건당 결제금액 구간별 혜택 표 (purchase_tiers) - PX 등 */}
          {purchaseTiers.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  건당 결제금액별 혜택 구간
                </h3>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                      <th className="py-2 px-3">건당 결제 금액</th>
                      <th className="py-2 px-3 text-center">할인율</th>
                      <th className="py-2 px-3 text-right">일/월 한도</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {purchaseTiers.map((pTier, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 text-slate-800 font-medium">
                          {pTier.max_purchase_amount_exclusive
                            ? `${formatCurrencyKorean(pTier.max_purchase_amount_exclusive)} 미만`
                            : `${formatCurrencyKorean(pTier.min_purchase_amount || 0)} 이상`}
                        </td>
                        <td className="py-2 px-3 text-center font-bold text-emerald-600">
                          {pTier.rate_percent}%
                        </td>
                        <td className="py-2 px-3 text-right text-slate-600">
                          일 {pTier.daily_cap?.toLocaleString()}원 / 월 {pTier.monthly_cap?.toLocaleString()}원
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. 카드 전체 통합 월 한도 안내 (card_rules) */}
          {isIntegratedCapApplied && relevantCardRule && (
            <div className="border border-amber-200 bg-amber-50/50 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start gap-2 text-amber-800">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-900">
                    카드 전체 통합 캐시백 한도 적용 혜택
                  </h4>
                  <p className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                    본 혜택은 개별 한도 외에도 카드사의{' '}
                    <strong>라이프 서비스 통합 월 한도</strong> 내에서만 제공됩니다.
                    다른 통합 한도 대상 혜택과 한도를 공유합니다.
                  </p>
                </div>
              </div>

              {/* 통합 한도 구간표 */}
              <div className="bg-white rounded-xl border border-amber-200 overflow-hidden text-xs">
                <div className="bg-amber-100/70 px-3 py-1.5 font-bold text-amber-900 text-[11px] flex justify-between">
                  <span>전월 실적 (카드 전체)</span>
                  <span>통합 월 한도</span>
                </div>
                <div className="divide-y divide-slate-100 px-3 py-1">
                  {relevantCardRule.rules.tiers.map((t, idx) => (
                    <div key={idx} className="flex justify-between py-1.5 text-slate-700 text-xs">
                      <span>
                        {formatCurrencyKorean(t.min_spend)}
                        {t.max_spend ? ` ~ ${formatCurrencyKorean(t.max_spend)} 미만` : ' 이상'}
                      </span>
                      <span className="font-bold text-amber-800">
                        월 {t.monthly_cap.toLocaleString()}원
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. 세부 조건 & 안내 메모 */}
          {rules.rule_notes && (
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-700 block">적용 메모</span>
                <p className="mt-0.5 leading-relaxed">{rules.rule_notes}</p>
              </div>
            </div>
          )}

          {/* 태그 리스트 */}
          <div>
            <span className="text-[11px] font-semibold text-slate-600 block mb-1.5">
              관련 검색 태그
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {benefit.search_tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[11px] font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 모달 푸터 */}
        <div className="p-4 border-t border-slate-100 bg-white sticky bottom-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
}

