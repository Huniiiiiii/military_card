import { Benefit, FormattedBenefitSummary } from '@/types';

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

/**
 * 전월실적 조건 범위 텍스트 생성 (약관 데이터 기반)
 */
export function getPerformanceRangeText(benefit: Benefit): string {
  const rules = benefit.special_rules || {};

  if (rules.spend_requirement_waived === true) {
    return '전월실적 조건 없음';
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
      return '전월실적 조건 없음';
    }

    if (max !== null && max > min) {
      const minText = min === 0 ? '0' : formatCurrencyKorean(min).replace('원', '');
      const maxText = formatCurrencyKorean(max);
      return `전월실적 ${minText}~${maxText}`;
    }

    if (min > 0) {
      return `전월실적 ${formatCurrencyKorean(min)} 이상`;
    }
  }

  if (rules.min_spend && rules.min_spend > 0) {
    return `전월실적 ${formatCurrencyKorean(rules.min_spend)} 이상`;
  }

  if (benefit.base_performance && benefit.base_performance > 0) {
    return `전월실적 ${formatCurrencyKorean(benefit.base_performance)} 이상`;
  }

  return '전월실적 조건 없음';
}

/**
 * 최대 혜택 요약 텍스트 생성 (약관 수치 엄격 반영, 임의 수치 생성 금지)
 */
export function getMaxBenefitText(benefit: Benefit): string {
  const rules = benefit.special_rules || {};

  // 1. 월 한도가 직접 명시된 경우
  if (rules.monthly_cap && rules.monthly_cap > 0) {
    return `최대 월 ${rules.monthly_cap.toLocaleString()}원 혜택`;
  }

  // 2. 실적 구간(spend_tiers)에 월 한도가 있는 경우
  if (rules.spend_tiers && rules.spend_tiers.length > 0) {
    const caps = rules.spend_tiers
      .map((t) => t.monthly_cap)
      .filter((c): c is number => c !== undefined && c > 0);
    if (caps.length > 0) {
      const maxCap = Math.max(...caps);
      return `최대 월 ${maxCap.toLocaleString()}원 혜택`;
    }
  }

  // 3. 구매 금액 구간(purchase_tiers)에 월 한도가 있는 경우
  if (rules.purchase_tiers && rules.purchase_tiers.length > 0) {
    const caps = rules.purchase_tiers
      .map((t) => t.monthly_cap)
      .filter((c): c is number => c !== undefined && c > 0);
    if (caps.length > 0) {
      const maxCap = Math.max(...caps);
      return `최대 월 ${maxCap.toLocaleString()}원 혜택`;
    }
  }

  // 4. 연간 한도
  if (rules.annual_cap && rules.annual_cap > 0) {
    return `연 최대 ${rules.annual_cap.toLocaleString()}원 혜택`;
  }

  // 5. 정액 관람권/결제
  if (rules.fixed_price && rules.fixed_price > 0) {
    return `정액 ${rules.fixed_price.toLocaleString()}원 관람`;
  }

  // 6. 건당 정액 할인
  if (rules.fixed_discount && rules.fixed_discount > 0) {
    return `건당 ${rules.fixed_discount.toLocaleString()}원 할인`;
  }

  // 7. 무료 제공
  if (rules.benefit_type === 'free_item' || rules.benefit_type === 'free_access') {
    return '무료 이용 혜택';
  }

  // 8. 보험 혜택
  if (rules.benefit_type === 'insurance') {
    return typeof rules.max_reimbursement === 'number' && rules.max_reimbursement > 0
      ? `최대 ${formatCurrencyKorean(rules.max_reimbursement)} 보장`
      : '무료 보험 가입';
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
  return '한도 약관 확인 필요';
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
      label: '군급여 이체 조건',
      description: '군 급여 이체 조건 충족 시 제공되는 혜택입니다.',
    };
  }
  if (cond.military_pay_transfer_waives_spend || cond.military_pay_transfer_may_waive_spend) {
    return {
      isRelated: true,
      label: '군급여 시 실적 면제',
      description: cond.military_pay_transfer_waives_spend
        ? '군 급여 이체 시 전월 실적 조건이 면제됩니다.'
        : '군 급여 이체 시 전월 실적 조건이 면제될 수 있습니다.',
    };
  }
  if (cond.military_pay_transfer_changes_tier) {
    return {
      isRelated: true,
      label: '군급여 시 실적 완화',
      description: '군 급여 이체 시 전월 실적 기준이 완화됩니다.',
    };
  }
  if (cond.military_pay_transfer_may_upgrade) {
    return {
      isRelated: true,
      label: '군급여 이체 우대',
      description: '군 급여 이체 시 제공 횟수 등 혜택이 우대됩니다.',
    };
  }
  if (
    cond.military_pay_transfer_or_eligible_issuance ||
    cond.military_pay_transfer_eligibility_may_apply ||
    hasTierCondition
  ) {
    return {
      isRelated: true,
      label: '군급여 관련',
      description: '군 급여 이체 등 자격 조건이 적용될 수 있습니다.',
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
