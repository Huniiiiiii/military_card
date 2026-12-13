import { Benefit, Card, CardRule, SearchFilterState, UserProfile } from '@/types';
import { INITIAL_BENEFITS, INITIAL_CARDS, INITIAL_CARD_RULES } from '@/data/initial-benefits';
import { IBenefitRepository } from './benefit-repository.interface';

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
    const q = query.trim().toLowerCase();

    // 1. 필터 적용
    const pool = this.benefits.filter((b) => {
      // 은행/카드사 필터
      if (filters.bankFilter !== 'ALL' && b.bank_name !== filters.bankFilter) {
        return false;
      }

      // 보유 카드 필터
      if (filters.ownedOnly && profile?.owned_card_ids && profile.owned_card_ids.length > 0) {
        if (!profile.owned_card_ids.includes(b.card_id)) {
          return false;
        }
      }

      // 급여 이체 우대 필터
      if (filters.salaryTransferOnly) {
        const cond = b.special_rules.conditions || {};
        const isPayTransferBenefit =
          cond.military_pay_transfer ||
          cond.military_pay_transfer_may_upgrade ||
          cond.military_pay_transfer_changes_tier ||
          cond.military_pay_transfer_waives_spend ||
          cond.military_pay_transfer_may_waive_spend;

        if (!isPayTransferBenefit) {
          return false;
        }
        if (profile?.salary_bank && b.bank_name !== profile.salary_bank) {
          return false;
        }
      }

      // 카테고리 필터
      if (filters.categoryFilter !== 'ALL') {
        const cat = filters.categoryFilter;
        const matchesCategory = this.checkCategoryMatch(b, cat);
        if (!matchesCategory) return false;
      }

      return true;
    });

    // 2. 검색어가 없는 경우 기본 정렬 반환
    if (!q) {
      return pool;
    }

    // 3. RRF (Reciprocal Rank Fusion) 유사도 랭킹 계산
    const queryTokens = q.split(/\s+/).filter(Boolean);

    const scored = pool.map((item) => {
      let tagScore = 0;
      let titleScore = 0;
      let detailScore = 0;

      const itemTags = item.search_tags.map((t) => t.toLowerCase());
      const itemTitle = item.title.toLowerCase();
      const itemDetail = item.detail.toLowerCase();

      for (const token of queryTokens) {
        // Tag 완전 일치 및 부분 일치
        for (const tag of itemTags) {
          if (tag === token) tagScore += 10;
          else if (tag.includes(token)) tagScore += 5;
        }
        // Title 부분 일치
        if (itemTitle.includes(token)) {
          titleScore += 8;
        }
        // Detail 부분 일치
        if (itemDetail.includes(token)) {
          detailScore += 3;
        }
      }

      // RRF 결합 점수 계산 k = 60
      const rrfScore =
        (tagScore > 0 ? 1 / (60 + (100 - tagScore)) : 0) +
        (titleScore > 0 ? 1 / (60 + (100 - titleScore)) : 0) +
        (detailScore > 0 ? 1 / (60 + (100 - detailScore)) : 0);

      const totalMatches = tagScore + titleScore + detailScore;

      return {
        item,
        score: rrfScore,
        hasMatch: totalMatches > 0,
      };
    });

    return scored
      .filter((s) => s.hasMatch)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.item);
  }

  private checkCategoryMatch(b: Benefit, category: string): boolean {
    const textToScan = `${b.title} ${b.detail} ${b.search_tags.join(' ')}`.toLowerCase();

    switch (category) {
      case 'PX/군마트':
        return textToScan.includes('px') || textToScan.includes('군마트') || textToScan.includes('해군마트');
      case '대중교통':
        return textToScan.includes('버스') || textToScan.includes('지하철') || textToScan.includes('교통') || textToScan.includes('택시') || textToScan.includes('철도') || textToScan.includes('ktx');
      case '편의점':
        return textToScan.includes('편의점') || textToScan.includes('gs25') || textToScan.includes('cu') || textToScan.includes('이마트24');
      case '카페/외식':
        return textToScan.includes('커피') || textToScan.includes('스타벅스') || textToScan.includes('메가') || textToScan.includes('아웃백') || textToScan.includes('패스트푸드') || textToScan.includes('외식');
      case '배달/쇼핑':
        return textToScan.includes('배달') || textToScan.includes('쇼핑') || textToScan.includes('쿠팡') || textToScan.includes('무신사') || textToScan.includes('네이버');
      case 'OTT/디지털':
        return textToScan.includes('ott') || textToScan.includes('넷플릭스') || textToScan.includes('유튜브') || textToScan.includes('티빙') || textToScan.includes('구독') || textToScan.includes('게임') || textToScan.includes('pc방');
      case '문화/여가':
        return textToScan.includes('영화') || textToScan.includes('cgv') || textToScan.includes('놀이공원') || textToScan.includes('에버랜드') || textToScan.includes('롯데월드') || textToScan.includes('여행') || textToScan.includes('콘도');
      case '도서/어학':
        return textToScan.includes('도서') || textToScan.includes('책') || textToScan.includes('알라딘') || textToScan.includes('교보') || textToScan.includes('어학') || textToScan.includes('토익');
      case '통신/보험':
        return textToScan.includes('통신') || textToScan.includes('보험') || textToScan.includes('휴대폰');
      default:
        return true;
    }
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
