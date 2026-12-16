export type PopularBadge = 'NEW' | 'UP' | 'DASH';

export interface PopularKeywordEntry {
  keyword: string;
  query: string;
}

export interface RankedPopularKeyword extends PopularKeywordEntry {
  rank: number;
  badge: PopularBadge;
}

export const POPULAR_KEYWORD_POOL: PopularKeywordEntry[] = [
  { keyword: 'PX·군마트 최대 50% 할인', query: 'PX' },
  { keyword: 'IBK 나라사랑카드 혜택', query: 'IBK' },
  { keyword: '신한 나라사랑카드 혜택', query: '신한' },
  { keyword: '하나 나라사랑카드 혜택', query: '하나' },
  { keyword: '휴가 중 영화 할인', query: '영화' },
  { keyword: 'CGV 팝콘 스몰세트 무료', query: 'CGV' },
  { keyword: '스타벅스 20% 캐시백', query: '스타벅스' },
  { keyword: '메가커피·컴포즈 카페 할인', query: '카페' },
  { keyword: 'GS25·CU 편의점 20% 캐시백', query: '편의점' },
  { keyword: '배달의민족·쿠팡이츠 20% 할인', query: '배달' },
  { keyword: 'KTX·SRT 휴가 기차 할인', query: 'KTX' },
  { keyword: '시내버스·지하철 20% 캐시백', query: '대중교통' },
  { keyword: '카카오T 택시 최대 20% 캐시백', query: '택시' },
  { keyword: '에버랜드·롯데월드 50% 할인', query: '놀이공원' },
  { keyword: '넷플릭스·유튜브 프리미엄 할인', query: 'OTT' },
  { keyword: '무신사·온라인 쇼핑 10% 캐시백', query: '무신사' },
  { keyword: '교보문고·알라딘 도서 할인', query: '도서' },
  { keyword: '토익·오픽 어학시험 할인', query: '토익' },
  { keyword: '아웃백·VIPS 외식 20% 캐시백', query: '아웃백' },
  { keyword: '맥도날드·버거킹 패스트푸드 할인', query: '패스트푸드' },
  { keyword: '휴대폰 통신요금 자동납부 할인', query: '통신비' },
  { keyword: '군 체력단련장·휴양시설 20% 할인', query: '군 휴양시설' },
  { keyword: '국군 콘도·호텔 20% 캐시백', query: '콘도' },
  { keyword: '해외여행 결제 수수료 면제', query: '해외결제' },
  { keyword: 'CU 행사상품 최대 30% 즉시할인', query: 'CU' },
  { keyword: '고속버스 휴가 복귀 할인', query: '고속버스' },
  { keyword: 'GS25 해군마트 캐시백', query: '해군마트' },
  { keyword: '쿠팡와우·네이버플러스 10% 할인', query: '구독' },
  { keyword: '네이버웹툰·앱스토어 결제 할인', query: '네이버웹툰' },
  { keyword: '이디야·빽다방 커피 캐시백', query: '커피' },
  { keyword: 'SRT 휴가 열차 예매 혜택', query: 'SRT' },
  { keyword: 'YES24·알라딘 온라인 도서 할인', query: '알라딘' },
  { keyword: '군 급여 우대 실적 면제 혜택', query: '군 급여' },
  { keyword: '현역병 경조사 지원 혜택', query: '경조사' },
  { keyword: '써브웨이·KFC 간식 캐시백', query: '써브웨이' },
  { keyword: '요기요 배달 앱 캐시백', query: '요기요' },
  { keyword: 'G마켓·11번가 온라인 쇼핑 할인', query: '온라인쇼핑' },
  { keyword: '29CM 패션 쇼핑 10% 캐시백', query: '29CM' },
  { keyword: '시외버스·철도 광역교통 할인', query: '광역교통' },
  { keyword: '롯데월드 자유이용권 반값 할인', query: '롯데월드' },
  { keyword: '에버랜드 휴가 나들이 50% 할인', query: '에버랜드' },
  { keyword: '유튜브 프리미엄 구독 캐시백', query: '유튜브' },
  { keyword: '넷플릭스 월 구독료 할인', query: '넷플릭스' },
  { keyword: '구글플레이·앱스토어 인앱 할인', query: '구글플레이' },
  { keyword: 'SKT·KT·LG U+ 요금 캐시백', query: '휴대폰' },
  { keyword: '알뜰폰 자동납부 캐시백', query: '알뜰폰' },
  { keyword: 'OPIc·TEPS 어학 응시료 혜택', query: '어학시험' },
  { keyword: '트래블로그 해외 환전·결제 혜택', query: '트래블로그' },
  { keyword: '외박·외출 택시비 20% 절약', query: '택시' },
  { keyword: '주말·휴가 외식비 캐시백 모음', query: '외식' },
];

export const POPULAR_ROTATION_INTERVAL_MS = 5 * 60 * 60 * 1000; // 5시간

const BADGES: PopularBadge[] = ['NEW', 'UP', 'DASH'];

/**
 * 5시간 단위 시드 기반 결정적 PRNG (Mulberry32)
 * - 5시간마다 완전히 다른 3개 항목·순위·배지로 랜덤 갱신
 * - 같은 5시간 구간 내에서는 새로고침해도 일관된 순위 유지
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getPopularTimeSlot(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / POPULAR_ROTATION_INTERVAL_MS);
}

export function getPopularKeywordsForSlot(
  slot: number,
  count: number = 3
): RankedPopularKeyword[] {
  const rand = createSeededRandom(slot * 2654435761 + 1013904223);
  const pool = [...POPULAR_KEYWORD_POOL];

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, count).map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    badge: BADGES[Math.floor(rand() * BADGES.length)],
  }));
}
