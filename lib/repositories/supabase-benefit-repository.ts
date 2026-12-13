import { Benefit, Card, CardRule, SearchFilterState, UserProfile } from '@/types';
import { IBenefitRepository } from './benefit-repository.interface';
import { mockBenefitRepository } from './mock-benefit-repository';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export class SupabaseBenefitRepository implements IBenefitRepository {
  async getCards(): Promise<Card[]> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.getCards();
    }
    // Supabase 연동 코드: supabase.from('cards').select('*')
    return mockBenefitRepository.getCards();
  }

  async getCardRules(cardId?: string): Promise<CardRule[]> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.getCardRules(cardId);
    }
    return mockBenefitRepository.getCardRules(cardId);
  }

  async getBenefits(): Promise<Benefit[]> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.getBenefits();
    }
    return mockBenefitRepository.getBenefits();
  }

  async getBenefitById(id: string): Promise<Benefit | null> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.getBenefitById(id);
    }
    return mockBenefitRepository.getBenefitById(id);
  }

  async searchBenefits(
    query: string,
    filters: SearchFilterState,
    profile?: UserProfile | null
  ): Promise<Benefit[]> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.searchBenefits(query, filters, profile);
    }
    // Supabase 연동 코드: supabase.rpc('hybrid_search_benefits', { query_text: query, ... })
    return mockBenefitRepository.searchBenefits(query, filters, profile);
  }

  async createBenefit(benefit: Omit<Benefit, 'id'>): Promise<Benefit> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.createBenefit(benefit);
    }
    return mockBenefitRepository.createBenefit(benefit);
  }

  async updateBenefit(id: string, updates: Partial<Benefit>): Promise<Benefit> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.updateBenefit(id, updates);
    }
    return mockBenefitRepository.updateBenefit(id, updates);
  }

  async deleteBenefit(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      return mockBenefitRepository.deleteBenefit(id);
    }
    return mockBenefitRepository.deleteBenefit(id);
  }

  async resetToDefaults(): Promise<void> {
    return mockBenefitRepository.resetToDefaults();
  }
}

export const supabaseBenefitRepository = new SupabaseBenefitRepository();

