import { Benefit, Card, CardRule, SearchFilterState, UserProfile } from '@/types';
import { INITIAL_BENEFITS, INITIAL_CARDS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { IBenefitRepository } from './benefit-repository.interface';
import { filterAndRankBenefits } from './benefit-search-helper';

const STORAGE_KEY_BENEFITS = 'narasarang_benefits_v3';
const STORAGE_KEY_CARDS = 'narasarang_cards_v3';
const STORAGE_KEY_CARD_RULES = 'narasarang_card_rules_v3';

export class MockBenefitRepository implements IBenefitRepository {
  private cards: Card[] = [...INITIAL_CARDS];
  private benefits: Benefit[] = [...INITIAL_BENEFITS];
  private cardRules: CardRule[] = [...INITIAL_CARD_RULES];
  private initialized = false;

  private initFromStorage(): void {
    if (typeof window === 'undefined') return;
    if (this.initialized) return;

    try {
      const storedBenefits = localStorage.getItem(STORAGE_KEY_BENEFITS);
      if (storedBenefits) {
        this.benefits = JSON.parse(storedBenefits);
      } else {
        localStorage.setItem(STORAGE_KEY_BENEFITS, JSON.stringify(this.benefits));
      }

      const storedCards = localStorage.getItem(STORAGE_KEY_CARDS);
      if (storedCards) {
        this.cards = JSON.parse(storedCards);
      }

      const storedRules = localStorage.getItem(STORAGE_KEY_CARD_RULES);
      if (storedRules) {
        this.cardRules = JSON.parse(storedRules);
      }
    } catch (e) {
      console.warn('Failed to load mock data from localStorage:', e);
    }
    this.initialized = true;
  }

  private saveBenefitsToStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_BENEFITS, JSON.stringify(this.benefits));
    } catch (e) {
      console.warn('Failed to save benefits to localStorage:', e);
    }
  }

  async getCards(): Promise<Card[]> {
    this.initFromStorage();
    return [...this.cards];
  }

  async getCardRules(cardId?: string): Promise<CardRule[]> {
    this.initFromStorage();
    if (cardId) {
      return this.cardRules.filter((r) => r.card_id === cardId);
    }
    return [...this.cardRules];
  }

  async getBenefits(): Promise<Benefit[]> {
    this.initFromStorage();
    return [...this.benefits];
  }

  async getBenefitById(id: string): Promise<Benefit | null> {
    this.initFromStorage();
    const benefit = this.benefits.find((b) => b.id === id);
    return benefit ? { ...benefit } : null;
  }

  async searchBenefits(
    query: string,
    filters: SearchFilterState,
    profile?: UserProfile | null
  ): Promise<Benefit[]> {
    this.initFromStorage();
    return filterAndRankBenefits(this.benefits, query, filters, profile);
  }

  async createBenefit(benefitData: Omit<Benefit, 'id'>): Promise<Benefit> {
    this.initFromStorage();
    const newId = `custom-${Date.now()}`;
    const newBenefit: Benefit = {
      ...benefitData,
      id: newId,
      created_at: new Date().toISOString(),
    };
    this.benefits.unshift(newBenefit);
    this.saveBenefitsToStorage();
    return { ...newBenefit };
  }

  async updateBenefit(id: string, updates: Partial<Benefit>): Promise<Benefit> {
    this.initFromStorage();
    const index = this.benefits.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error(`Benefit with id ${id} not found`);
    }

    const updated = {
      ...this.benefits[index],
      ...updates,
      special_rules: {
        ...this.benefits[index].special_rules,
        ...(updates.special_rules || {}),
      },
    };
    this.benefits[index] = updated;
    this.saveBenefitsToStorage();
    return { ...updated };
  }

  async deleteBenefit(id: string): Promise<void> {
    this.initFromStorage();
    this.benefits = this.benefits.filter((b) => b.id !== id);
    this.saveBenefitsToStorage();
  }

  async resetToDefaults(): Promise<void> {
    this.benefits = [...INITIAL_BENEFITS];
    this.cards = [...INITIAL_CARDS];
    this.cardRules = [...INITIAL_CARD_RULES];
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY_BENEFITS);
      localStorage.removeItem(STORAGE_KEY_CARDS);
      localStorage.removeItem(STORAGE_KEY_CARD_RULES);
    }
  }
}

export const mockBenefitRepository = new MockBenefitRepository();
