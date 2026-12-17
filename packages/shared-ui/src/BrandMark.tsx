import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'auto' | 'full' | 'compact';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11 sm:h-12 sm:w-12',
  lg: 'h-20 w-20 sm:h-24 sm:w-24',
  xl: 'h-28 w-28',
};

export function BrandMark({
  size = 'md',
  variant = 'auto',
  className = '',
}: BrandMarkProps) {
  const useFullLogo =
    variant === 'full' || (variant === 'auto' && (size === 'lg' || size === 'xl'));
  const src = useFullLogo ? '/logo.png' : '/logo-compact.png';

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="CREATORS CAMPAIGN logo"
      className={`shrink-0 aspect-square object-contain select-none ${SIZE_CLASSES[size]} ${className}`.trim()}
    />
  );
}
