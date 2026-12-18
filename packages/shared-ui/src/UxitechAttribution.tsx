import React from 'react';
import { cn } from './formatters';

export interface UxitechAttributionProps {
  tone?: 'cream' | 'slate';
  align?: 'center' | 'between' | 'left';
  className?: string;
}

/**
 * Minimal developer attribution linking to https://www.uxitech.in/
 * across all CREATORS CAMPAIGN portals without visual clutter.
 */
export function UxitechAttribution({
  tone = 'cream',
  align = 'center',
  className,
}: UxitechAttributionProps) {
  const alignClass =
    align === 'between'
      ? 'justify-between'
      : align === 'left'
      ? 'justify-start'
      : 'justify-center';

  const baseTextClass = tone === 'slate' ? 'text-slate-600' : 'text-[#665951]';
  const linkClass =
    tone === 'slate'
      ? 'text-slate-800 hover:text-[#F15A24] focus-visible:outline-[#F15A24]'
      : 'text-[#25211E] hover:text-[#F15A24] focus-visible:outline-[#F15A24]';
  const ringClass = tone === 'slate' ? 'ring-slate-300/80' : 'ring-[#E1D2C5]';

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1.5 text-xs font-medium',
        alignClass,
        baseTextClass,
        className
      )}
    >
      <span>Developed By</span>
      <a
        href="https://www.uxitech.in/"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-bold transition-colors duration-200 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2',
          linkClass
        )}
      >
        <img
          src="/uxitech-logo.jpeg"
          alt="UXITECH"
          width={18}
          height={18}
          className={cn('h-[18px] w-[18px] shrink-0 rounded-full object-cover ring-1', ringClass)}
        />
        <span>UXITECH ↗</span>
      </a>
    </div>
  );
}
