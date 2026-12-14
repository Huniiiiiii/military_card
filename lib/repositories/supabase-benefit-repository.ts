import { BankName, Benefit, Card, CardRule, SearchFilterState, UserProfile } from '@/types';
import { IBenefitRepository } from './benefit-repository.interface';
import { mockBenefitRepository } from './mock-benefit-repository';
import { getSupabaseClient } from '@/lib/supabase/client';
import { filterAndRankBenefits } from './benefit-search-helper';

const DEFAULT_CARD_COLORS: Record<BankName, string> = {
  신한은행: '#0046FF',
  하나은행: '#008485',
  IBK기업은행: '#1657A8',
};

interface SupabaseBenefitRow {
  id: string;
  card_id: string;
  title: string;
  detail: string;
  search_tags: string[] | null;
  base_performance: number | null;
  special_rules: Benefit['special_rules'] | null;
  created_at?: string;
  cards?: { bank_name: BankName } | null;
}

interface SupabaseCardRuleRow {
  id: string;
  card_id: string;
  rule_type: string;
  rules: CardRule['rules'];
  source_note?: string;
  updated_at?: string;
  cards?: { bank_name: BankName } | null;
}

function mapBenefitRow(row: SupabaseBenefitRow): Benefit {
  return {
    id: row.id,
    card_id: row.card_id,
    bank_name: row.cards?.bank_name ?? '신한은행',
    title: row.title,
    detail: row.detail,
    search_tags: Array.isArray(row.search_tags) ? row.search_tags : [],
    base_performance: row.base_performance ?? 0,
    special_rules: row.special_rules ?? {},
    created_at: row.created_at,
  };
}

export class SupabaseBenefitRepository implements IBenefitRepository {
  async getCards(): Promise<Card[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.getCards();
    }

    const { data, error } = await supabase.from('cards').select('*').order('bank_name');
    if (error || !data || data.length === 0) {
      if (error) {
        console.warn(`Supabase cards fallback to mock: ${error.message}`);
      }
      return mockBenefitRepository.getCards();
    }

    return data.map((row) => ({
      id: row.id,
      name: row.name,
      bank_name: row.bank_name as BankName,
      image_url: row.image_url ?? null,
      card_color: row.card_color ?? DEFAULT_CARD_COLORS[row.bank_name as BankName],
    }));
  }

  async getCardRules(cardId?: string): Promise<CardRule[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.getCardRules(cardId);
    }

    let query = supabase.from('card_rules').select('*, cards(bank_name)');
    if (cardId) {
      query = query.eq('card_id', cardId);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      if (error) {
        console.warn(`Supabase card_rules fallback to mock: ${error.message}`);
      }
      return mockBenefitRepository.getCardRules(cardId);
    }

    return (data as SupabaseCardRuleRow[]).map((row) => ({
      id: row.id,
      card_id: row.card_id,
      bank_name: row.cards?.bank_name ?? '신한은행',
      rule_type: row.rule_type,
      rules: row.rules,
      source_note: row.source_note,
      updated_at: row.updated_at,
    }));
  }

  async getBenefits(): Promise<Benefit[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.getBenefits();
    }

    const { data, error } = await supabase
      .from('benefits')
      .select('*, cards(bank_name)');

    if (error || !data || data.length === 0) {
      if (error) {
        console.warn(`Supabase benefits fallback to mock: ${error.message}`);
      }
      return mockBenefitRepository.getBenefits();
    }

    return (data as SupabaseBenefitRow[]).map(mapBenefitRow);
  }

  async getBenefitById(id: string): Promise<Benefit | null> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.getBenefitById(id);
    }

    const { data, error } = await supabase
      .from('benefits')
      .select('*, cards(bank_name)')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      if (error) {
        console.warn(`Supabase benefit ${id} fallback to mock: ${error.message}`);
      }
      return mockBenefitRepository.getBenefitById(id);
    }

    return mapBenefitRow(data as SupabaseBenefitRow);
  }

  async searchBenefits(
    query: string,
    filters: SearchFilterState,
    profile?: UserProfile | null
  ): Promise<Benefit[]> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.searchBenefits(query, filters, profile);
    }

    const allBenefits = await this.getBenefits();
    return filterAndRankBenefits(allBenefits, query, filters, profile);
  }

  private async resolveCardId(cardId?: string, bankName?: BankName): Promise<string> {
    const cards = await this.getCards();
    const byId = cardId ? cards.find((c) => c.id === cardId) : undefined;
    if (byId) return byId.id;

    const byBank = bankName ? cards.find((c) => c.bank_name === bankName) : undefined;
    if (byBank) return byBank.id;

    if (cards.length > 0) return cards[0].id;
    throw new Error('No cards found in Supabase cards table.');
  }

  async createBenefit(benefit: Omit<Benefit, 'id'>): Promise<Benefit> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.createBenefit(benefit);
    }

    const resolvedCardId = await this.resolveCardId(benefit.card_id, benefit.bank_name);

    const { data, error } = await supabase
      .from('benefits')
      .insert({
        card_id: resolvedCardId,
        title: benefit.title,
        detail: benefit.detail,
        search_tags: benefit.search_tags ?? [],
        base_performance: benefit.base_performance ?? 0,
        special_rules: benefit.special_rules ?? {},
      })
      .select('*, cards(bank_name)')
      .single();

    if (error) {
      throw new Error(`Failed to create benefit in Supabase: ${error.message}`);
    }

    return mapBenefitRow(data as SupabaseBenefitRow);
  }

  async updateBenefit(id: string, updates: Partial<Benefit>): Promise<Benefit> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.updateBenefit(id, updates);
    }

    const payload: Record<string, unknown> = {};
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.detail !== undefined) payload.detail = updates.detail;
    if (updates.search_tags !== undefined) payload.search_tags = updates.search_tags;
    if (updates.base_performance !== undefined) payload.base_performance = updates.base_performance;
    if (updates.special_rules !== undefined) payload.special_rules = updates.special_rules;
    if (updates.card_id !== undefined || updates.bank_name !== undefined) {
      payload.card_id = await this.resolveCardId(updates.card_id, updates.bank_name);
    }

    const { data, error } = await supabase
      .from('benefits')
      .update(payload)
      .eq('id', id)
      .select('*, cards(bank_name)')
      .single();

    if (error) {
      throw new Error(`Failed to update benefit ${id} in Supabase: ${error.message}`);
    }

    return mapBenefitRow(data as SupabaseBenefitRow);
  }

  async deleteBenefit(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.deleteBenefit(id);
    }

    const { error } = await supabase.from('benefits').delete().eq('id', id);
    if (error) {
      throw new Error(`Failed to delete benefit ${id} from Supabase: ${error.message}`);
    }
  }

  async resetToDefaults(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return mockBenefitRepository.resetToDefaults();
    }

    throw new Error('Supabase 연결 모드에서는 SQL 시드 파일(narasarang_benefits_seed_v3.sql)을 통해 초기화해 주세요.');
  }
}

export const supabaseBenefitRepository = new SupabaseBenefitRepository();
