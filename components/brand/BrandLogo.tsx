'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface BrandLogoProps {
  className?: string;
}

const ADMIN_TAP_THRESHOLD = 5;
const ADMIN_TAP_RESET_MS = 1500;

export function BrandLogo({ className = '' }: BrandLogoProps) {
  const router = useRouter();
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleSubtitleTap = () => {
    tapCountRef.current += 1;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    if (tapCountRef.current >= ADMIN_TAP_THRESHOLD) {
      tapCountRef.current = 0;
      router.push('/admin');
      return;
    }

    resetTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, ADMIN_TAP_RESET_MS);
  };

  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#4F46E5] to-[#6366F1] shadow-sm shadow-indigo-500/25 flex items-center justify-center shrink-0">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* 나라사랑카드 심볼 + 혜택 별빛 */}
            <rect
              x="2.5"
              y="5.5"
              width="19"
              height="13"
              rx="3"
              stroke="white"
              strokeWidth="2"
            />
            <path d="M2.5 10H21.5" stroke="white" strokeWidth="1.8" />
            <rect x="6" y="13.2" width="4.5" height="2" rx="1" fill="white" />
            <path
              d="M17.2 12.2L17.8 13.7L19.3 14.3L17.8 14.9L17.2 16.4L16.6 14.9L15.1 14.3L16.6 13.7L17.2 12.2Z"
              fill="#FDE68A"
            />
          </svg>
        </div>
        <span className="text-[22px] font-black tracking-tight text-slate-900">
          나사<span className="text-[#4F46E5]">픽</span>
        </span>
      </div>
      <span
        onClick={handleSubtitleTap}
        className="text-[11px] font-semibold text-slate-400 tracking-tight mt-1"
      >
        나라사랑카드 혜택 한눈에 찾기
      </span>
    </div>
  );
}
