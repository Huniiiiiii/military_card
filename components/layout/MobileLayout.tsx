'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, UserCircle2, Heart } from 'lucide-react';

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
    { href: '/', label: '혜택 찾기', icon: Search, active: pathname === '/' },
    { href: '/profile', label: '내 카드', icon: UserCircle2, active: pathname === '/profile' },
    { href: '/favorites', label: '찜한 혜택', icon: Heart, active: pathname === '/favorites' },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFC] flex justify-center">
      <div className="w-full max-w-md bg-[#F9FAFC] min-h-screen flex flex-col relative">
        {/* 본문 콘텐츠 영역 */}
        <main className="flex-1 pb-24">{children}</main>

        {/* 하단 고정 탭 바 (3탭) */}
        <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-100 z-30">
          <div className="w-full max-w-md mx-auto px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex justify-around items-center">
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
          </div>
        </nav>
      </div>
    </div>
  );
}
