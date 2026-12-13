'use client';

import React from 'react';
import Link from 'next/link';
import { Shield, UserCog, ShieldAlert, ChevronRight, Info, Sparkles } from 'lucide-react';

export default function MorePage() {
  return (
    <div className="min-h-full bg-[#F9FAFC] px-5 py-5 space-y-6">
      {/* 앱 브랜딩 헤더 */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#4F46E5] flex items-center justify-center text-white shadow-sm shadow-indigo-500/30">
          <Shield className="w-5 h-5 fill-white/20" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">혜택모아</h1>
          <p className="text-xs text-slate-500">신한 · 하나 · IBK 나라사랑카드 통합 검색</p>
        </div>
      </div>

      {/* 메뉴 리스트 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden shadow-2xs">
        <Link
          href="/profile"
          className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
              <UserCog className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">내 군 생활 정보 설정</div>
              <div className="text-xs text-slate-500">보유 카드, 급여이체 은행, 소속 군 관리</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/admin"
          className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <ShieldAlert className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">관리자 대시보드</div>
              <div className="text-xs text-slate-500">카드 혜택 데이터 등록 및 수정</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>
      </div>

      {/* 서비스 안내 카드 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 shadow-2xs">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#4F46E5]">
          <Sparkles className="w-4 h-4" />
          <span>약관 기반 안내 원칙</span>
        </div>
        <div className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            혜택모아는 각 은행 나라사랑카드 공식 약관의 전월 실적 구간, 월간 통합 한도, 군 급여
            이체 우대 조건을 바탕으로 검색 결과를 제공합니다.
          </p>
        </div>
      </div>
    </div>
  );
}
