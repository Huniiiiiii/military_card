import { BankName, Benefit, FormattedBenefitSummary, UserProfile } from '@/types';

/**
 * 금액 숫자를 '만원' 단위 친화적 문자열로 변환 (예: 100000 -> "10만원", 250000 -> "25만원", 1000000 -> "100만원")
 */
export function formatCurrencyKorean(amount: number): string {
  if (amount === 0) return '0원';
  if (amount >= 10000) {
    const man = Math.floor(amount / 10000);
    const remainder = amount % 10000;
    if (remainder === 0) {
      return `${man}만원`;
    }
    return `${man}만 ${remainder.toLocaleString()}원`;
  }
  return `${amount.toLocaleString()}원`;
}

/**
 * 금액을 단순 세자리 콤마 문자열로 변환 (예: 5000 -> "5,000원")
 */
export function formatKRW(amount: number): string {
  return `${amount.toLocaleString()}원`;
}

export const NO_PERFORMANCE_REQUIREMENT_TEXT = '실적 조건 없음';

/**
 * 전월실적 조건 범위 텍스트 생성 (약관 데이터 기반)
 */
export function getPerformanceRangeText(benefit: Benefit): string {
  const rules = benefit.special_rules || {};

  if (rules.spend_requirement_waived === true) {
    return NO_PERFORMANCE_REQUIREMENT_TEXT;
  }

  const spendTiers = rules.spend_tiers;
  if (spendTiers && spendTiers.length > 0) {
    // 군급여 이체 전용 우대 구간을 제외한 기본 전월실적 구간 우선 계산
    const defaultTiers = spendTiers.filter((t) => !t.conditions?.military_pay_transfer);
    const targetTiers = defaultTiers.length > 0 ? defaultTiers : spendTiers;

    const minSpends = targetTiers
      .map((t) => t.min_spend)
      .filter((s): s is number => s !== undefined);
    const maxSpends = targetTiers
      .map((t) => t.max_spend)
      .filter((s): s is number => s !== undefined);

    const min = minSpends.length > 0 ? Math.min(...minSpends) : 0;
    const max = maxSpends.length > 0 ? Math.max(...maxSpends) : null;

    if (min === 0 && (max === null || max === undefined)) {
      return NO_PERFORMANCE_REQUIREMENT_TEXT;
    }

    if (max !== null && max > min) {
      const minText = min === 0 ? '0' : formatCurrencyKorean(min).replace('원', '');
      const maxText = formatCurrencyKorean(max);
      return `지난달 실적 ${minText}~${maxText}`;
    }

    if (min > 0) {
      return `지난달 실적 ${formatCurrencyKorean(min)} 이상`;
    }
  }

  if (rules.min_spend && rules.min_spend > 0) {
    return `지난달 실적 ${formatCurrencyKorean(rules.min_spend)} 이상`;
  }

  if (benefit.base_performance && benefit.base_performance > 0) {
    return `지난달 실적 ${formatCurrencyKorean(benefit.base_performance)} 이상`;
  }

  return NO_PERFORMANCE_REQUIREMENT_TEXT;
}

/**
 * 최대 혜택 요약 텍스트 생성 (약관 수치 엄격 반영, 임의 수치 생성 금지)
 */
export function getMaxBenefitText(benefit: Benefit): string {
  const rules = benefit.special_rules || {};

  // 1. 월 한도가 직접 명시된 경우
  if (rules.monthly_cap && rules.monthly_cap > 0) {
    return `월 최대 ${rules.monthly_cap.toLocaleString()}원`;
  }

  // 2. 실적 구간(spend_tiers)에 월 한도가 있는 경우
  if (rules.spend_tiers && rules.spend_tiers.length > 0) {
    const caps = rules.spend_tiers
      .map((t) => t.monthly_cap)
      .filter((c): c is number => c !== undefined && c > 0);
    if (caps.length > 0) {
      const maxCap = Math.max(...caps);
      return `월 최대 ${maxCap.toLocaleString()}원`;
    }
  }

  // 3. 구매 금액 구간(purchase_tiers)에 월 한도가 있는 경우
  if (rules.purchase_tiers && rules.purchase_tiers.length > 0) {
    const caps = rules.purchase_tiers
      .map((t) => t.monthly_cap)
      .filter((c): c is number => c !== undefined && c > 0);
    if (caps.length > 0) {
      const maxCap = Math.max(...caps);
      return `월 최대 ${maxCap.toLocaleString()}원`;
    }
  }

  // 4. 연간 한도
  if (rules.annual_cap && rules.annual_cap > 0) {
    return `연 최대 ${rules.annual_cap.toLocaleString()}원`;
  }

  // 5. 정액 관람권/결제
  if (rules.fixed_price && rules.fixed_price > 0) {
    return `${rules.fixed_price.toLocaleString()}원 균일가`;
  }

  // 6. 건당 정액 할인
  if (rules.fixed_discount && rules.fixed_discount > 0) {
    return `건당 ${rules.fixed_discount.toLocaleString()}원 할인`;
  }

  // 7. 무료 제공
  if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    return '무료 이용';
  }

  // 8. 보험 혜택
  if (rules.benefit_type === 'insurance') {
    return typeof rules.max_reimbursement === 'number' && rules.max_reimbursement > 0
      ? `최대 ${formatCurrencyKorean(rules.max_reimbursement)} 보장`
      : '무료 보험 보장';
  }

  // 9. 할인율/캐시백율만 있는 경우
  const rate = rules.special_rate_percent || rules.rate_percent;
  if (rate && rate > 0) {
    const typeWord =
      rules.benefit_type === 'cashback'
        ? '캐시백'
        : rules.benefit_type === 'points'
        ? '적립'
        : '할인';
    return rules.special_rate_percent
      ? `최대 ${rate}% ${typeWord}`
      : `${rate}% ${typeWord}`;
  }

  // 10. 공식 약관 확인 필요
  return '자세한 한도는 약관 확인';
}

export interface MilitaryPayInfo {
  isRelated: boolean;
  label: string;
  description: string;
}

/**
 * 군 급여 이체 관련 여부 및 안내 문구 반환
 */
export function getMilitaryPayInfo(benefit: Benefit): MilitaryPayInfo {
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};
  const hasTierCondition = Boolean(
    rules.spend_tiers?.some((t) => t.conditions?.military_pay_transfer)
  );

  if (cond.military_pay_transfer) {
    return {
      isRelated: true,
      label: '군 급여 우대',
      description: '군 급여를 이 은행으로 받으면 이용할 수 있어요.',
    };
  }
  if (cond.military_pay_transfer_waives_spend || cond.military_pay_transfer_may_waive_spend) {
    return {
      isRelated: true,
      label: '군 급여 시 실적 면제',
      description: cond.military_pay_transfer_waives_spend
        ? '군 급여를 이 은행으로 받으면 지난달 실적이 없어도 돼요.'
        : '군 급여를 이 은행으로 받으면 지난달 실적 조건이 면제될 수 있어요.',
    };
  }
  if (cond.military_pay_transfer_changes_tier) {
    return {
      isRelated: true,
      label: '군 급여 시 실적 완화',
      description: '군 급여를 이 은행으로 받으면 지난달 실적 기준이 낮아져요.',
    };
  }
  if (cond.military_pay_transfer_may_upgrade) {
    return {
      isRelated: true,
      label: '군 급여 추가 우대',
      description: '군 급여를 이 은행으로 받으면 횟수나 한도가 더 늘어나요.',
    };
  }
  if (
    cond.military_pay_transfer_or_eligible_issuance ||
    cond.military_pay_transfer_eligibility_may_apply ||
    hasTierCondition
  ) {
    return {
      isRelated: true,
      label: '군 급여 우대',
      description: '군 급여 이체 여부에 따라 혜택 조건이 달라질 수 있어요.',
    };
  }

  return {
    isRelated: false,
    label: '',
    description: '',
  };
}

/**
 * 혜택 배지 리스트 반환
 */
export function getBenefitBadges(benefit: Benefit) {
  const badges: Array<{ label: string; variant: 'blue' | 'green' | 'amber' | 'purple' | 'gray' }> = [];
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};

  // 군 급여 이체 우대 배지
  if (getMilitaryPayInfo(benefit).isRelated) {
    badges.push({ label: '급여이체 우대', variant: 'blue' });
  }

  // 통합 한도 적용 배지
  if (rules.limit_scope === 'card_life_service_integrated') {
    badges.push({ label: '카드 통합한도 적용', variant: 'amber' });
  }

  // 현역병 전용
  if (cond.active_duty) {
    badges.push({ label: '현역병 전용', variant: 'purple' });
  }

  // 마이태그 필요
  if (cond.mytag_required) {
    badges.push({ label: '마이태그 응모', variant: 'gray' });
  }

  // 전월 실적 면제 우대
  if (rules.spend_requirement_waived) {
    badges.push({ label: '실적조건 면제', variant: 'green' });
  }

  return badges;
}

/**
 * 메인 카드 및 상세 화면용 종합 포맷터
 */
export function formatBenefit(benefit: Benefit): FormattedBenefitSummary {
  const rules = benefit.special_rules || {};
  const rate = rules.special_rate_percent || rules.rate_percent;
  let rateDisplay = '';

  if (rules.benefit_type === 'fixed_price' && rules.fixed_price) {
    rateDisplay = `${rules.fixed_price.toLocaleString()}원 균일가`;
  } else if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    rateDisplay = '무료 제공';
  } else if (rate && rate > 0) {
    const action = rules.benefit_type === 'cashback' ? '캐시백' : rules.benefit_type === 'points' ? '적립' : '할인';
    rateDisplay = rules.special_rate_percent ? `최대 ${rate}% ${action}` : `${rate}% ${action}`;
  }

  return {
    performanceRangeText: getPerformanceRangeText(benefit),
    maxBenefitText: getMaxBenefitText(benefit),
    badgeList: getBenefitBadges(benefit),
    hasIntegratedCap: rules.limit_scope === 'card_life_service_integrated',
    rateDisplayText: rateDisplay,
  };
}

const CARD_ID_TO_BANK_MAP: Record<string, BankName> = {
  'card-shinhan': '신한은행',
  'card-hana': '하나은행',
  'card-ibk': 'IBK기업은행',
};

export function getCardBankById(cardId?: string | null): BankName | null {
  if (!cardId) return null;
  if (CARD_ID_TO_BANK_MAP[cardId]) return CARD_ID_TO_BANK_MAP[cardId];
  if (cardId === '신한은행' || cardId === '하나은행' || cardId === 'IBK기업은행') {
    return cardId;
  }
  return null;
}

function isBenefitOwnedByUser(benefit: Benefit, ownedCardIds?: string[]): boolean {
  if (!ownedCardIds || ownedCardIds.length === 0) return false;
  if (ownedCardIds.includes(benefit.card_id) || ownedCardIds.includes(benefit.bank_name)) {
    return true;
  }
  return ownedCardIds.some((id) => CARD_ID_TO_BANK_MAP[id] === benefit.bank_name);
}

/**
 * 혜택의 실질 할인/적립 비율(%)을 추정합니다.
 */
export function getEffectiveRatePercent(benefit: Benefit): number {
  const rules = benefit.special_rules || {};

  const tierMaxRate =
    rules.purchase_tiers && rules.purchase_tiers.length > 0
      ? Math.max(...rules.purchase_tiers.map((t) => t.rate_percent ?? 0))
      : 0;

  const baseRate = Math.max(
    rules.rate_percent ?? 0,
    rules.weekend_rate_percent ?? 0,
    rules.weekday_rate_percent ?? 0,
    tierMaxRate
  );

  const specialRate = rules.special_rate_percent ?? 0;

  if (baseRate > 0 && specialRate > baseRate) {
    // 특정일/특별 조건 할인율은 상시 할인율과 혼합 가중(60:40)해 과대평가 방지
    return baseRate * 0.6 + specialRate * 0.4;
  }
  if (baseRate > 0) return baseRate;
  if (specialRate > 0) return specialRate * 0.7;

  // 정액 관람권 / 무료 제공 / 정액 할인 / 보험의 체감 할인율 환산
  if (rules.benefit_type === 'fixed_price' && rules.fixed_price) {
    // 예: 영화 4,000원 균일가 (정가 약 15,000원 대비 체감 할인)
    return Math.max(20, Math.min(50, Math.round(((15000 - rules.fixed_price) / 15000) * 100)));
  }
  if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    return 30;
  }
  if (rules.fixed_discount && rules.fixed_discount > 0) {
    return Math.min(35, Math.max(10, Math.round(rules.fixed_discount / 250)));
  }
  if (rules.benefit_type === 'insurance') {
    return 15;
  }

  return 5;
}

/**
 * 혜택에서 월간 받을 수 있는 최대 금액(원)을 추정합니다.
 */
export function getEstimatedMonthlyCap(benefit: Benefit): number {
  const rules = benefit.special_rules || {};

  if (rules.monthly_cap && rules.monthly_cap > 0) {
    return rules.monthly_cap;
  }

  if (rules.spend_tiers && rules.spend_tiers.length > 0) {
    const caps = rules.spend_tiers
      .map((t) => t.monthly_cap ?? 0)
      .filter((c) => c > 0);
    if (caps.length > 0) return Math.max(...caps);
  }

  if (rules.purchase_tiers && rules.purchase_tiers.length > 0) {
    const caps = rules.purchase_tiers
      .map((t) => t.monthly_cap ?? 0)
      .filter((c) => c > 0);
    if (caps.length > 0) return Math.max(...caps);
  }

  if (rules.annual_cap && rules.annual_cap > 0) {
    return Math.round(rules.annual_cap / 12);
  }

  if (rules.per_transaction_cap && rules.per_transaction_cap > 0) {
    const count = rules.monthly_count_limit ?? 3;
    return rules.per_transaction_cap * count;
  }

  if (rules.fixed_discount && rules.fixed_discount > 0) {
    const count = rules.monthly_count_limit ?? 2;
    return rules.fixed_discount * count;
  }

  if (rules.fixed_price && rules.fixed_price > 0) {
    const count = rules.monthly_count_limit ?? 1;
    return Math.max(5000, 15000 - rules.fixed_price) * count;
  }

  if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    const count = rules.monthly_count_limit ?? 1;
    return 7000 * count;
  }

  // 한도가 명시되지 않은 비율 할인(예: 놀이공원 50% 현장할인)
  const rate = getEffectiveRatePercent(benefit);
  if (rate >= 40) return 20000;
  if (rate >= 20) return 10000;
  return 5000;
}

/**
 * 사용자 기준 최소 필요 전월 실적(원)을 계산합니다.
 */
export function getEffectiveMinSpend(benefit: Benefit, isMySalaryBank: boolean): number {
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};

  if (rules.spend_requirement_waived === true) {
    return 0;
  }

  if (
    isMySalaryBank &&
    (cond.military_pay_transfer_waives_spend || cond.military_pay_transfer_may_waive_spend)
  ) {
    return 0;
  }

  if (rules.spend_tiers && rules.spend_tiers.length > 0) {
    const eligibleTiers = rules.spend_tiers.filter(
      (t) => !t.conditions?.military_pay_transfer || isMySalaryBank
    );
    const targetTiers = eligibleTiers.length > 0 ? eligibleTiers : rules.spend_tiers;
    const minSpends = targetTiers
      .map((t) => t.min_spend)
      .filter((v): v is number => v !== undefined);
    if (minSpends.length > 0) {
      return Math.min(...minSpends);
    }
  }

  if (rules.min_spend !== undefined && rules.min_spend > 0) {
    return rules.min_spend;
  }

  return benefit.base_performance ?? 0;
}

export interface BenefitValueScore {
  totalScore: number;
  effectiveRate: number;
  estimatedMonthlyCap: number;
  effectiveMinSpend: number;
  isOwnedCard: boolean;
  isPrimaryCard: boolean;
  isMySalaryBank: boolean;
  isIneligibleSalaryBenefit: boolean;
}

/**
 * 사용자가 실제로 가장 큰 혜택을 쉽게 받을 수 있는 정도(0~100+점)를 계산합니다.
 * - 할인/적립률(최대 35점)
 * - 월 최대 혜택 한도(최대 30점, 통합 한도 공유 시 소폭 감점)
 * - 실적 부담 완화/면제(최대 15점)
 * - 내 보유 카드 일치(+15점), 주 사용 카드 일치(+16점 추가)
 * - 내 급여은행 우대(+18~22점) / 타 은행 급여 필수 혜택 감점(-28점)
 */
export function calculateBenefitValueScore(
  benefit: Benefit,
  profile?: UserProfile | null
): BenefitValueScore {
  const rules = benefit.special_rules || {};
  const cond = rules.conditions || {};

  const salaryBank = profile?.salary_bank && profile.salary_bank !== '기타' ? profile.salary_bank : null;
  const isMySalaryBank = Boolean(salaryBank && benefit.bank_name === salaryBank);
  const hasOwnedCards = Boolean(profile?.owned_card_ids && profile.owned_card_ids.length > 0);
  const isOwnedCard = hasOwnedCards && isBenefitOwnedByUser(benefit, profile?.owned_card_ids);
  const isPrimaryCard = Boolean(
    profile?.primary_card_id && isBenefitOwnedByUser(benefit, [profile.primary_card_id])
  );

  // 1. 실질 할인/적립률 점수 (0 ~ 35점)
  const effectiveRate = getEffectiveRatePercent(benefit);
  const rateScore = Math.min(35, (effectiveRate / 50) * 35);

  // 2. 월 최대 혜택 한도 점수 (0 ~ 30점, 로그 스케일로 2천원~10만원 구간 변별)
  const estimatedMonthlyCap = getEstimatedMonthlyCap(benefit);
  const capScore = Math.min(30, (Math.log10(1 + estimatedMonthlyCap / 1000) / Math.log10(101)) * 30);

  // 3. 전월 실적 달성 용이성 점수 (-3 ~ +15점)
  const effectiveMinSpend = getEffectiveMinSpend(benefit, isMySalaryBank);
  let spendScore = 0;
  if (effectiveMinSpend === 0) {
    spendScore = 15;
  } else if (effectiveMinSpend <= 100000) {
    spendScore = 7;
  } else if (effectiveMinSpend <= 300000) {
    spendScore = 3;
  } else if (effectiveMinSpend >= 500000) {
    spendScore = -3;
  }

  // 4. 개인화 조건 점수 (보유 카드, 주 사용 카드 & 급여은행)
  let personalScore = 0;
  let isIneligibleSalaryBenefit = false;

  if (isOwnedCard) {
    personalScore += 15;
  }

  if (isPrimaryCard) {
    personalScore += 16;
  }

  if (cond.military_pay_transfer) {
    if (isMySalaryBank) {
      personalScore += 22;
    } else if (salaryBank) {
      // 사용자가 다른 은행을 급여은행으로 등록한 경우, 타 은행 급여 필수 혜택은 받을 수 없으므로 하향 정렬
      personalScore -= 28;
      isIneligibleSalaryBenefit = true;
    }
  } else if (
    isMySalaryBank &&
    (cond.military_pay_transfer_waives_spend ||
      cond.military_pay_transfer_may_waive_spend ||
      cond.military_pay_transfer_changes_tier ||
      cond.military_pay_transfer_may_upgrade)
  ) {
    personalScore += 18;
  }

  // 5. 이용 제약 미세 조정 (통합 한도 공유 / 건당 최소 결제금액 / 별도 응모 필요)
  let frictionPenalty = 0;
  if (rules.limit_scope === 'card_life_service_integrated') {
    frictionPenalty += 3;
  }
  if (rules.min_transaction && rules.min_transaction >= 10000) {
    frictionPenalty += 2;
  }
  if (cond.mytag_required) {
    frictionPenalty += 2;
  }

  const totalScore = Math.max(
    0,
    rateScore + capScore + spendScore + personalScore - frictionPenalty
  );

  return {
    totalScore,
    effectiveRate,
    estimatedMonthlyCap,
    effectiveMinSpend,
    isOwnedCard,
    isPrimaryCard,
    isMySalaryBank,
    isIneligibleSalaryBenefit,
  };
}
