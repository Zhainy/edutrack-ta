import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

type CardVariant = 'default' | 'elevated' | 'bordered';
type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  hoverable?: boolean;
}

const variantStyles: Record<CardVariant, string> = {
  default: 'bg-[hsl(192,25%,7%)] border border-[hsl(190,20%,13%)]',
  elevated: 'bg-[hsl(192,22%,11%)] border border-[hsl(190,20%,16%)] shadow-lg shadow-[hsl(192,30%,2%)]/30',
  bordered: 'bg-transparent border border-[hsl(190,20%,16%)]',
};

const paddingStyles: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({
  variant = 'default',
  padding = 'md',
  hoverable = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl',
        variantStyles[variant],
        paddingStyles[padding],
        hoverable && 'hover:border-[hsl(190,20%,20%)] hover:bg-[hsl(192,22%,10%)] transition-colors cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

function CardHeader({ className, children, ...props }: CardSectionProps) {
  return (
    <div className={cn('pb-3 border-b border-[hsl(190,20%,13%)]', className)} {...props}>
      {children}
    </div>
  );
}

function CardContent({ className, children, ...props }: CardSectionProps) {
  return (
    <div className={cn('py-3', className)} {...props}>
      {children}
    </div>
  );
}

function CardFooter({ className, children, ...props }: CardSectionProps) {
  return (
    <div className={cn('pt-3 border-t border-[hsl(190,20%,13%)]', className)} {...props}>
      {children}
    </div>
  );
}

Card.Header = CardHeader;
Card.Content = CardContent;
Card.Footer = CardFooter;
