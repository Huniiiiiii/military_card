'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, UserCircle2, Heart, MoreHorizontal } from 'lucide-react';

interface MobileLayoutProps {
  children: React.ReactNode;
}

export function MobileLayout({ children }: MobileLayoutProps) {
  const pathname = usePathname();

  // 어드민 페이지는 독립적인 넓은 대시보드 레이아웃을 사용
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  const navItems = [
    { href: '/', label: '혜택 검색', icon: Search, active: pathname === '/' },
    { href: '/profile', label: '내 프로필', icon: UserCircle2, active: pathname === '/profile' },
    { href: '/favorites', label: '찜한 혜택', icon: Heart, active: pathname === '/favorites' },
    { href: '/more', label: '더보기', icon: MoreHorizontal, active: pathname === '/more' },
  ];

  return (
    <div className="min-h-screen bg-[#EEF2F7] flex justify-center py-0 sm:py-6">
      <div className="w-full max-w-md bg-[#F9FAFC] min-h-screen sm:min-h-[844px] sm:max-h-[920px] sm:rounded-[32px] shadow-2xl shadow-slate-900/10 flex flex-col overflow-hidden border border-slate-200/80 relative">
        {/* 본문 콘텐츠 스크롤 영역 */}
        <main className="flex-1 overflow-y-auto pb-24 no-scrollbar">{children}</main>

        {/* 하단 고정 탭 바 (4탭) */}
        <nav className="absolute bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-100 px-4 pt-2.5 pb-3 flex justify-around items-center z-30">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 min-w-[56px] transition-colors ${
                  item.active
                    ? 'text-[#4F46E5] font-bold'
                    : 'text-slate-400 hover:text-slate-600 font-medium'
                }`}
              >
                <Icon
                  className={`w-6 h-6 ${item.active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`}
                  fill={item.href === '/favorites' && item.active ? 'currentColor' : 'none'}
                />
                <span className="text-[11px] tracking-tight">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
