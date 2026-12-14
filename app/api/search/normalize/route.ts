import { NextRequest, NextResponse } from 'next/server';

const MAX_CACHE_SIZE = 200;
const normalizeCache = new Map<string, string[]>();

const SYSTEM_PROMPT = `당신은 대한민국 군인 나라사랑카드(신한, 하나, IBK기업은행) 혜택 검색어 정리 도우미입니다.
사용자가 입력한 줄임말, 신조어, 오타, 자연어 질문, 구어체 검색어를 카드 혜택 검색에 적합한 표준 브랜드명/카테고리 키워드 배열(JSON)로 변환하세요.

줄임말/신조어 변환 예시:
- 올영 -> ["올리브영"]
- 스벅, 별다방 -> ["스타벅스", "커피"]
- 배민 -> ["배달의민족", "배달"]
- 쿠이츠 -> ["쿠팡이츠", "배달"]
- 맥날/롯리/맘터/섭웨이 -> ["맥도날드"/"롯데리아"/"맘스터치"/"써브웨이", "패스트푸드"]
- 넷플/유튭/유프 -> ["넷플릭스"/"유튜브 프리미엄", "OTT"]
- 네플/네페/네웹 -> ["네이버플러스 멤버십"/"네이버페이"/"네이버웹툰"]
- 피방/롤/메이플 -> ["PC방"/"라이엇게임즈"/"넥슨", "게임"]
- 카택 -> ["카카오T", "택시"]
- 롯월/에버/캐비 -> ["롯데월드"/"에버랜드"/"캐리비안베이", "놀이공원"]
- 충성마트/영내마트/피엑스 -> ["PX", "군마트"]
- 체단장/휴양소 -> ["군 체력단련장", "국군콘도"]

카테고리/키워드 예시:
- PX, 군마트, 해군마트, GS25, CU, 이마트24, 편의점, 간식
- 시내버스, 지하철, 대중교통, KTX, SRT, 철도, 기차, 고속버스, 택시, 카카오T, 쏘카
- 스타벅스, 커피, 카페, 메가커피, 이디야, 아웃백, VIPS, 패스트푸드, 배달, 배달의민족, 쿠팡이츠, 요기요
- 쿠팡, 무신사, 29CM, 다이소, 올리브영, G마켓, 온라인쇼핑, 쇼핑
- 넷플릭스, 유튜브 프리미엄, 티빙, 왓챠, OTT, 구독, 게임, PC방, 네이버페이, 네이버플러스 멤버십
- CGV, 영화, 에버랜드, 롯데월드, 테마파크, 놀이공원, 국군콘도, NOL, 야놀자, 공항라운지
- 알라딘, 교보문고, YES24, 도서, 책, 토익, 어학시험, 해커스
- 통신비, 휴대폰, 휴대폰보험, 상해보험, 보험, 군 급여, 헬스장, 해외결제, 트래블로그

규칙:
1. 반드시 {"keywords": ["키워드1", "키워드2", ...]} 형태의 JSON만 출력하세요.
2. 키워드는 1~6개 사이로, 가장 관련도 높은 표준 브랜드명/카테고리 명사만 포함하세요.
3. 불필요한 조사, 서술어("할인돼?", "어디서", "추천해줘" 등)는 제거하세요.
4. 사용자가 특정 은행(신한, 하나, IBK, 기업은행 등)을 언급한 경우 해당 은행명("신한은행", "하나은행", "IBK기업은행")을 반드시 키워드에 유지하세요.
5. 줄임말이나 신조어는 반드시 공식 브랜드명으로 풀어쓰세요.`;

function fallbackTokenize(query: string): string[] {
  return query
    .trim()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawQuery = typeof body?.query === 'string' ? body.query.trim() : '';

    if (!rawQuery) {
      return NextResponse.json({
        originalQuery: '',
        normalizedKeywords: [],
        usedGemini: false,
      });
    }

    const cached = normalizeCache.get(rawQuery);
    if (cached) {
      return NextResponse.json({
        originalQuery: rawQuery,
        normalizedKeywords: cached,
        usedGemini: true,
        cached: true,
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your-gemini-api-key-here') {
      return NextResponse.json({
        originalQuery: rawQuery,
        normalizedKeywords: fallbackTokenize(rawQuery),
        usedGemini: false,
      });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_PROMPT }],
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: `검색어: "${rawQuery}"` }],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 150,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) {
        return NextResponse.json({
          originalQuery: rawQuery,
          normalizedKeywords: fallbackTokenize(rawQuery),
          usedGemini: false,
        });
      }

      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        return NextResponse.json({
          originalQuery: rawQuery,
          normalizedKeywords: fallbackTokenize(rawQuery),
          usedGemini: false,
        });
      }

      const parsed = JSON.parse(text);
      const keywords: string[] = Array.isArray(parsed?.keywords)
        ? parsed.keywords
            .filter((k: unknown): k is string => typeof k === 'string' && k.trim().length > 0)
            .map((k: string) => k.trim())
            .slice(0, 6)
        : fallbackTokenize(rawQuery);

      if (keywords.length > 0) {
        if (normalizeCache.size >= MAX_CACHE_SIZE) {
          const firstKey = normalizeCache.keys().next().value;
          if (firstKey !== undefined) {
            normalizeCache.delete(firstKey);
          }
        }
        normalizeCache.set(rawQuery, keywords);
      }

      return NextResponse.json({
        originalQuery: rawQuery,
        normalizedKeywords: keywords.length > 0 ? keywords : fallbackTokenize(rawQuery),
        usedGemini: true,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    return NextResponse.json(
      {
        originalQuery: '',
        normalizedKeywords: [],
        usedGemini: false,
      },
      { status: 200 }
    );
  }
}
