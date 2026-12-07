import type { ReactNode } from 'react';
import { cn } from '@/utils/format';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div className={cn('flex gap-1.5 overflow-x-auto rounded-xl bg-slate-100/70 p-1.5', className)}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition-all',
              active ? 'bg-white text-royal-700 shadow-sm' : 'text-slate-500 hover:bg-white/60 hover:text-slate-700',
            )}
          >
            {item.icon}
            {item.label}
            {typeof item.count === 'number' ? (
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-2xs font-semibold tabular',
                  active ? 'bg-royal-100 text-royal-700' : 'bg-slate-100 text-slate-500',
                )}
              >
                {item.count}
              </span>
            ) : null}

          </button>
        );
      })}
    </div>
  );
}
