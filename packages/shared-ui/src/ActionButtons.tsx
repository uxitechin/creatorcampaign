'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Compass, Loader2 } from 'lucide-react';
import { cn } from './formatters';

export type ActionButtonVariant = 'interested' | 'ownerAction' | 'gradientExplore';
export type ActionButtonSize = 'sm' | 'md' | 'lg';

export interface ActionButtonProps {
  variant: ActionButtonVariant;
  text?: string;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  size?: ActionButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  completed?: boolean;
  completedText?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<ActionButtonVariant, Record<ActionButtonSize, string>> = {
  interested: {
    sm: 'px-5 py-2.5 text-sm',
    md: 'px-7 py-3 text-sm sm:text-base',
    lg: 'px-8 py-3.5 text-base',
  },
  ownerAction: {
    sm: 'pl-2.5 pr-4 py-2 text-xs',
    md: 'pl-2.5 pr-5 py-2.5 text-xs sm:text-sm',
    lg: 'pl-3 pr-6 py-3 text-sm',
  },
  gradientExplore: {
    sm: 'px-5 py-2.5 text-xs',
    md: 'px-6 py-3 text-xs sm:text-sm',
    lg: 'px-7 py-3.5 text-sm',
  },
};

/**
 * Unified button architecture supporting Interested, OwnerAction, and GradientExplore variants.
 */
export function ActionButton({
  variant,
  text,
  children,
  icon,
  trailingIcon,
  size = 'md',
  fullWidth = false,
  disabled = false,
  loading = false,
  loadingText,
  completed = false,
  completedText,
  onClick,
  href,
  type = 'button',
  className,
  ariaLabel,
}: ActionButtonProps) {
  const isDisabled = disabled || loading;
  const label = loading
    ? loadingText ?? children ?? text
    : completed
    ? completedText ?? children ?? text
    : children ?? text;

  const baseClass = cn(
    'cs-action-btn',
    fullWidth ? 'w-full' : '',
    variant === 'interested' && cn('cs-btn-interested', SIZE_CLASSES.interested[size]),
    variant === 'ownerAction' && cn('cs-btn-owner-action', SIZE_CLASSES.ownerAction[size]),
    variant === 'gradientExplore' && 'cs-btn-gradient-explore',
    className
  );

  const innerContent =
    variant === 'gradientExplore' ? (
      <span className={cn('cs-btn-gradient-explore-inner', SIZE_CLASSES.gradientExplore[size])}>
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : icon ? (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span>{label}</span>
        {!loading && trailingIcon ? (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {trailingIcon}
          </span>
        ) : null}
      </span>
    ) : variant === 'ownerAction' ? (
      <>
        <span className="cs-owner-orb" aria-hidden="true">
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
          ) : icon ? (
            icon
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5 text-white" />
          )}
        </span>
        <span className="relative z-[1]">{label}</span>
        {!loading && trailingIcon ? (
          <span className="relative z-[1] inline-flex shrink-0 items-center" aria-hidden="true">
            {trailingIcon}
          </span>
        ) : null}
      </>
    ) : (
      <>
        <span className="cs-lego-studs" aria-hidden="true">
          <span className="cs-lego-stud" />
          <span className="cs-lego-stud" />
          <span className="cs-lego-stud" />
          <span className="cs-lego-stud" />
        </span>
        <span className="cs-lego-ice-cap" aria-hidden="true">
          <svg
            viewBox="0 0 240 22"
            preserveAspectRatio="none"
            className="cs-lego-ice-svg"
          >
            <defs>
              <linearGradient id="cs-melty-ice-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#E4F5FF" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#BFE8FF" stopOpacity="0.88" />
              </linearGradient>
            </defs>
            <path
              d="M0 0 H240 V6.5 C228 6.5, 224 15.5, 214 15.5 C204 15.5, 200 7.5, 188 7.5 C174 7.5, 170 19.5, 158 19.5 C146 19.5, 142 8.5, 128 8.5 C114 8.5, 110 17, 98 17 C86 17, 82 7.5, 68 7.5 C54 7.5, 50 18.5, 38 18.5 C26 18.5, 20 8, 8 8 L0 6.5 Z"
              fill="url(#cs-melty-ice-fill)"
            />
            <path
              d="M12 6 C22 6, 28 15.5, 38 15.5 M146 8 C151 16, 154 17, 158 17 M204 7.5 C209 13, 211 13.5, 214 13.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.85"
            />
          </svg>
        </span>
        <span className="relative z-[2] pt-1 text-center">{label}</span>
      </>
    );

  if (href && !isDisabled) {
    return (
      <Link
        href={href}
        onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
        aria-label={ariaLabel}
        data-variant={variant}
        data-completed={completed ? 'true' : undefined}
        className={baseClass}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      data-variant={variant}
      data-completed={completed ? 'true' : undefined}
      onClick={onClick as React.MouseEventHandler<HTMLButtonElement> | undefined}
      className={baseClass}
    >
      {innerContent}
    </button>
  );
}

export type SpecificActionButtonProps = Omit<ActionButtonProps, 'variant'>;

/**
 * LEGO-inspired physical 3D red press button with four top studs and dark red extrusion.
 */
export function LegoPressButton({
  icon: _icon,
  trailingIcon: _trailingIcon,
  ...props
}: SpecificActionButtonProps) {
  void _icon;
  void _trailingIcon;
  return <ActionButton variant="interested" {...props} />;
}

/**
 * Alias preserving InterestedButton naming backed by LegoPressButton.
 */
export function InterestedButton(props: SpecificActionButtonProps) {
  return <LegoPressButton {...props} />;
}

/**
 * Black glossy animated capsule CTA for high-priority Business Owner actions.
 */
export function OwnerActionButton(props: SpecificActionButtonProps) {
  return <ActionButton variant="ownerAction" {...props} />;
}

/**
 * Animated Coral/Amber gradient border capsule CTA for Public discovery & exploration flows.
 */
export function GradientExploreButton({
  icon = <Compass className="h-4 w-4 text-[#FFB045]" />,
  trailingIcon = <ArrowRight className="h-4 w-4 text-[#FFB045]" />,
  ...props
}: SpecificActionButtonProps) {
  return (
    <ActionButton
      variant="gradientExplore"
      icon={icon}
      trailingIcon={trailingIcon}
      {...props}
    />
  );
}
