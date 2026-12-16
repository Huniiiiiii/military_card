import { BankName, Benefit, SearchFilterState, UserProfile } from '@/types';
import { calculateBenefitValueScore, getMilitaryPayInfo } from '@/lib/benefit-calculator';
import {
  expandKoreanToken,
  extractChoseong,
  isChoseongQuery,
  isKoreanAbbreviationSubsequence,
  levenshteinDistance,
  normalizeCompact,
} from '@/lib/search/korean-search-dictionary';

const CARD_ID_TO_BANK: Record<string, BankName> = {
  'card-shinhan': '신한은행',
  'card-hana': '하나은행',
  'card-ibk': 'IBK기업은행',
};

/**
 * 사용자의 보유 카드 목록(card_id 또는 은행명 매핑)과 혜택이 일치하는지 확인합니다.
 * Supabase UUID card_id와 로컬 프로필 card-shinhan/card-hana/card-ibk ID를 모두 지원합니다.
 */
export function matchesOwnedCards(benefit: Benefit, ownedCardIds: string[]): boolean {
  if (!ownedCardIds || ownedCardIds.length === 0) {
    return false;
  }

  if (ownedCardIds.includes(benefit.card_id) || ownedCardIds.includes(benefit.bank_name)) {
    return true;
  }

  const ownedBanks = ownedCardIds
    .map((id) => CARD_ID_TO_BANK[id])
    .filter((bank): bank is BankName => Boolean(bank));

  return ownedBanks.includes(benefit.bank_name);
}

const BANK_ALIAS_RULES: Array<{ bank: BankName; aliases: string[] }> = [
  {
    bank: 'IBK기업은행',
    aliases: ['ibk기업은행', 'ibk은행', 'ibk카드', 'ibk', '기업은행', '기업카드', '기업'],
  },
  {
    bank: '신한은행',
    aliases: ['신한은행', '신한카드', '신한', 'shinhan'],
  },
  {
    bank: '하나은행',
    aliases: ['하나은행', '하나카드', '하나', 'hana'],
  },
];

const BANK_SEARCH_FILLER_TOKENS = [
  '나라사랑카드',
  '나라사랑',
  '나사카',
  '체크카드',
  '카드',
  '혜택',
];

function stripFillerWords(token: string): string {
  let result = token;
  let changed = true;
  while (changed && result.length > 0) {
    changed = false;
    for (const filler of BANK_SEARCH_FILLER_TOKENS) {
      if (result === filler) {
        return '';
      }
      if (result.startsWith(filler)) {
        result = result.slice(filler.length);
        changed = true;
      } else if (result.endsWith(filler)) {
        result = result.slice(0, result.length - filler.length);
        changed = true;
      }
    }
  }
  return result;
}

/**
 * 검색어에서 은행명(신한/하나/IBK기업은행)을 추출하고 나머지 키워드 토큰을 반환합니다.
 */
export function parseBankQuery(query: string): {
  detectedBank: BankName | null;
  remainingTokens: string[];
} {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { detectedBank: null, remainingTokens: [] };
  }

  const rawTokens = q.split(/\s+/).filter(Boolean);
  let detectedBank: BankName | null = null;
  const remainingTokens: string[] = [];

  for (const token of rawTokens) {
    let matched = false;
    for (const rule of BANK_ALIAS_RULES) {
      for (const alias of rule.aliases) {
        if (token === alias) {
          if (!detectedBank) detectedBank = rule.bank;
          matched = true;
          break;
        }
        if (token.startsWith(alias)) {
          if (!detectedBank) detectedBank = rule.bank;
          const rest = stripFillerWords(token.slice(alias.length));
          if (rest) {
            remainingTokens.push(rest);
          }
          matched = true;
          break;
        }
      }
      if (matched) break;
    }

    if (!matched) {
      remainingTokens.push(token);
    }
  }

  if (detectedBank) {
    const cleanedTokens = remainingTokens
      .map((t) => stripFillerWords(t))
      .filter(Boolean);
    return { detectedBank, remainingTokens: cleanedTokens };
  }

  return { detectedBank: null, remainingTokens };
}

/**
 * 검색어에서 로컬 줄임말/동의어 사전으로 확장된 대표 키워드 목록을 반환합니다.
 * (UI에서 "연관 검색어: 올리브영" 등 안내 표시 및 불필요한 AI 호출 방지용)
 */
export function getLocalExpandedKeywords(query: string): string[] {
  const { remainingTokens } = parseBankQuery(query);
  const expandedDisplay = new Set<string>();

  for (const token of remainingTokens) {
    const info = expandKoreanToken(token);
    if (info.matchedSynonym) {
      for (const term of info.expanded) {
        if (term !== info.original && term !== info.stem) {
          expandedDisplay.add(term);
        }
      }
    }
  }

  return Array.from(expandedDisplay).slice(0, 4);
}

/**
 * Shared client/repository-side filtering and RRF keyword ranking for benefits.
 * Used by both MockBenefitRepository and SupabaseBenefitRepository.
 */
export function filterAndRankBenefits(
  benefits: Benefit[],
  query: string,
  filters: SearchFilterState,
  profile?: UserProfile | null
): Benefit[] {
  const q = query.trim().toLowerCase();
  const { detectedBank, remainingTokens } = parseBankQuery(q);

  // 1. 필터 적용
  const pool = benefits.filter((b) => {
    // 은행/카드사 필터
    if (filters.bankFilter !== 'ALL' && b.bank_name !== filters.bankFilter) {
      return false;
    }

    // 검색어에 은행명이 포함된 경우 해당 은행 혜택만 표시
    if (detectedBank && b.bank_name !== detectedBank) {
      return false;
    }

    // 보유 카드 필터 (카드 ID 및 은행명 매칭 지원 - Supabase UUID / Mock ID 모두 호환)
    if (filters.ownedOnly) {
      if (!profile?.owned_card_ids || profile.owned_card_ids.length === 0) {
        return false;
      }
      if (!matchesOwnedCards(b, profile.owned_card_ids)) {
        return false;
      }
    }

    // 급여 이체 우대 필터
    if (filters.salaryTransferOnly) {
      const isPayTransferBenefit = getMilitaryPayInfo(b).isRelated;

      if (!isPayTransferBenefit) {
        return false;
      }
      if (
        profile?.salary_bank &&
        profile.salary_bank !== '기타' &&
        b.bank_name !== profile.salary_bank
      ) {
        return false;
      }
    }

    // 카테고리 필터
    if (filters.categoryFilter !== 'ALL') {
      if (!checkCategoryMatch(b, filters.categoryFilter)) {
        return false;
      }
    }

    return true;
  });

  // 2. 검색어가 없거나 은행명 단독 검색인 경우: 내 조건 기준 최대 혜택 순 정렬
  if (!q || (detectedBank && remainingTokens.length === 0)) {
    return [...pool]
      .map((item) => ({ item, value: calculateBenefitValueScore(item, profile) }))
      .sort((a, b) => {
        if (b.value.totalScore !== a.value.totalScore) {
          return b.value.totalScore - a.value.totalScore;
        }
        if (b.value.estimatedMonthlyCap !== a.value.estimatedMonthlyCap) {
          return b.value.estimatedMonthlyCap - a.value.estimatedMonthlyCap;
        }
        if (b.value.effectiveRate !== a.value.effectiveRate) {
          return b.value.effectiveRate - a.value.effectiveRate;
        }
        return a.value.effectiveMinSpend - b.value.effectiveMinSpend;
      })
      .map((entry) => entry.item);
  }

  // 3. 토큰 확장 (줄임말·동의어·조사 제거) + RRF 유사도 랭킹 계산
  const expandedGroups = remainingTokens.map((token) => expandKoreanToken(token));

  const scored = pool.map((item) => {
    let tagScore = 0;
    let titleScore = 0;
    let detailScore = 0;

    const rawTags = item.search_tags || [];
    const itemTags = rawTags.map((t) => ({
      lower: t.toLowerCase(),
      compact: normalizeCompact(t),
      choseong: extractChoseong(t),
    }));

    const itemTitleLower = item.title.toLowerCase();
    const itemTitleCompact = normalizeCompact(item.title);
    const itemTitleChoseong = extractChoseong(item.title);
    const itemTitleWords = item.title
      .split(/[\s·•\-_/.,()]+/)
      .map((w) => normalizeCompact(w))
      .filter(Boolean);

    const itemDetailLower = item.detail.toLowerCase();
    const itemDetailCompact = normalizeCompact(item.detail);

    for (const group of expandedGroups) {
      let bestTagForGroup = 0;
      let bestTitleForGroup = 0;
      let bestDetailForGroup = 0;

      for (const candidate of group.expanded) {
        const candLower = candidate.toLowerCase();
        const candCompact = normalizeCompact(candidate);
        if (!candCompact) continue;

        const isChoseong = isChoseongQuery(candCompact);

        // A. 태그 매칭
        for (const tag of itemTags) {
          if (isChoseong) {
            if (tag.choseong === candCompact) {
              bestTagForGroup = Math.max(bestTagForGroup, 9);
            } else if (tag.choseong.includes(candCompact)) {
              bestTagForGroup = Math.max(bestTagForGroup, 5);
            }
            continue;
          }

          if (tag.lower === candLower || tag.compact === candCompact) {
            bestTagForGroup = Math.max(bestTagForGroup, 10);
          } else if (tag.compact.includes(candCompact) || tag.lower.includes(candLower)) {
            bestTagForGroup = Math.max(bestTagForGroup, 6);
          } else if (isKoreanAbbreviationSubsequence(candCompact, tag.compact)) {
            // 예: "올영" -> "올리브영", "배민" -> "배달의민족" (사전에 없는 신규 브랜드도 자동 지원)
            bestTagForGroup = Math.max(bestTagForGroup, 7);
          } else if (
            candCompact.length >= 3 &&
            tag.compact.length >= 3 &&
            levenshteinDistance(candCompact, tag.compact) <= 1
          ) {
            // 오타 허용 (예: "올리브령", "스타법스", "에버렌드")
            bestTagForGroup = Math.max(bestTagForGroup, 4);
          }
        }

        // B. 제목 매칭
        if (isChoseong) {
          if (itemTitleChoseong.includes(candCompact)) {
            bestTitleForGroup = Math.max(bestTitleForGroup, 6);
          }
        } else if (itemTitleLower.includes(candLower) || itemTitleCompact.includes(candCompact)) {
          bestTitleForGroup = Math.max(bestTitleForGroup, 8);
        } else {
          for (const word of itemTitleWords) {
            if (isKoreanAbbreviationSubsequence(candCompact, word)) {
              bestTitleForGroup = Math.max(bestTitleForGroup, 6);
            } else if (
              candCompact.length >= 3 &&
              word.length >= 3 &&
              levenshteinDistance(candCompact, word) <= 1
            ) {
              bestTitleForGroup = Math.max(bestTitleForGroup, 4);
            }
          }
        }

        // C. 상세 설명 매칭
        if (!isChoseong) {
          if (itemDetailLower.includes(candLower) || itemDetailCompact.includes(candCompact)) {
            bestDetailForGroup = Math.max(bestDetailForGroup, 3);
          }
        }
      }

      tagScore += bestTagForGroup;
      titleScore += bestTitleForGroup;
      detailScore += bestDetailForGroup;
    }

    const rrfScore =
      (tagScore > 0 ? 1 / (60 + Math.max(1, 100 - tagScore)) : 0) +
      (titleScore > 0 ? 1 / (60 + Math.max(1, 100 - titleScore)) : 0) +
      (detailScore > 0 ? 1 / (60 + Math.max(1, 100 - detailScore)) : 0);

    const totalMatches = tagScore + titleScore + detailScore;
    const isDirectMatch = tagScore > 0 || titleScore > 0;
    const benefitValue = calculateBenefitValueScore(item, profile);

    return {
      item,
      rrfScore,
      isDirectMatch,
      benefitValue,
      hasMatch: totalMatches > 0,
    };
  });

  const matched = scored.filter((s) => s.hasMatch);
  const maxRrf = matched.reduce((max, s) => Math.max(max, s.rrfScore), 0) || 1;

  return matched
    .map((s) => {
      // 직접 매칭(태그/제목) 그룹이 상세 설명 단독 매칭보다 항상 우선하며,
      // 같은 그룹 내에서는 검색어 적합도(35%) + 최대 혜택 가치 점수(65%)로 정렬
      const relevanceNormalized = (s.rrfScore / maxRrf) * 100;
      const directGroupBonus = s.isDirectMatch ? 1000 : 0;
      const finalScore =
        directGroupBonus + relevanceNormalized * 0.35 + s.benefitValue.totalScore * 0.65;

      return { ...s, finalScore };
    })
    .sort((a, b) => {
      if (b.finalScore !== a.finalScore) {
        return b.finalScore - a.finalScore;
      }
      if (b.benefitValue.estimatedMonthlyCap !== a.benefitValue.estimatedMonthlyCap) {
        return b.benefitValue.estimatedMonthlyCap - a.benefitValue.estimatedMonthlyCap;
      }
      return b.benefitValue.effectiveRate - a.benefitValue.effectiveRate;
    })
    .map((s) => s.item);
}

export function checkCategoryMatch(b: Benefit, category: string): boolean {
  const textToScan = `${b.title} ${b.detail} ${(b.search_tags || []).join(' ')}`.toLowerCase();

  switch (category) {
    case 'PX/군마트':
      return textToScan.includes('px') || textToScan.includes('군마트') || textToScan.includes('해군마트');
    case '대중교통':
      return (
        textToScan.includes('버스') ||
        textToScan.includes('지하철') ||
        textToScan.includes('교통') ||
        textToScan.includes('택시') ||
        textToScan.includes('철도') ||
        textToScan.includes('ktx')
      );
    case '편의점':
      return (
        textToScan.includes('편의점') ||
        textToScan.includes('gs25') ||
        textToScan.includes('cu') ||
        textToScan.includes('이마트24')
      );
    case '카페/외식':
      return (
        textToScan.includes('커피') ||
        textToScan.includes('스타벅스') ||
        textToScan.includes('메가') ||
        textToScan.includes('아웃백') ||
        textToScan.includes('패스트푸드') ||
        textToScan.includes('외식')
      );
    case '배달/쇼핑':
      return (
        textToScan.includes('배달') ||
        textToScan.includes('쇼핑') ||
        textToScan.includes('쿠팡') ||
        textToScan.includes('무신사') ||
        textToScan.includes('네이버')
      );
    case 'OTT/디지털':
      return (
        textToScan.includes('ott') ||
        textToScan.includes('넷플릭스') ||
        textToScan.includes('유튜브') ||
        textToScan.includes('티빙') ||
        textToScan.includes('구독') ||
        textToScan.includes('게임') ||
        textToScan.includes('pc방')
      );
    case '문화/여가':
      return (
        textToScan.includes('영화') ||
        textToScan.includes('cgv') ||
        textToScan.includes('놀이공원') ||
        textToScan.includes('에버랜드') ||
        textToScan.includes('롯데월드') ||
        textToScan.includes('여행') ||
        textToScan.includes('콘도')
      );
    case '도서/어학':
      return (
        textToScan.includes('도서') ||
        textToScan.includes('책') ||
        textToScan.includes('알라딘') ||
        textToScan.includes('교보') ||
        textToScan.includes('어학') ||
        textToScan.includes('토익')
      );
    case '통신/보험':
      return textToScan.includes('통신') || textToScan.includes('보험') || textToScan.includes('휴대폰');
    default:
      return true;
  }
}
