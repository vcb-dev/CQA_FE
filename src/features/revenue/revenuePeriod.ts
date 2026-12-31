import { addDays, dayMonth, vnToday } from "@/features/dashboard/dashboardPeriod";

export type RevenuePeriodKey = "today" | "7d" | "month" | "lastMonth" | "custom";

export type RevenueRange = { from: string; to: string };

export const REVENUE_PERIODS: Array<{ key: RevenuePeriodKey; label: string }> = [
  { key: "today", label: "Hôm nay" },
  { key: "7d", label: "7 ngày" },
  { key: "month", label: "Tháng này" },
  { key: "lastMonth", label: "Tháng trước" },
  { key: "custom", label: "Tuỳ chọn" },
];

export function rangeFor(key: Exclude<RevenuePeriodKey, "custom">, today = vnToday()): RevenueRange {
  if (key === "today") return { from: today, to: today };
  if (key === "7d") return { from: addDays(today, -6), to: today };
  const monthStart = `${today.slice(0, 7)}-01`;
  if (key === "month") return { from: monthStart, to: today };
  const lastEnd = addDays(monthStart, -1);
  return { from: `${lastEnd.slice(0, 7)}-01`, to: lastEnd };
}

export function rangeLabel({ from, to }: RevenueRange): string {
  const year = to.slice(0, 4);
  if (from === to) return `${dayMonth(from)}/${year}`;
  if (from.slice(0, 4) !== year) return `${dayMonth(from)}/${from.slice(0, 4)}–${dayMonth(to)}/${year}`;
  return `${dayMonth(from)}–${dayMonth(to)}/${year}`;
}
