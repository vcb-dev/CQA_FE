import { ArrowsClockwise, CaretDown, CircleNotch, Clock, UsersThree } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { vnToday } from "@/features/dashboard/dashboardPeriod";
import type { TeamRef } from "@/features/teams/api";
import {
  REVENUE_PERIODS,
  rangeLabel,
  type RevenuePeriodKey,
  type RevenueRange,
} from "./revenuePeriod";

const DATE_INPUT =
  "h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-[13px] font-medium text-slate-700 hover:border-slate-300";

export function RevenueToolbar({
  periodKey,
  range,
  previous,
  onPeriod,
  onRange,
  teams,
  teamId,
  onTeam,
  syncedLabel,
  fetching,
  onRefresh,
}: {
  periodKey: RevenuePeriodKey;
  range: RevenueRange;
  previous: RevenueRange | null;
  onPeriod: (key: RevenuePeriodKey) => void;
  onRange: (range: RevenueRange) => void;
  teams: TeamRef[] | null;
  teamId: string;
  onTeam: (id: string) => void;
  syncedLabel: string | null;
  fetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        role="group"
        aria-label="Khoảng thời gian"
        className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-slate-200/70 p-[3px]"
      >
        {REVENUE_PERIODS.map((period) => (
          <button
            key={period.key}
            type="button"
            aria-pressed={periodKey === period.key}
            onClick={() => onPeriod(period.key)}
            className={cn(
              "h-[30px] whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-[background-color,color,box-shadow]",
              periodKey === period.key
                ? "bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08),0_1px_3px_rgba(15,23,42,0.06)]"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {period.label}
          </button>
        ))}
      </div>

      {periodKey === "custom" ? (
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            aria-label="Từ ngày"
            className={DATE_INPUT}
            value={range.from}
            max={range.to}
            onChange={(event) => event.target.value && onRange({ ...range, from: event.target.value })}
          />
          <span className="text-[12.5px] text-slate-500">đến</span>
          <input
            type="date"
            aria-label="Đến ngày"
            className={DATE_INPUT}
            value={range.to}
            min={range.from}
            max={vnToday()}
            onChange={(event) => event.target.value && onRange({ ...range, to: event.target.value })}
          />
        </div>
      ) : null}

      {teams?.length ? (
        <label className="relative inline-flex items-center">
          <UsersThree size={16} className="pointer-events-none absolute left-[11px] text-slate-500" />
          <select
            aria-label="Team"
            value={teamId}
            onChange={(event) => onTeam(event.target.value)}
            className="h-9 max-w-[220px] cursor-pointer appearance-none truncate rounded-[10px] border border-slate-200 bg-white pl-[34px] pr-[34px] text-[13px] font-medium text-slate-700 hover:border-slate-300"
          >
            <option value="">Tất cả team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
            <option value="none">Chưa có team</option>
          </select>
          <CaretDown
            size={12}
            weight="bold"
            className="pointer-events-none absolute right-[11px] text-slate-500"
          />
        </label>
      ) : null}

      <span className="text-[12.5px] text-slate-600">
        <b className="font-medium text-slate-700">{rangeLabel(range)}</b>
        {previous ? ` · so với ${rangeLabel(previous)}` : null}
      </span>

      <div className="ml-auto flex items-center gap-2">
        {fetching || syncedLabel ? (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600">
            {fetching ? (
              <CircleNotch size={14} weight="bold" className="animate-spin motion-reduce:animate-none" />
            ) : (
              <Clock size={14} />
            )}
            {fetching ? "Đang cập nhật…" : syncedLabel}
          </span>
        ) : null}
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Làm mới số liệu"
          className="grid h-9 w-9 place-items-center rounded-[10px] border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
        >
          <ArrowsClockwise size={16} weight="bold" />
        </button>
      </div>
    </div>
  );
}
