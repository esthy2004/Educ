import type { ReactNode } from 'react';
import { cn } from '@/utils/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader2 } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render?: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'center' | 'right';
}

interface DataTableProps<T> {
  columns: Array<Column<T>>;
  data: T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  footer?: ReactNode;
  compact?: boolean;
}

function textHeader(header: ReactNode): string | null {
  return typeof header === 'string' || typeof header === 'number' ? String(header) : null;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  emptyTitle = 'Aucun résultat',
  emptyDescription = 'Aucune donnée ne correspond aux critères sélectionnés.',
  loading = false,
  onRowClick,
  footer,
  compact = false,
}: DataTableProps<T>) {
  return (
    <div className="relative">
      {loading ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
          <span className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-slate-500 shadow-card">
            <Loader2 className="animate-spin text-royal-600" size={15} />
            Chargement…
          </span>
        </div>
      ) : null}

      {data.length === 0 && !loading ? (
        <div className="px-4 py-8 sm:px-6">
          <EmptyState title={emptyTitle} description={emptyDescription} compact />
        </div>
      ) : (
        <>
          <div className="table-scroll hidden md:block">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-slate-50/90">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={cn(
                        'whitespace-nowrap px-3 py-3 text-2xs font-bold uppercase tracking-[0.08em] text-slate-500',
                        column.align === 'center' && 'text-center',
                        column.align === 'right' && 'text-right',
                        column.headerClassName,
                      )}
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'border-b border-line/60 last:border-0 transition-colors',
                      onRowClick && 'cursor-pointer hover:bg-royal-50/40',
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-3 text-[13px] text-slate-700',
                          compact ? 'py-2.5' : 'py-3',
                          column.align === 'center' && 'text-center',
                          column.align === 'right' && 'text-right tabular',
                          column.className,
                        )}
                      >
                        {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-line/70 md:hidden">
            {data.map((row) => {
              const first = columns[0];
              const rest = columns.slice(1);
              return (
                <article
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn('px-4 py-3.5', onRowClick && 'cursor-pointer active:bg-royal-50/50')}
                >
                  {first ? (
                    <div className="mb-3">
                      {first.render
                        ? first.render(row)
                        : String((row as Record<string, unknown>)[first.key] ?? '—')}
                    </div>
                  ) : null}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                    {rest.map((column) => {
                      const label = textHeader(column.header);
                      return (
                        <div key={column.key} className={cn(column.align === 'right' && 'text-right')}>
                          {label ? (
                            <dt className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                              {label}
                            </dt>
                          ) : null}
                          <dd className="text-xs text-slate-600">
                            {column.render
                              ? column.render(row)
                              : String((row as Record<string, unknown>)[column.key] ?? '—')}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </article>
              );
            })}
          </div>
        </>
      )}
      {footer ? <div className="border-t border-line/80 px-3 py-3 sm:px-4">{footer}</div> : null}
    </div>
  );
}
