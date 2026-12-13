import { Benefit, Card, CardRule, SearchFilterState, UserProfile } from '@/types';

export interface IBenefitRepository {
  getCards(): Promise<Card[]>;
  getCardRules(cardId?: string): Promise<CardRule[]>;
  getBenefits(): Promise<Benefit[]>;
  getBenefitById(id: string): Promise<Benefit | null>;
  searchBenefits(
    query: string,
    filters: SearchFilterState,
    profile?: UserProfile | null
  ): Promise<Benefit[]>;
  createBenefit(benefit: Omit<Benefit, 'id'>): Promise<Benefit>;
  updateBenefit(id: string, updates: Partial<Benefit>): Promise<Benefit>;
  deleteBenefit(id: string): Promise<void>;
  resetToDefaults(): Promise<void>;
}

