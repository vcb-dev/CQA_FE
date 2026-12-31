import { CaretDown, MagnifyingGlass, Minus, TrendDown, TrendUp, UsersThree } from "@phosphor-icons/react";
import { Fragment, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { CardHead, DashCard, EmptyBlock, PlatformIcon } from "@/features/dashboard/DashboardParts";
import { f1, fmt, money, moneyShort } from "@/features/dashboard/dashboardModel";
import { MemberAvatar } from "@/features/teams/MemberAvatar";
import { memberName } from "@/features/teams/api";
import { ROLE_LABELS } from "@/features/user-access/api";
import type { RevenueMetric, RevenueReport } from "./api";

const TH = "whitespace-nowrap border-b border-slate-200 px-2.5 py-2 text-right text-[12px] font-medium text-slate-500";
const TD = "whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums";
const ROW = "border-b border-slate-100 last:border-0 hover:bg-slate-50";

function Count({ value }: { value: number }) {
  return <span className={value ? "text-slate-700" : "text-slate-500"}>{fmt(value)}</span>;
}

function Money({ value }: { value: number }) {
  return (
    <span title={money(value)} className={value ? "font-semibold text-slate-900" : "text-slate-500"}>
      {moneyShort(value)}
    </span>
  );
}

function Share({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? (value / total) * 100 : 0;
  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
        <span className="block h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
      </span>
      <span className={cn("w-[52px]", pct ? "text-slate-700" : "text-slate-500")}>{f1(pct)}%</span>
    </span>
  );
}

function Change({ metric, partial }: { metric: RevenueMetric; partial: boolean }) {
  if (partial) {
    return <Money value={metric.prevRevenue} />;
  }
  if (!metric.prevRevenue) {
    return <span className="text-[12px] text-slate-500">{metric.revenue ? "Kỳ trước chưa có" : "—"}</span>;
  }
  const diff = ((metric.revenue - metric.prevRevenue) / metric.prevRevenue) * 100;
  const flat = Math.abs(diff) < 0.05;
  const Icon = flat ? Minus : diff > 0 ? TrendUp : TrendDown;
  return (
    <span
      title={`Kỳ trước ${money(metric.prevRevenue)}`}
      className={cn(
        "inline-flex items-center gap-1 font-medium",
        flat ? "text-slate-600" : diff > 0 ? "text-green-700" : "text-red-700",
      )}
    >
      <Icon size={13} weight="bold" />
      {flat ? "0" : `${diff > 0 ? "+" : "−"}${f1(Math.abs(diff))}`}%
    </span>
  );
}

function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="relative inline-flex items-center">
      <MagnifyingGlass size={15} className="pointer-events-none absolute left-2.5 text-slate-500" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-[34px] w-[210px] rounded-[9px] border border-slate-200 bg-white pl-8 pr-2.5 text-[12.5px] text-slate-700 outline-none placeholder:text-slate-500 hover:border-slate-300 focus:border-indigo-400"
      />
    </label>
  );
}

function TableCard({
  id,
  title,
  subtitle,
  right,
  dimmed,
  footer,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  right?: ReactNode;
  dimmed: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <DashCard labelledBy={id} className={cn(dimmed && "opacity-55 transition-opacity")}>
      <CardHead id={id} title={title} subtitle={subtitle} right={right} />
      <div className="overflow-x-auto px-2 pb-2 pt-2">{children}</div>
      {footer}
    </DashCard>
  );
}

function RevealIdle({ count, noun, open, onToggle }: { count: number; noun: string; open: boolean; onToggle: () => void }) {
  return (
    <div className="border-t border-slate-100 px-[18px] py-2.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="inline-flex items-center gap-1 rounded-md text-[12.5px] font-semibold text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
      >
        {open ? "Ẩn" : "Hiện"} {fmt(count)} {noun} chưa có đơn trong kỳ
        <CaretDown size={12} weight="bold" className={cn("transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}

function NoMatch({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-9 text-center text-[12.5px] text-slate-500">
        {children}
      </td>
    </tr>
  );
}

export function ChannelTable({ report, dimmed, partial }: { report: RevenueReport; dimmed: boolean; partial: boolean }) {
  const [search, setSearch] = useState("");
  const [showIdle, setShowIdle] = useState(false);
  const query = search.trim().toLowerCase();
  const matched = report.channels.filter((c) => !query || c.pageName.toLowerCase().includes(query));
  const active = matched.filter((c) => c.orders || c.prevOrders);
  const idle = matched.length - active.length;
  const rows = showIdle || query ? matched : active;

  return (
    <TableCard
      id="channelRevenue"
      title="Doanh thu theo kênh"
      subtitle={`${fmt(report.channels.filter((c) => c.orders).length)}/${fmt(report.channels.length)} kênh có đơn trong kỳ`}
      right={<SearchBox value={search} onChange={setSearch} label="Tìm kênh" />}
      dimmed={dimmed}
      footer={
        idle && !query ? (
          <RevealIdle count={idle} noun="kênh" open={showIdle} onToggle={() => setShowIdle((v) => !v)} />
        ) : null
      }
    >
      <table className="w-full min-w-[760px] border-collapse text-[13px]">
        <thead>
          <tr>
            <th className={cn(TH, "w-full text-left")}>Kênh</th>
            <th className={cn(TH, "text-left")}>Team bán</th>
            <th className={TH}>Đơn</th>
            <th className={TH}>Doanh thu</th>
            <th className={TH}>Tỷ trọng</th>
            <th className={TH}>{partial ? "Hôm qua cả ngày" : "So với kỳ trước"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.pageId ?? "unknown"} className={ROW}>
              <td className="max-w-0 px-2.5 py-2.5">
                <span className="flex min-w-0 items-center gap-2 font-medium text-slate-800" title={c.pageName}>
                  <PlatformIcon platform={c.pageId ? c.platform : "other"} />
                  <span className="truncate">{c.pageName}</span>
                </span>
              </td>
              <td className="max-w-[200px] truncate px-2.5 py-2.5 text-slate-600" title={c.teams.join(", ")}>
                {c.teams.join(", ") || "—"}
              </td>
              <td className={TD}><Count value={c.orders} /></td>
              <td className={TD}><Money value={c.revenue} /></td>
              <td className={TD}><Share value={c.revenue} total={report.totals.revenue} /></td>
              <td className={TD}><Change metric={c} partial={partial} /></td>
            </tr>
          ))}
          {!rows.length ? (
            <NoMatch colSpan={6}>{query ? "Không có kênh khớp từ khoá." : "Chưa có đơn nào trong kỳ này."}</NoMatch>
          ) : null}
        </tbody>
      </table>
    </TableCard>
  );
}

export function TeamTable({
  report,
  dimmed,
  partial,
  canManage,
}: {
  report: RevenueReport;
  dimmed: boolean;
  partial: boolean;
  canManage: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const typeById = new Map(report.employees.map((e) => [e.id, e.employeeTypeName]));
  const hasTeams = report.teamOptions.length > 0;
  const manageLink = canManage ? (
    <Link
      to="/employees?tab=teams"
      className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-slate-700 hover:border-slate-300 hover:text-slate-900"
    >
      <UsersThree size={15} />
      {hasTeams ? "Quản lý team" : "Tạo team"}
    </Link>
  ) : null;

  if (!hasTeams && !report.teams.length) {
    return (
      <DashCard>
        <EmptyBlock icon={<UsersThree weight="duotone" />} title="Chưa có team nào" actions={manageLink}>
          Xếp sale và editor vào team để xem doanh thu từng team.
        </EmptyBlock>
      </DashCard>
    );
  }

  return (
    <TableCard
      id="teamRevenue"
      title="Doanh thu theo team"
      subtitle="Mỗi đơn tính cho một team, theo người tạo đơn. Bấm vào team để xem từng người."
      right={manageLink}
      dimmed={dimmed}
    >
      <table className="w-full min-w-[760px] border-collapse text-[13px]">
        <thead>
          <tr>
            <th className={cn(TH, "w-full text-left")}>Team</th>
            <th className={TH}>Thành viên</th>
            <th className={TH}>Kênh có đơn</th>
            <th className={TH}>Đơn</th>
            <th className={TH}>Doanh thu</th>
            <th className={TH}>Tỷ trọng</th>
            <th className={TH}>{partial ? "Hôm qua cả ngày" : "So với kỳ trước"}</th>
          </tr>
        </thead>
        <tbody>
          {report.teams.map((t) => {
            const key = t.id ?? "none";
            const open = openId === key;
            return (
              <Fragment key={key}>
                <tr className={cn(ROW, open && "border-0 bg-slate-50")}>
                  <td className="max-w-0 px-2.5 py-1.5">
                    <button
                      type="button"
                      aria-expanded={open}
                      disabled={!t.contributors.length}
                      onClick={() => setOpenId(open ? null : key)}
                      className={cn(
                        "flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md text-left font-medium focus-visible:outline-2 focus-visible:outline-indigo-500",
                        t.id ? "text-slate-900" : "text-slate-600",
                      )}
                    >
                      <CaretDown
                        size={12}
                        weight="bold"
                        className={cn(
                          "shrink-0 text-slate-500 transition-transform",
                          !open && "-rotate-90",
                          !t.contributors.length && "invisible",
                        )}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  </td>
                  <td className={TD}>{t.id ? <Count value={t.memberCount} /> : "—"}</td>
                  <td className={TD}><Count value={t.channelCount} /></td>
                  <td className={TD}><Count value={t.orders} /></td>
                  <td className={TD}><Money value={t.revenue} /></td>
                  <td className={TD}><Share value={t.revenue} total={report.totals.revenue} /></td>
                  <td className={TD}><Change metric={t} partial={partial} /></td>
                </tr>
                {open ? (
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <td colSpan={7} className="px-2.5 pb-3 pl-8">
                      <table className="w-full max-w-[720px] text-[12.5px]">
                        <thead>
                          <tr>
                            <th className={cn(TH, "w-full text-left")}>Người đóng góp</th>
                            <th className={TH}>Đơn chốt</th>
                            <th className={TH}>Doanh thu chốt</th>
                            <th className={TH}>Đơn làm editor</th>
                            <th className={TH}>Doanh thu làm editor</th>
                          </tr>
                        </thead>
                        <tbody>
                          {t.contributors.map((person) => (
                            <tr key={person.id} className="border-b border-slate-200/70 last:border-0">
                              <td className="max-w-0 truncate px-2.5 py-2 font-medium text-slate-800">
                                {person.name}
                                {typeById.get(person.id) ? (
                                  <span className="font-normal text-slate-500"> · {typeById.get(person.id)}</span>
                                ) : null}
                              </td>
                              <td className={TD}><Count value={person.closed.orders} /></td>
                              <td className={TD}><Money value={person.closed.revenue} /></td>
                              <td className={TD}><Count value={person.edited.orders} /></td>
                              <td className={TD}><Money value={person.edited.revenue} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
          {!report.teams.length ? <NoMatch colSpan={7}>Không có đơn nào khớp bộ lọc.</NoMatch> : null}
        </tbody>
      </table>
    </TableCard>
  );
}

export function EmployeeTable({ report, dimmed }: { report: RevenueReport; dimmed: boolean }) {
  const [search, setSearch] = useState("");
  const [showIdle, setShowIdle] = useState(false);
  const query = search.trim().toLowerCase();
  const matched = report.employees.filter(
    (e) => !query || e.email.toLowerCase().includes(query) || e.fullName?.toLowerCase().includes(query),
  );
  const active = matched.filter((e) => e.closed.orders || e.edited.orders);
  const idle = matched.length - active.length;
  const rows = showIdle || query ? matched : active;
  const other = report.otherClosed;

  return (
    <TableCard
      id="employeeRevenue"
      title="Doanh thu theo nhân viên"
      subtitle="Một đơn được ghi cho cả người chốt và editor phụ trách, nên hai cột doanh thu không cộng lại với nhau."
      right={<SearchBox value={search} onChange={setSearch} label="Tìm nhân viên" />}
      dimmed={dimmed}
      footer={
        idle && !query ? (
          <RevealIdle count={idle} noun="nhân viên" open={showIdle} onToggle={() => setShowIdle((v) => !v)} />
        ) : null
      }
    >
      <table className="w-full min-w-[860px] border-collapse text-[13px]">
        <thead>
          <tr>
            <th className={cn(TH, "w-full text-left")}>Nhân viên</th>
            <th className={cn(TH, "text-left")}>Team</th>
            <th className={TH}>Đơn chốt</th>
            <th className={TH}>Doanh thu chốt</th>
            <th className={TH}>Trung bình/đơn</th>
            <th className={TH}>Đơn làm editor</th>
            <th className={TH}>Doanh thu làm editor</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id} className={ROW}>
              <td className="max-w-0 px-2.5 py-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <MemberAvatar member={e} />
                  <div className="min-w-0">
                    <div className="truncate font-medium leading-tight text-slate-900" title={e.email}>
                      {memberName(e)}
                    </div>
                    <div className="truncate text-[11.5px] text-slate-500">
                      {[ROLE_LABELS[e.role], e.employeeTypeName, e.isActive ? null : "Đã khoá"].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>
              </td>
              <td className="max-w-[180px] truncate px-2.5 py-2.5 text-slate-600">{e.team?.name ?? "Chưa có team"}</td>
              <td className={TD}><Count value={e.closed.orders} /></td>
              <td className={TD}><Money value={e.closed.revenue} /></td>
              <td className={cn(TD, "text-slate-600")}>
                {e.closed.orders ? moneyShort(e.closed.revenue / e.closed.orders) : "—"}
              </td>
              <td className={TD}><Count value={e.edited.orders} /></td>
              <td className={TD}><Money value={e.edited.revenue} /></td>
            </tr>
          ))}
          {other.orders && !query ? (
            <tr className={ROW}>
              <td className="px-2.5 py-2.5 text-slate-600" colSpan={2}>
                Đơn do quản trị viên hoặc tài khoản đã xoá tạo
              </td>
              <td className={TD}><Count value={other.orders} /></td>
              <td className={TD}><Money value={other.revenue} /></td>
              <td className={cn(TD, "text-slate-600")}>{moneyShort(other.revenue / other.orders)}</td>
              <td className={TD}>—</td>
              <td className={TD}>—</td>
            </tr>
          ) : null}
          {!rows.length && !(other.orders && !query) ? (
            <NoMatch colSpan={7}>{query ? "Không có nhân viên khớp từ khoá." : "Chưa có nhân viên nào có đơn trong kỳ này."}</NoMatch>
          ) : null}
        </tbody>
      </table>
    </TableCard>
  );
}
