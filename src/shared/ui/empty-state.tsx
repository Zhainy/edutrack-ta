import { type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 py-12 px-6 text-center',
        className
      )}
    >
      {icon && (
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-[hsl(192,22%,11%)] text-[hsl(190,12%,40%)]">
          {icon}
        </div>
      )}
      <div>
        <p className="text-sm font-medium text-[hsl(180,20%,80%)]">{title}</p>
        {description && <p className="mt-1 text-sm text-[hsl(190,12%,40%)]">{description}</p>}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
