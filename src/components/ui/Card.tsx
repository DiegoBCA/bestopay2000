import * as React from 'react';
import type { TableStatus } from '@/types/domain';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  statusAccent?: TableStatus;
  padding?: CardPadding;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

const STATUS_ACCENT_CLASSES: Record<TableStatus, string> = {
  open: 'border-l-4 border-l-[#DC2626]',
  partial: 'border-l-4 border-l-[#EAB308]',
  paid: 'border-l-4 border-l-[#16A34A]',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { statusAccent, padding = 'md', className = '', children, ...props },
  ref
) {
  const classes = [
    'bg-white border border-[#E4E4E7] rounded-xl',
    'transition-colors duration-180 ease-out',
    statusAccent ? STATUS_ACCENT_CLASSES[statusAccent] : '',
    PADDING_CLASSES[padding],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={ref} className={classes} {...props}>
      {children}
    </div>
  );
});

export function CardHeader({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`flex flex-col gap-1 ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={`font-heading text-lg font-semibold text-[#09090B] tracking-tight ${className}`.trim()}
      {...props}
    >
      {children}
    </h2>
  );
}

export function CardDescription({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`text-sm text-[#52525B] ${className}`.trim()}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`flex items-center justify-between gap-3 pt-4 ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
