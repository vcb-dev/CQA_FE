import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PageTab<K extends string> = { key: K; label: string; icon?: ReactNode; count?: number };

export function PageTabs<K extends string>({
  label,
  tabs,
  active,
  onChange,
}: {
  label: string;
  tabs: PageTab<K>[];
  active: K;
  onChange: (key: K) => void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const index = tabs.findIndex((tab) => tab.key === active);
    const step = event.key === "ArrowRight" ? 1 : tabs.length - 1;
    const next = tabs[(index + step) % tabs.length];
    onChange(next.key);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-tab="${next.key}"]`)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex shrink-0 gap-5 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-slate-200)]"
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            data-tab={tab.key}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.key)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 text-[13.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500",
              selected
                ? "border-indigo-600 text-slate-900"
                : "border-transparent text-slate-600 hover:text-slate-900",
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.count != null ? (
              <span className="rounded-full bg-slate-200/70 px-1.5 text-[11px] font-semibold tabular-nums text-slate-600">
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
