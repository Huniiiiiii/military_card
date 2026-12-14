/**
 * 한국어 줄임말·신조어·영한 표기·동의어 사전 및 초성/오타 보정 유틸리티
 */

// 한글 초성 테이블 (유니코드 0xAC00 기준)
const CHOSEONG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

/**
 * 문자열에서 한글 음절을 초성으로 변환합니다. (예: "올리브영" -> "ㅇㄹㅂㅇ")
 */
export function extractChoseong(text: string): string {
  let result = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const index = Math.floor((code - 0xac00) / 588);
      result += CHOSEONG_LIST[index];
    } else if (ch >= 'ㄱ' && ch <= 'ㅎ') {
      result += ch;
    } else if (/[a-z0-9]/i.test(ch)) {
      result += ch.toLowerCase();
    }
  }
  return result;
}

/**
 * 문자열이 순수 한글 초성으로만 이루어져 있는지 확인 (길이 2 이상)
 */
export function isChoseongQuery(token: string): boolean {
  return token.length >= 2 && /^[ㄱ-ㅎ]+$/.test(token);
}

/**
 * 공백 및 특수기호(·, -, _, /) 제거 후 소문자 정규화
 */
export function normalizeCompact(text: string): string {
  return text.toLowerCase().replace(/[\s·•\-_/.,()]+/g, '');
}

/**
 * 한국어 줄임말 / 은어 / 영한 표기 / 유사어 -> 표준 검색 키워드 매핑
 * key는 소문자·공백제거 기준
 */
export const KOREAN_SEARCH_SYNONYMS: Record<string, string[]> = {
  // 뷰티 / 생활 / 쇼핑
  올영: ['올리브영'],
  올리브: ['올리브영'],
  oliveyoung: ['올리브영'],
  화장품: ['올리브영'],
  드럭스토어: ['올리브영'],
  다소: ['다이소'],
  daiso: ['다이소'],
  무신: ['무신사'],
  무탠다드: ['무신사'],
  musinsa: ['무신사'],
  이구: ['29CM'],
  이구센치: ['29CM'],
  이구씨엠: ['29CM'],
  지마켓: ['G마켓'],
  쥐마켓: ['G마켓'],
  gmarket: ['G마켓'],
  쿠팡: ['쿠팡', '쿠팡와우'],
  coupang: ['쿠팡'],
  쿠와우: ['쿠팡와우'],
  와우멤버십: ['쿠팡와우'],
  와우: ['쿠팡와우'],
  십일번가: ['11번가'],
  옷: ['패션', '의류', '무신사', '29CM'],
  엘지: ['LG전자'],
  엘지전자: ['LG전자'],
  lg: ['LG전자'],
  가전제품: ['LG전자', '가전'],

  // PX / 군마트 / 군 복지
  피엑스: ['PX', '군마트'],
  피엑: ['PX', '군마트'],
  충성마트: ['PX', '군마트'],
  충성클럽: ['PX', '군마트'],
  영내마트: ['PX', '군마트'],
  부대마트: ['PX', '군마트'],
  군대마트: ['PX', '군마트'],
  px: ['PX', '군마트'],
  해군마트: ['해군마트', 'PX', '군마트'],
  체단장: ['군 체력단련장', '골프'],
  체력단련장: ['군 체력단련장'],
  골프장: ['군 체력단련장', '골프'],
  휴양소: ['군 휴양시설', '국군콘도'],
  복지단: ['국군콘도', '군 휴양시설'],
  군콘도: ['국군콘도'],
  경조: ['경조사'],
  군급여: ['군 급여'],
  병급여: ['군 급여'],
  월급: ['군 급여'],
  봉급: ['군 급여'],
  급여이체: ['군 급여'],

  // 편의점
  씨유: ['CU', '편의점'],
  씨유편의점: ['CU', '편의점'],
  cu편의점: ['CU', '편의점'],
  지에스: ['GS25', '편의점'],
  지에스25: ['GS25', '편의점'],
  gs: ['GS25', '편의점'],
  gs편의점: ['GS25', '편의점'],
  이마트: ['이마트24', '편의점'],
  이마트편의점: ['이마트24', '편의점'],
  이24: ['이마트24', '편의점'],
  emart: ['이마트24', '편의점'],
  편점: ['편의점'],
  편의: ['편의점'],

  // 카페 / 커피
  스벅: ['스타벅스'],
  별다방: ['스타벅스'],
  starbucks: ['스타벅스'],
  sbux: ['스타벅스'],
  메가: ['메가커피', '메가MGC커피'],
  메가엠지씨: ['메가MGC커피', '메가커피'],
  메가오더: ['메가오더', '메가MGC커피'],
  mgc: ['메가MGC커피', '메가커피'],
  컴포즈: ['컴포즈커피'],
  compose: ['컴포즈커피'],
  백다방: ['빽다방'],
  이디야커피: ['이디야'],
  ediya: ['이디야'],
  폴바셋: ['폴바셋', '커피'],
  매머드: ['매머드커피', '커피'],
  아아: ['커피', '카페'],
  아메리카노: ['커피', '카페'],
  라떼: ['커피', '카페'],
  디저트: ['카페', '커피'],

  // 배달 / 외식 / 패스트푸드
  배민: ['배달의민족', '배달'],
  배달민족: ['배달의민족', '배달'],
  쿠이츠: ['쿠팡이츠', '배달'],
  이츠: ['쿠팡이츠', '배달'],
  요기: ['요기요', '배달'],
  배달앱: ['배달', '배달의민족', '쿠팡이츠', '요기요'],
  치킨: ['배달', '외식'],
  야식: ['배달', '편의점'],
  맥날: ['맥도날드', '패스트푸드'],
  맥도: ['맥도날드', '패스트푸드'],
  mcdonald: ['맥도날드', '패스트푸드'],
  롯리: ['롯데리아', '패스트푸드'],
  맘터: ['맘스터치', '패스트푸드'],
  섭웨이: ['써브웨이', '패스트푸드'],
  서브웨이: ['써브웨이', '패스트푸드'],
  subway: ['써브웨이', '패스트푸드'],
  버킹: ['버거킹', '패스트푸드'],
  burgerking: ['버거킹', '패스트푸드'],
  케이에프씨: ['KFC', '패스트푸드'],
  버거: ['햄버거', '패스트푸드'],
  빕스: ['VIPS', '외식'],
  vips: ['VIPS', '외식'],
  아웃백스테이크: ['아웃백'],
  outback: ['아웃백'],
  스테이크: ['아웃백', 'VIPS'],
  패밀리레스토랑: ['아웃백', 'VIPS', '레스토랑'],

  // 교통 / 기차 / 택시
  케이티엑스: ['KTX', '철도', '기차'],
  크트엑스: ['KTX', '철도', '기차'],
  에스알티: ['SRT', '철도', '기차'],
  아이티엑스: ['ITX', '철도', '기차'],
  코레일: ['KTX', '철도', '기차'],
  기차표: ['기차', '철도', 'KTX', 'SRT'],
  열차: ['기차', '철도', 'KTX', 'SRT'],
  새마을: ['철도', '기차'],
  무궁화: ['철도', '기차'],
  카택: ['카카오T', '택시'],
  카카오택시: ['카카오T', '택시'],
  카카오티: ['카카오T', '택시'],
  kakaot: ['카카오T', '택시'],
  전철: ['지하철', '대중교통'],
  시내버스: ['버스', '대중교통'],
  교통카드: ['대중교통', '버스', '지하철'],
  고속: ['고속버스'],
  시외: ['시외버스'],
  터미널: ['고속버스', '시외버스'],
  쏘카: ['쏘카', '렌터카'],
  소카: ['쏘카', '렌터카'],
  socar: ['쏘카', '렌터카'],
  카셰어링: ['쏘카', '렌터카'],
  렌트카: ['렌터카', '쏘카'],

  // OTT / 구독 / 디지털 / 게임 / 네이버
  넷플: ['넷플릭스', 'OTT'],
  넷플릭: ['넷플릭스', 'OTT'],
  netflix: ['넷플릭스', 'OTT'],
  유튭: ['유튜브 프리미엄', 'OTT'],
  유튜브: ['유튜브 프리미엄', 'OTT'],
  유프: ['유튜브 프리미엄', 'OTT'],
  유튭프: ['유튜브 프리미엄', 'OTT'],
  youtube: ['유튜브 프리미엄', 'OTT'],
  티빙: ['티빙', 'OTT'],
  tving: ['티빙', 'OTT'],
  왓챠: ['왓챠', 'OTT'],
  watcha: ['왓챠', 'OTT'],
  스포티비: ['SPOTV NOW'],
  스포티비나우: ['SPOTV NOW'],
  spotv: ['SPOTV NOW'],
  지니: ['지니뮤직'],
  지니뮤직: ['지니뮤직', '음악'],
  노래: ['지니뮤직', '음악'],
  네플: ['네이버플러스 멤버십', '네이버플러스'],
  네플멤: ['네이버플러스 멤버십', '네이버플러스'],
  네멤: ['네이버플러스 멤버십', '네이버플러스'],
  네이버멤버십: ['네이버플러스 멤버십', '네이버플러스'],
  네페: ['네이버페이', 'Npay'],
  엔페이: ['네이버페이', 'Npay'],
  npay: ['네이버페이', 'Npay'],
  네웹: ['네이버웹툰'],
  웹툰: ['네이버웹툰'],
  피방: ['PC방', '게임'],
  피씨방: ['PC방', '게임'],
  피시방: ['PC방', '게임'],
  pc방: ['PC방', '게임'],
  롤: ['라이엇게임즈', '게임'],
  발로란트: ['라이엇게임즈', '게임'],
  라이엇: ['라이엇게임즈', '게임'],
  riot: ['라이엇게임즈', '게임'],
  메이플: ['넥슨', '게임'],
  피파: ['넥슨', '게임'],
  서든: ['넥슨', '게임'],
  nexon: ['넥슨', '게임'],
  앱스: ['앱스토어'],
  appstore: ['앱스토어'],
  구플: ['구글플레이'],
  플레이스토어: ['구글플레이'],
  googleplay: ['구글플레이'],

  // 영화 / 놀이공원 / 여행
  씨지브이: ['CGV', '영화'],
  씨지비: ['CGV', '영화'],
  시지브이: ['CGV', '영화'],
  극장: ['영화관', '영화', 'CGV'],
  팝콘: ['팝콘', 'CGV', '영화'],
  에버: ['에버랜드', '놀이공원'],
  everland: ['에버랜드', '놀이공원'],
  롯월: ['롯데월드', '놀이공원'],
  lotteworld: ['롯데월드', '놀이공원'],
  캐비: ['캐리비안베이', '놀이공원'],
  워터파크: ['캐리비안베이', '놀이공원'],
  놀공: ['놀이공원', '테마파크'],
  야놀자: ['야놀자', 'NOL', '숙박'],
  놀: ['NOL', '야놀자', '숙박'],
  nol: ['NOL', '야놀자', '숙박'],
  모텔: ['숙박', 'NOL', '야놀자'],
  펜션: ['숙박', '콘도', '여행'],
  라운지: ['공항라운지', '라운지', '더라운지'],
  인천공항: ['공항라운지', '공항'],
  김포공항: ['공항라운지', '공항'],
  트래블: ['트래블로그', '해외결제'],
  트레블로그: ['트래블로그', '해외결제'],
  직구: ['해외직구', '해외결제'],

  // 도서 / 어학 / 운동 / 통신 / 보험
  교보: ['교보문고', '도서'],
  예스24: ['YES24', '도서'],
  예스이십사: ['YES24', '도서'],
  서점: ['도서', '교보문고', '알라딘', 'YES24'],
  문제집: ['도서', '책'],
  오픽: ['OPIc', '어학시험'],
  opic: ['OPIc', '어학시험'],
  텝스: ['TEPS', '어학시험'],
  teps: ['TEPS', '어학시험'],
  토익: ['토익', 'TOEIC', '어학시험'],
  toeic: ['TOEIC', '토익', '어학시험'],
  제이피티: ['JPT', '어학시험'],
  에이치에스케이: ['HSK', '어학시험'],
  인강: ['해커스', '어학'],
  영어: ['해커스', '어학', '토익'],
  헬스: ['헬스장', '스포츠', '운동'],
  피트니스: ['헬스장', '스포츠', '운동'],
  짐: ['헬스장', '운동'],
  에스케이: ['SKT', '통신비'],
  sk: ['SKT', '통신비'],
  스크트: ['SKT', '통신비'],
  케이티: ['KT', '통신비'],
  kt: ['KT', '통신비'],
  유플러스: ['LG U+', '통신비'],
  엘지유플러스: ['LG U+', '통신비'],
  lgu: ['LG U+', '통신비'],
  폰비: ['통신비', '휴대폰'],
  폰요금: ['통신비', '휴대폰'],
  핸드폰: ['휴대폰', '통신비', '휴대폰보험'],
  핸드폰요금: ['통신비', '휴대폰'],
  휴대폰요금: ['통신비', '휴대폰'],
  요금제: ['통신비', '알뜰폰'],
  폰보험: ['휴대폰보험', '파손보험'],
  액정: ['휴대폰보험', '파손보험'],
  파손: ['파손보험', '휴대폰보험'],
  상해: ['상해보험', '보험'],
};

// 자연어 검색어 끝에 붙는 조사·일반 어미 제거용 목록 (긴 것부터)
const KOREAN_TRAILING_PARTICLES = [
  '에서', '으로', '이랑', '하고', '까지', '부터', '보다',
  '할인', '캐시백', '적립', '혜택', '추천',
  '은', '는', '이', '가', '을', '를', '에', '로', '도', '만', '의', '랑',
];

/**
 * 토큰 끝의 한국어 조사/일반 접미사를 안전하게 제거합니다.
 * 예: "올영에서" -> "올영", "스타벅스할인" -> "스타벅스"
 */
export function stripKoreanParticle(token: string): string {
  const compact = normalizeCompact(token);
  if (compact.length < 3) return compact;

  // 이미 사전에 정확히 존재하는 단어는 그대로 유지
  if (KOREAN_SEARCH_SYNONYMS[compact]) {
    return compact;
  }

  for (const suffix of KOREAN_TRAILING_PARTICLES) {
    if (compact.endsWith(suffix)) {
      const stem = compact.slice(0, compact.length - suffix.length);
      if (stem.length >= 2) {
        return stem;
      }
    }
  }

  return compact;
}

/**
 * 단일 검색 토큰을 동의어/줄임말 사전으로 확장합니다.
 */
export function expandKoreanToken(rawToken: string): {
  original: string;
  stem: string;
  expanded: string[];
  matchedSynonym: boolean;
} {
  const original = normalizeCompact(rawToken);
  const stem = stripKoreanParticle(rawToken);
  const expandedSet = new Set<string>();
  let matchedSynonym = false;

  if (original) expandedSet.add(original);
  if (stem && stem !== original) expandedSet.add(stem);

  // 1. 정확 일치 사전 조회
  const direct = KOREAN_SEARCH_SYNONYMS[original] || KOREAN_SEARCH_SYNONYMS[stem];
  if (direct) {
    matchedSynonym = true;
    for (const term of direct) {
      expandedSet.add(term.toLowerCase());
    }
  }

  // 2. 순수 초성 검색(예: ㅇㅇ, ㅅㅂ, ㅂㅁ)이 사전 키의 초성과 일치하는 경우 확장
  if (!matchedSynonym && isChoseongQuery(original)) {
    for (const [aliasKey, targets] of Object.entries(KOREAN_SEARCH_SYNONYMS)) {
      if (extractChoseong(aliasKey) === original) {
        matchedSynonym = true;
        for (const term of targets) {
          expandedSet.add(term.toLowerCase());
        }
      }
    }
  }

  return {
    original,
    stem,
    expanded: Array.from(expandedSet),
    matchedSynonym,
  };
}

/**
 * Levenshtein 편집 거리 계산 (오타 허용 검색용)
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  // 길이 차이가 2 이상이면 오타 매칭(최대 1)에서 바로 탈락
  if (Math.abs(a.length - b.length) > 1) return 2;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

/**
 * 약어 부분 수열(Subsequence) 판별: 예) "올영" in "올리브영", "스벅"은 사전 처리, "교보" in "교보문고"
 * 최소 2글자 한글 토큰이고, 첫 글자가 일치하며 모든 글자가 순서대로 포함될 때 true
 */
export function isKoreanAbbreviationSubsequence(query: string, target: string): boolean {
  if (query.length < 2 || query.length >= target.length) return false;
  if (!/^[가-힣]+$/.test(query) || !/^[가-힣]+$/.test(target)) return false;
  // 첫 글자는 반드시 일치해야 오탐 방지 (예: "올영" -> "올리브영", "배민" -> "배달의민족")
  if (query[0] !== target[0]) return false;

  let qi = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (query[qi] === target[ti]) {
      qi++;
    }
  }
  return qi === query.length;
}
