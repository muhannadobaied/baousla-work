'use client';

import React from 'react';
import Link from 'next/link';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'small' | 'medium' | 'large';
  href?: string;
}

export default function Logo({ variant = 'light', size = 'medium', href = '/' }: LogoProps) {
  const iconSize = size === 'small' ? 28 : size === 'large' ? 40 : 34;
  const wordClass =
    size === 'small'
      ? 'text-lg font-extrabold'
      : size === 'large'
      ? 'text-2xl font-extrabold'
      : 'text-xl font-extrabold';
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#0B254E]';

  const inner = (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 font-cairo ${textColor}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="bouslaStarLight" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#33B5F2" />
            <stop offset="100%" stopColor="#0066B3" />
          </linearGradient>
          <linearGradient id="bouslaStarSide" x1="28" y1="12" x2="52" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5CD1FF" />
            <stop offset="100%" stopColor="#0A7BD1" />
          </linearGradient>
        </defs>
        {/* Four-pointed compass star modeled after the BOUSLA identity mark */}
        <path
          d="M27 8L32.8 26.2L51 32L32.8 37.8L27 56L21.2 37.8L3 32L21.2 26.2L27 8Z"
          fill="url(#bouslaStarLight)"
        />
        <path
          d="M27 8L32.8 26.2L51 32L27 32V8Z"
          fill="url(#bouslaStarSide)"
          opacity="0.78"
        />
        <path
          d="M27 25L33 32L27 39L21 32L27 25Z"
          fill={variant === 'dark' ? '#081C3B' : '#F5F8FC'}
        />
        {/* Golden amber directional dot */}
        <circle cx="46" cy="14" r="6.2" fill="#FFB82B" />
      </svg>
      <span className={`${wordClass} tracking-tight leading-none`}>بوصلة</span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#33B5F2] rounded-md">
        {inner}
      </Link>
    );
  }
  return inner;
}
