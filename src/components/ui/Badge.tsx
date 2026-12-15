import * as React from 'react';
import type { TableStatus } from '@/types/domain';

export type BadgeVariant = TableStatus | 'neutral';

export const TABLE_STATUS_LABELS: Record<TableStatus, string> = {
  open: 'Abierta',
  partial: 'En proceso',
  paid: 'Pagada',
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  showDot?: boolean;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  open: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  partial: 'bg-[#FEFCE8] text-[#A16207] border-[#EAB308]',
  paid: 'bg-[#F0FDF4] text-[#15803D] border-[#16A34A]',
  neutral: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  open: 'bg-[#DC2626]',
  partial: 'bg-[#EAB308]',
  paid: 'bg-[#16A34A]',
  neutral: 'bg-[#71717A]',
};

export function Badge({
  variant = 'neutral',
  showDot = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const classes = [
    'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium leading-none',
    'transition-colors duration-180 ease-out',
    VARIANT_CLASSES[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} {...props}>
      {showDot ? (
        <span
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}

export default Badge;
