'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, User, ShieldAlert } from 'lucide-react';

interface MobileLayoutProps {
  children: React.ReactNode;
}

export function MobileLayout({ children }: MobileLayoutProps) {
  const pathname = usePathname();

  // 어드민 페이지는 독립적인 넓은 대시보드 레이아웃을 사용
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center py-0 sm:py-6">
      <div className="w-full max-w-md bg-white min-h-screen sm:min-h-[844px] sm:max-h-[920px] sm:rounded-3xl shadow-xl flex flex-col overflow-hidden border border-slate-200/80 relative">
        {/* 상단 공통 헤더 */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm shadow-blue-500/20">
              군
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                나라사랑 혜택
              </span>
              <span className="text-[10px] text-slate-600 font-medium -mt-0.5">
                신한 · 하나 · IBK 통합 검색
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href="/profile"
              className={`px-2.5 py-1 text-xs rounded-full font-medium transition-all flex items-center gap-1 ${
                pathname === '/profile'
                  ? 'bg-blue-50 text-blue-600 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>프로필</span>
            </Link>
            <Link
              href="/admin"
              className="p-1.5 text-slate-600 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
              title="관리자 페이지"
            >
              <ShieldAlert className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* 본문 콘텐츠 스크롤 영역 */}
        <main className="flex-1 overflow-y-auto pb-20">{children}</main>

        {/* 하단 고정 탭 바 */}
        <nav className="absolute bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-100 px-6 py-2.5 flex justify-around items-center z-30 shadow-lg">
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname === '/' ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-600'
            }`}
          >
            <Search className="w-5 h-5" />
            <span className="text-[11px]">혜택 검색</span>
          </Link>
          <Link
            href="/profile"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname === '/profile' ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-600'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[11px]">내 정보/필터</span>
          </Link>
          <Link
            href="/admin"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname.startsWith('/admin') ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-600'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
            <span className="text-[11px]">관리자</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}

