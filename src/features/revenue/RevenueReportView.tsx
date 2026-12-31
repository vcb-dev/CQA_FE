import {
  ChartLineUp,
  CloudWarning,
  Coins,
  Info,
  Package,
  Storefront,
  UsersThree,
  Warning,
} from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { getApiErrorMessage } from "@/lib/axios";
import { DashCard, EmptyBlock, Skeleton } from "@/features/dashboard/DashboardParts";
import { Delta, FootRow, Tile, Value } from "@/features/dashboard/KpiRow";
import { fmt, money, moneyParts, moneyShort, vnDay, vnTime } from "@/features/dashboard/dashboardModel";
import { dayMonth, vnToday } from "@/features/dashboard/dashboardPeriod";
import { SECONDARY_BUTTON } from "@/features/user-access/ui";
import { usePermission } from "@/features/user-access/api";
import { fetchRevenueReport, type RevenueReport } from "./api";
import { rangeFor, rangeLabel, type RevenuePeriodKey, type RevenueRange } from "./revenuePeriod";
import { ChannelTable, EmployeeTable, TeamTable } from "./RevenueTables";
import { RevenueToolbar } from "./RevenueToolbar";

export type RevenueView = "channel" | "team" | "employee";

const KPI_GRID = "grid grid-cols-4 gap-4 max-[1180px]:grid-cols-2 max-[560px]:gap-2.5";

function syncLabel(iso: string | null): string | null {
  if (!iso) return null;
  const day = vnDay(iso);
  return `Đồng bộ đơn lúc ${vnTime(iso)}${day === vnToday() ? "" : ` ${dayMonth(day)}`}`;
}

function RevenueKpis({ report, partial }: { report: RevenueReport; partial: boolean }) {
  const { totals, channels } = report;
  const compareLabel = rangeLabel(report.previous);
  const prevLabel = partial ? "Hôm qua cả ngày" : "Kỳ trước";
  const revenue = moneyParts(totals.revenue);
  const avg = totals.orders ? totals.revenue / totals.orders : null;
  const prevAvg = totals.prevOrders ? totals.prevRevenue / totals.prevOrders : null;
  const avgParts = avg != null ? moneyParts(avg) : null;
  const selling = channels.filter((c) => c.revenue > 0);
  const top = selling.reduce<(typeof channels)[number] | null>(
    (best, c) => (!best || c.revenue > best.revenue ? c : best),
    null,
  );

  return (
    <section aria-label="Tổng quan doanh thu" className={KPI_GRID}>
      <Tile
        label="Doanh thu"
        icon={<Coins weight="duotone" />}
        footer={<FootRow label={prevLabel}>{money(totals.prevRevenue)}</FootRow>}
      >
        <Value unit={revenue.unit} title={money(totals.revenue)}>
          {revenue.value}
        </Value>
        {partial ? null : (
          <Delta cur={totals.revenue} prev={totals.prevRevenue} kind="pct" compareLabel={compareLabel} />
        )}
      </Tile>
      <Tile
        label="Đơn chốt"
        icon={<Package weight="duotone" />}
        footer={<FootRow label="Đơn huỷ, không tính">{fmt(totals.cancelledOrders)}</FootRow>}
      >
        <Value unit="đơn">{fmt(totals.orders)}</Value>
        <Delta
          cur={totals.orders}
          prev={totals.prevOrders}
          kind="pct"
          compareLabel={compareLabel}
          partial={partial}
          prevText={`${fmt(totals.prevOrders)} đơn`}
        />
      </Tile>
      <Tile
        label="Giá trị đơn trung bình"
        icon={<ChartLineUp weight="duotone" />}
        footer={<FootRow label={prevLabel}>{prevAvg != null ? money(prevAvg) : "—"}</FootRow>}
      >
        <Value unit={avgParts?.unit} title={avg != null ? money(avg) : undefined}>
          {avgParts?.value ?? "—"}
        </Value>
        <Delta cur={avg} prev={prevAvg} kind="pct" compareLabel={compareLabel} />
      </Tile>
      <Tile
        label="Kênh có doanh thu"
        icon={<Storefront weight="duotone" />}
        footer={
          top ? (
            <FootRow label={`Cao nhất: ${top.pageName}`}>{moneyShort(top.revenue)}</FootRow>
          ) : (
            <p className="text-[12px] text-slate-500">Chưa có kênh nào có đơn trong kỳ</p>
          )
        }
      >
        <Value unit={`/ ${fmt(channels.length)} kênh`}>{fmt(selling.length)}</Value>
      </Tile>
    </section>
  );
}

function LoadingBlocks() {
  return (
    <>
      <div className={KPI_GRID}>
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-[156px] rounded-[12px]" />
        ))}
      </div>
      <Skeleton className="h-[320px] rounded-[12px]" />
    </>
  );
}

export function RevenueReportView({ view }: { view: RevenueView }) {
  const canManageTeams = usePermission("team.manage");
  const [periodKey, setPeriodKey] = useState<RevenuePeriodKey>("month");
  const [customRange, setCustomRange] = useState<RevenueRange>(() => rangeFor("month"));
  const [teamId, setTeamId] = useState("");
  const today = vnToday();

  const range = useMemo(
    () => (periodKey === "custom" ? customRange : rangeFor(periodKey, today)),
    [periodKey, customRange, today],
  );

  const query = useQuery({
    queryKey: ["revenue", range.from, range.to, teamId],
    queryFn: ({ signal }) => fetchRevenueReport({ ...range, teamId: teamId || undefined }, signal),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const report = query.data;
  const dimmed = query.isPlaceholderData;
  const partial = !!report && report.period.from === today && report.period.to === today;
  const noTeam = !!report && !report.scope.all && !report.scope.team;

  const onPeriod = (key: RevenuePeriodKey) => {
    if (key === "custom") setCustomRange(range);
    setPeriodKey(key);
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <RevenueToolbar
        periodKey={periodKey}
        range={range}
        previous={report && !dimmed ? report.previous : null}
        onPeriod={onPeriod}
        onRange={setCustomRange}
        teams={report?.scope.all ? report.teamOptions : null}
        teamId={teamId}
        onTeam={setTeamId}
        syncedLabel={syncLabel(report?.lastSyncedAt ?? null)}
        fetching={query.isFetching}
        onRefresh={() => void query.refetch()}
      />

      {query.isError ? (
        <DashCard>
          <EmptyBlock
            tone="bad"
            icon={<CloudWarning weight="duotone" />}
            title={report ? "Không cập nhật được số liệu" : "Không tải được doanh thu"}
            actions={
              <button type="button" className={SECONDARY_BUTTON} onClick={() => void query.refetch()}>
                Thử lại
              </button>
            }
          >
            {getApiErrorMessage(query.error)}
          </EmptyBlock>
        </DashCard>
      ) : !report ? (
        <LoadingBlocks />
      ) : noTeam ? (
        <DashCard>
          <EmptyBlock icon={<UsersThree weight="duotone" />} title="Bạn chưa thuộc team nào">
            Bạn được xem doanh thu của team mình. Nhờ quản lý xếp bạn vào team để bắt đầu xem số liệu.
          </EmptyBlock>
        </DashCard>
      ) : (
        <>
          {report.scope.team ? (
            <p className="text-[12.5px] text-slate-600">
              Đang xem doanh thu của team <b className="font-semibold text-slate-900">{report.scope.team.name}</b>.
            </p>
          ) : null}

          <RevenueKpis report={report} partial={partial} />

          {report.totals.pendingOrders > 0 ? (
            <p
              role="status"
              className="flex items-start gap-2 rounded-[10px] bg-amber-50 px-3 py-2.5 text-[12.5px] text-amber-800"
            >
              <Warning size={15} weight="bold" className="mt-0.5 shrink-0" />
              {fmt(report.totals.pendingOrders)} đơn chưa đồng bộ giá trị từ OMS, doanh thu có thể còn tăng.
            </p>
          ) : null}

          {view === "channel" ? (
            <ChannelTable report={report} dimmed={dimmed} partial={partial} />
          ) : view === "team" ? (
            <TeamTable report={report} dimmed={dimmed} partial={partial} canManage={canManageTeams} />
          ) : (
            <EmployeeTable report={report} dimmed={dimmed} />
          )}

          <p className="flex items-start gap-2 px-1 text-[12px] leading-relaxed text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0" />
            Doanh thu là giá trị đơn tạo từ hội thoại trong CRM, không gồm đơn huỷ. Số liệu ghi nhận từ 22/10/2026.
          </p>
        </>
      )}
    </div>
  );
}
