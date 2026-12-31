import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const BUTTON =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500'

function pageItems(page: number, totalPages: number): (number | 'before' | 'after')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const start = Math.max(2, Math.min(page - 1, totalPages - 4))
  const end = Math.min(totalPages - 1, Math.max(page + 1, 5))
  const middle = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  return [
    1,
    ...(start > 2 ? (['before'] as const) : []),
    ...middle,
    ...(end < totalPages - 1 ? (['after'] as const) : []),
    totalPages,
  ]
}

export function Pagination({
  page,
  pageSize,
  total,
  totalPages,
  unit,
  onChange,
}: {
  page: number
  pageSize: number
  total: number
  totalPages: number
  unit: string
  onChange: (page: number) => void
}) {
  const from = total ? (page - 1) * pageSize + 1 : 0
  const to = Math.min(page * pageSize, total)
  const step = (label: string, target: number, disabled: boolean, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(target)}
      className={cn(
        BUTTON,
        'text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent',
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  )

  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="text-[12.5px] tabular-nums text-slate-600" aria-live="polite">
        {total ? (
          <>
            <span className="font-semibold text-slate-800">
              {from}–{to}
            </span>{' '}
            trong {total} {unit}
          </>
        ) : (
          `0 ${unit}`
        )}
      </p>
      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="flex items-center gap-0.5">
          {step('Trang trước', page - 1, page <= 1, ChevronLeft)}
          {pageItems(page, totalPages).map((item) =>
            typeof item === 'number' ? (
              <button
                key={item}
                type="button"
                aria-label={`Trang ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onChange(item)}
                className={cn(
                  BUTTON,
                  item === page
                    ? 'bg-indigo-50 font-semibold text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {item}
              </button>
            ) : (
              <span key={item} aria-hidden="true" className="w-6 text-center text-[13px] text-slate-500">
                …
              </span>
            ),
          )}
          {step('Trang sau', page + 1, page >= totalPages, ChevronRight)}
        </nav>
      )}
    </div>
  )
}
