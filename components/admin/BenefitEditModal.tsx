'use client';

import React, { useState } from 'react';
import { Benefit, BankName, BenefitType, SpendTier } from '@/types';
import { X, Plus, Trash2, Save, CheckCircle2 } from 'lucide-react';

interface BenefitEditModalProps {
  benefit: Benefit | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: Benefit) => Promise<void>;
}

const BENEFIT_TYPES: Array<{ value: BenefitType; label: string }> = [
  { value: 'cashback', label: '캐시백 (cashback)' },
  { value: 'billing_discount', label: '청구할인 (billing_discount)' },
  { value: 'discount', label: '현장할인 (discount)' },
  { value: 'instant_discount', label: '즉시할인 (instant_discount)' },
  { value: 'fixed_price', label: '균일가 구매 (fixed_price)' },
  { value: 'fixed_discount', label: '정액 할인 (fixed_discount)' },
  { value: 'points', label: '포인트 적립 (points)' },
  { value: 'free_item', label: '무료 제공 (free_item)' },
  { value: 'free_access', label: '무료 이용권 (free_access)' },
  { value: 'coupon', label: '할인 쿠폰 (coupon)' },
  { value: 'insurance', label: '무료 보험 (insurance)' },
];

function BenefitEditModalInner({
  benefit,
  onClose,
  onSave,
}: {
  benefit: Benefit;
  onClose: () => void;
  onSave: (updated: Benefit) => Promise<void>;
}) {
  const [form, setForm] = useState<Benefit>(() => ({
    ...benefit,
    special_rules: {
      ...benefit.special_rules,
      spend_tiers: benefit.special_rules.spend_tiers ? [...benefit.special_rules.spend_tiers] : [],
      conditions: { ...(benefit.special_rules.conditions || {}) },
    },
  }));

  const [tagsInput, setTagsInput] = useState(() => benefit.search_tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // 기본 필드 변경
  const handleChange = <K extends keyof Benefit>(field: K, value: Benefit[K]) => {
    setForm((prev) => {
      if (field === 'bank_name') {
        const bank = value as BankName;
        const mappedCardId =
          bank === '신한은행' ? 'card-shinhan' : bank === '하나은행' ? 'card-hana' : 'card-ibk';
        return { ...prev, bank_name: bank, card_id: mappedCardId };
      }
      return { ...prev, [field]: value };
    });
  };

  // 특수 규칙 변경
  const handleRuleChange = (ruleKey: string, value: unknown) => {
    setForm((prev) => ({
      ...prev,
      special_rules: {
        ...prev.special_rules,
        [ruleKey]: value,
      },
    }));
  };

  // 조건 변경
  const handleConditionChange = (conditionKey: string, value: boolean) => {
    setForm((prev) => ({
      ...prev,
      special_rules: {
        ...prev.special_rules,
        conditions: {
          ...(prev.special_rules.conditions || {}),
          [conditionKey]: value,
        },
      },
    }));
  };

  // 실적 구간 행 추가
  const handleAddSpendTier = () => {
    setForm((prev) => {
      const current = prev.special_rules.spend_tiers || [];
      const lastTier = current[current.length - 1];
      const nextMin = lastTier ? (lastTier.max_spend || (lastTier.min_spend || 0) + 100000) : 100000;

      const newTier: SpendTier = {
        min_spend: nextMin,
        max_spend: nextMin + 200000,
        monthly_cap: 5000,
        eligible: true,
      };

      return {
        ...prev,
        special_rules: {
          ...prev.special_rules,
          spend_tiers: [...current, newTier],
        },
      };
    });
  };

  // 실적 구간 행 삭제
  const handleRemoveSpendTier = (index: number) => {
    setForm((prev) => {
      const current = prev.special_rules.spend_tiers || [];
      return {
        ...prev,
        special_rules: {
          ...prev.special_rules,
          spend_tiers: current.filter((_, i) => i !== index),
        },
      };
    });
  };

  // 실적 구간 행 수정
  const handleUpdateSpendTier = <K extends keyof SpendTier>(index: number, key: K, value: SpendTier[K]) => {
    setForm((prev) => {
      const current = [...(prev.special_rules.spend_tiers || [])];
      current[index] = { ...current[index], [key]: value };
      return {
        ...prev,
        special_rules: {
          ...prev.special_rules,
          spend_tiers: current,
        },
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      const toSave: Benefit = {
        ...form,
        search_tags: parsedTags,
      };

      await onSave(toSave);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1000);
    } catch (e) {
      console.error(e);
      alert('혜택 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="w-full max-w-3xl bg-white rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 모달 헤더 */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              혜택 상세 정보 수정 (Supabase 동기화)
            </h2>
            <span className="text-xs text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded font-mono">
              ID: {benefit.id || '새 혜택'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-600 hover:text-slate-700 hover:bg-slate-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 폼 본문 */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 기본 정보 세션 */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              1. 기본 정보 및 검색 키워드
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">발급 은행</label>
                <select
                  value={form.bank_name}
                  onChange={(e) => handleChange('bank_name', e.target.value as BankName)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium text-slate-800"
                >
                  <option value="신한은행">신한은행</option>
                  <option value="하나은행">하나은행</option>
                  <option value="IBK기업은행">IBK기업은행</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">혜택 제목</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">상세 설명 (약관 문구)</label>
              <textarea
                rows={3}
                required
                value={form.detail}
                onChange={(e) => handleChange('detail', e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs text-slate-800 leading-relaxed font-normal"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  검색 태그 (쉼표로 구분)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="PX, 군마트, 편의점, 배달"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  기본 실적 기준값 (base_performance)
                </label>
                <input
                  type="number"
                  step="10000"
                  value={form.base_performance}
                  onChange={(e) => handleChange('base_performance', Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium text-slate-800"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* 구조화 규칙 세션 */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              2. 구조화 혜택 규칙 (special_rules JSONB)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">혜택 유형</label>
                <select
                  value={form.special_rules.benefit_type || 'cashback'}
                  onChange={(e) => handleRuleChange('benefit_type', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-2.5 py-2 rounded-xl text-xs font-medium"
                >
                  {BENEFIT_TYPES.map((bt) => (
                    <option key={bt.value} value={bt.value}>
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">할인/캐시백율 (%)</label>
                <input
                  type="number"
                  value={form.special_rules.rate_percent ?? ''}
                  onChange={(e) => handleRuleChange('rate_percent', e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="20"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">월 최대 한도 (원)</label>
                <input
                  type="number"
                  step="1000"
                  value={form.special_rules.monthly_cap ?? ''}
                  onChange={(e) => handleRuleChange('monthly_cap', e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="5000"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">월 이용 횟수 한도</label>
                <input
                  type="number"
                  value={form.special_rules.monthly_count_limit ?? ''}
                  onChange={(e) => handleRuleChange('monthly_count_limit', e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="5"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs font-medium"
                />
              </div>
            </div>

            {/* 조건 스위치 체크박스 */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={!!form.special_rules.spend_requirement_waived}
                  onChange={(e) => handleRuleChange('spend_requirement_waived', e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>전월 실적 조건 면제</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={!!form.special_rules.conditions?.military_pay_transfer}
                  onChange={(e) => handleConditionChange('military_pay_transfer', e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>군 급여 이체 조건</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={!!form.special_rules.conditions?.military_pay_transfer_waives_spend}
                  onChange={(e) =>
                    handleConditionChange('military_pay_transfer_waives_spend', e.target.checked)
                  }
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>군 급여 이체 시 실적 면제</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={form.special_rules.limit_scope === 'card_life_service_integrated'}
                  onChange={(e) =>
                    handleRuleChange(
                      'limit_scope',
                      e.target.checked ? 'card_life_service_integrated' : 'benefit'
                    )
                  }
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-amber-900 font-bold">카드 전체 통합 한도 적용</span>
              </label>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* 3. 전월실적 구간 표 편집기 (spend_tiers) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  3. 전월실적 구간별 혜택 표 (spend_tiers)
                </h3>
                <p className="text-[11px] text-slate-600">
                  상세보기 모달에 렌더링될 공식 약관 실적 구간 데이터입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddSpendTier}
                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                구간 추가
              </button>
            </div>

            {form.special_rules.spend_tiers && form.special_rules.spend_tiers.length > 0 ? (
              <div className="space-y-2">
                {form.special_rules.spend_tiers.map((tier, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2 text-xs"
                  >
                    <span className="font-bold text-slate-500 w-6">#{idx + 1}</span>

                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-600">최소:</span>
                      <input
                        type="number"
                        step="10000"
                        value={tier.min_spend ?? 0}
                        onChange={(e) => handleUpdateSpendTier(idx, 'min_spend', Number(e.target.value))}
                        className="w-24 bg-white border border-slate-200 px-2 py-1 rounded-lg text-xs"
                      />
                      <span className="text-slate-600">원 이상</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-600">최대:</span>
                      <input
                        type="number"
                        step="10000"
                        value={tier.max_spend ?? ''}
                        onChange={(e) =>
                          handleUpdateSpendTier(
                            idx,
                            'max_spend',
                            e.target.value ? Number(e.target.value) : undefined
                          )
                        }
                        placeholder="제한없음"
                        className="w-24 bg-white border border-slate-200 px-2 py-1 rounded-lg text-xs"
                      />
                      <span className="text-slate-600">원 미만</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-600">월 한도:</span>
                      <input
                        type="number"
                        step="1000"
                        value={tier.monthly_cap ?? ''}
                        onChange={(e) =>
                          handleUpdateSpendTier(
                            idx,
                            'monthly_cap',
                            e.target.value ? Number(e.target.value) : undefined
                          )
                        }
                        placeholder="금액"
                        className="w-24 bg-white border border-slate-200 px-2 py-1 rounded-lg text-xs font-bold text-blue-600"
                      />
                      <span className="text-slate-600">원</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveSpendTier(idx)}
                      className="ml-auto p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-600">
                등록된 별도 실적 구간이 없습니다. (단일 조건이 적용됩니다)
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">적용 주의 메모 (rule_notes)</label>
            <input
              type="text"
              value={form.special_rules.rule_notes || ''}
              onChange={(e) => handleRuleChange('rule_notes', e.target.value)}
              placeholder="예: 국군의 날 30% 특별 할인 및 일부 온라인 결제 제외"
              className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800"
            />
          </div>
        </form>

        {/* 모달 푸터 */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl transition-colors"
          >
            취소
          </button>

          <div className="flex items-center gap-2">
            {saveSuccess && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" /> 저장 완료!
              </span>
            )}
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? '저장 중...' : 'Supabase 및 로컬 저장'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BenefitEditModal({ benefit, isOpen, onClose, onSave }: BenefitEditModalProps) {
  if (!isOpen || !benefit) return null;
  return <BenefitEditModalInner key={benefit.id || 'new'} benefit={benefit} onClose={onClose} onSave={onSave} />;
}

