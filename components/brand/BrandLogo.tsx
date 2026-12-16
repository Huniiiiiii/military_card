import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = '' }: BrandLogoProps) {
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
      <span className="text-[11px] font-semibold text-slate-400 tracking-tight mt-1">
        나라사랑카드 혜택 한눈에 찾기
      </span>
    </div>
  );
}
