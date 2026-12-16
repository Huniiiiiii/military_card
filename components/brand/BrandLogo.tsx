'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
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
      <Image
        src="/nasapick-logo.png"
        alt="나사픽 (NaSaPick)"
        width={659}
        height={189}
        priority
        className="h-10 w-auto object-contain"
      />
      <span
        onClick={handleSubtitleTap}
        className="text-[11px] font-semibold text-slate-400 tracking-tight mt-1"
      >
        나라사랑카드 혜택 한눈에 찾기
      </span>
    </div>
  );
}
