import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/utils/format';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({ title, description, icon, action, compact }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-2 text-center', compact ? 'py-5' : 'py-12')}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-slate-50 text-slate-400">
        {icon ?? <Inbox size={21} />}
      </span>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description ? <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-slate-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
