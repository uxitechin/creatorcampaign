import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'orange' | 'indigo';
}

export function BrandMark({ size = 'md', tone = 'orange' }: BrandMarkProps) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-xl text-xs'
      : size === 'lg'
      ? 'h-12 w-12 rounded-2xl text-base'
      : 'h-10 w-10 sm:h-11 sm:w-11 rounded-2xl text-sm';

  const surface =
    tone === 'indigo'
      ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-[4px_4px_12px_rgba(79,70,229,0.28),-3px_-3px_8px_#ffffff]'
      : 'bg-gradient-to-br from-[#FF7D45] via-[#FF6B4A] to-[#E84D2B] text-white shadow-[6px_6px_14px_rgba(232,77,43,0.28),-3px_-3px_8px_rgba(255,255,255,0.85),inset_2px_2px_4px_rgba(255,255,255,0.35)]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-black tracking-tighter select-none ${dims} ${surface}`}
    >
      CC
    </span>
  );
}
