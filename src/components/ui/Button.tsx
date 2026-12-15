'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#09090B] text-white border border-[#09090B] [@media(hover:hover)]:hover:bg-[#27272A] [@media(hover:hover)]:hover:border-[#27272A]',
  secondary:
    'bg-white text-[#09090B] border border-[#E4E4E7] [@media(hover:hover)]:hover:bg-[#F4F4F5]',
  subtle:
    'bg-[#F4F4F5] text-[#09090B] border border-transparent [@media(hover:hover)]:hover:bg-[#E4E4E7]',
  ghost:
    'bg-transparent text-[#52525B] border border-transparent [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2 text-sm',
  md: 'min-h-[48px] px-5 py-2.5 text-sm',
  lg: 'min-h-[52px] px-6 py-3 text-base',
  icon: 'min-h-[44px] min-w-[44px] p-2.5',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      isLoading = false,
      disabled = false,
      type = 'button',
      className = '',
      children,
      ...props
    },
    ref
  ) {
    const isDisabled = disabled || isLoading;

    const classes = [
      'inline-flex items-center justify-center gap-2 rounded-lg font-medium select-none',
      'transition-[transform,background-color,border-color,color,opacity] duration-120 ease-out',
      'active:scale-[0.98] motion-reduce:active:scale-100 motion-reduce:transition-opacity',
      'disabled:opacity-45 disabled:pointer-events-none',
      VARIANT_CLASSES[variant],
      SIZE_CLASSES[size],
      fullWidth ? 'w-full' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={classes}
        {...props}
      >
        {isLoading ? (
          <Loader2
            className="h-4 w-4 animate-spin shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : null}
        {children}
      </button>
    );
  }
);

export default Button;
