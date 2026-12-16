export type BankName = '신한은행' | '하나은행' | 'IBK기업은행';

export interface Card {
  id: string;
  name: string;
  bank_name: BankName;
  image_url: string | null;
  card_color?: string; // 테마용 보조 색상 (예: 신한 블루, 하나 민트그린, IBK 네이비)
}

export interface SpendTier {
  min_spend?: number;
  max_spend?: number; // 미만(exclusive) 경계
  monthly_cap?: number;
  daily_cap?: number;
  monthly_count_limit?: number;
  daily_count_limit?: number;
  eligible?: boolean;
  conditions?: Record<string, unknown>;
}

export interface PurchaseTier {
  min_purchase_amount?: number;
  max_purchase_amount_exclusive?: number;
  rate_percent?: number;
  daily_cap?: number;
  monthly_cap?: number;
}

export type BenefitType =
  | 'cashback'
  | 'discount'
  | 'billing_discount'
  | 'instant_discount'
  | 'fixed_price'
  | 'fixed_discount'
  | 'points'
  | 'free_item'
  | 'free_access'
  | 'coupon'
  | 'insurance';

export interface SpecialRules {
  benefit_type?: BenefitType;
  rate_percent?: number;
  secondary_rate_percent?: number;
  weekday_rate_percent?: number;
  weekend_rate_percent?: number;
  special_rate_percent?: number;
  special_rate_condition?: string;
  per_transaction_threshold?: number;
  min_transaction?: number;
  fixed_price?: number;
  fixed_discount?: number;
  per_transaction_cap?: number;
  daily_cap?: number;
  monthly_cap?: number;
  annual_cap?: number;
  special_daily_cap?: number;
  special_day_daily_cap?: number;
  max_reimbursement?: number;
  daily_count_limit?: number;
  monthly_count_limit?: number;
  annual_count_limit?: number;
  monthly_count_limit_per_park?: number;
  annual_count_limit_per_park?: number;
  min_spend?: number;
  spend_requirement_waived?: boolean;
  spend_tiers?: SpendTier[];
  purchase_tiers?: PurchaseTier[];
  conditions?: {
    military_pay_transfer?: boolean;
    military_pay_transfer_may_upgrade?: boolean;
    military_pay_transfer_changes_tier?: boolean;
    military_pay_transfer_waives_spend?: boolean;
    military_pay_transfer_may_waive_spend?: boolean;
    military_pay_transfer_or_eligible_issuance?: boolean;
    military_pay_transfer_eligibility_may_apply?: boolean;
    mytag_required?: boolean;
    active_duty?: boolean;
    [key: string]: unknown;
  };
  limit_scope?: 'benefit' | 'card_life_service_integrated' | string;
  rule_notes?: string;
  [key: string]: unknown;
}

export interface Benefit {
  id: string;
  card_id: string;
  bank_name: BankName;
  title: string;
  detail: string;
  search_tags: string[];
  base_performance: number;
  special_rules: SpecialRules;
  created_at?: string;
}

export interface CardRuleTier {
  min_spend: number;
  max_spend?: number;
  monthly_cap: number;
}

export interface CardRule {
  id: string;
  card_id: string;
  bank_name: BankName;
  rule_type: string;
  rules: {
    threshold_basis?: string;
    tiers: CardRuleTier[];
    applies_to?: string;
    currency?: string;
  };
  source_note?: string;
  updated_at?: string;
}

export interface UserProfile {
  owned_card_ids: string[];
  primary_card_id: string | null;
  salary_bank: BankName | '기타' | null;
  savings_bank: string | null;
  enlistment_date: string | null;
  military_branch: '육군' | '해군' | '공군' | '해병대' | '기타' | null;
}

export interface SearchFilterState {
  keyword: string;
  bankFilter: BankName | 'ALL';
  categoryFilter: string | 'ALL';
  ownedOnly: boolean;
  salaryTransferOnly: boolean;
}

export interface FormattedBenefitSummary {
  performanceRangeText: string;
  maxBenefitText: string;
  badgeList: Array<{ label: string; variant: 'blue' | 'green' | 'amber' | 'purple' | 'gray' }>;
  hasIntegratedCap: boolean;
  rateDisplayText?: string;
}
