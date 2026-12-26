import { apiClient } from "@/lib/axios";
import type { TeamMember, TeamRef, TeamViewScope } from "@/features/teams/api";
import type { DashboardPlatform } from "@/features/dashboard/dashboardApi";

export type RevenueMetric = {
  orders: number;
  revenue: number;
  prevOrders: number;
  prevRevenue: number;
};

export type RevenueChannel = RevenueMetric & {
  pageId: string | null;
  pageName: string;
  platform: DashboardPlatform;
  pictureUrl: string | null;
  teams: string[];
};

export type RevenueContributor = {
  id: number;
  name: string;
  closed: RevenueMetric;
  edited: RevenueMetric;
};

export type RevenueTeam = RevenueMetric & {
  id: string | null;
  name: string;
  memberCount: number;
  channelCount: number;
  contributors: RevenueContributor[];
};

export type RevenueEmployee = TeamMember & {
  team: TeamRef | null;
  closed: RevenueMetric;
  edited: RevenueMetric;
};

export type RevenueReport = {
  period: { from: string; to: string };
  previous: { from: string; to: string };
  scope: TeamViewScope;
  teamOptions: TeamRef[];
  lastSyncedAt: string | null;
  totals: RevenueMetric & { cancelledOrders: number; pendingOrders: number };
  channels: RevenueChannel[];
  teams: RevenueTeam[];
  employees: RevenueEmployee[];
  otherClosed: RevenueMetric;
};

export async function fetchRevenueReport(
  params: { from: string; to: string; teamId?: string },
  signal?: AbortSignal,
): Promise<RevenueReport> {
  const { data } = await apiClient.get<RevenueReport>("/cskh/revenue", { params, signal });
  return data;
}
