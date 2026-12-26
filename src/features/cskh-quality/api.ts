import { getApiBaseUrl } from "@/lib/apiBase";
import { backupAuthForOAuth } from "@/lib/authSession";
import { apiClient } from "@/lib/axios";

export interface CskhPage {
  pageId: string;
  pageName: string | null;
  pagePictureUrl?: string | null;
  handle?: string | null;
  platform?: "messenger" | "instagram" | "tiktok" | string;
  enabled: boolean;
  updatedAt: string;
  conversationCount?: number;
  /** Tổng số tin nhắn (mọi chiều, mọi thời điểm) trong kênh. */
  messageCount?: number;
  unreadConversationCount?: number;
  /** Tin nhắn khách gửi đến trong tháng đã chọn (inbound). */
  inboundMessageCount?: number;
  /** Chi tiêu QC trong ngày (cache cron Marketing API). */
  adSpend?: number | null;
  adSpendCurrency?: string | null;
  adMessagingConversations?: number | null;
  adCostPerConversation?: number | null;
  adAccountName?: string | null;
  adSpendUnavailableReason?: string | null;
  adSpendSyncedAt?: string | null;
}

export interface CskhPagesInboundSummary {
  month: string;
  totalInbound: number;
}

export interface CskhPagesInboundDaySummary {
  date: string;
  totalInbound: number;
  totalAdSpend?: number | null;
  adSpendCurrency?: string | null;
  /** BE đang đồng bộ chi tiêu QC nền — FE có thể poll lại. */
  adSpendSyncPending?: boolean;
}

export interface CskhPagesStatsMeta {
  inboundMonthStats?: true;
  requestedMonth?: string;
  inboundDayStats?: true;
  requestedDate?: string;
  buildTag: string;
}

export interface CskhPagesResponse {
  pages: CskhPage[];
  inboundMonth?: CskhPagesInboundSummary;
  inboundDay?: CskhPagesInboundDaySummary;
  statsMeta?: CskhPagesStatsMeta;
  oauthConnected: boolean;
  oauthUser: string | null;
  oauthUpdatedAt: string | null;
  oauthExpiresAt: string | null;
  oauthSyncStatus?: "running" | "done" | "failed" | null;
  oauthSyncError?: string | null;
  adsReadConnected?: boolean;
  adAccountCount?: number;
}

export interface CskhMonitorItem {
  id: string;
  pageId: string;
  pageName: string | null;
  conversationId: string;
  customerName: string | null;
  lastMessage: string | null;
  needsReply: boolean;
  updatedAt: string | null;
}

export interface CskhJobRun {
  id: string;
  type: string;
  status: string;
  summary?: {
    totalConversations?: number;
    totalNoReply?: number;
    pageCount?: number;
    pageErrors?: number;
    pagesTotal?: number;
    pagesProcessed?: number;
    currentPage?: string;
    maxConversationsPerPage?: number;
    total?: number;
    processed?: number;
    phase?: string;
    fetched?: number;
    currentCustomer?: string;
    audited?: number;
    errors?: number;
    avgScore?: number;
    auditCount?: number;
    auditDate?: string;
    auditDateFrom?: string;
    auditDateTo?: string;
    pageId?: string | null;
    scanAllPages?: boolean;
    scanned?: number;
    maxConversations?: number | null;
    paused?: boolean;
    partial?: boolean;
    pauseRequested?: boolean;
    skippedAlready?: number;
    remaining?: number;
    allAlreadyAudited?: boolean;
    tokenUsage?: {
      model?: string;
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
      perAuditAvg?: number;
    };
  } | null;
  error?: string | null;
  startedAt: string;
  finishedAt?: string | null;
  monitorItems?: CskhMonitorItem[];
}

export interface CskhAuditRow {
  id: string;
  agentName: string | null;
  customerName: string | null;
  customerPictureUrl?: string | null;
  fromAd?: boolean;
  adId?: string | null;
  adTitle?: string | null;
  referralSource?: string | null;
  channel: string | null;
  score: number;
  feedback: string | null;
  transcript?: Array<{
    sender?: string;
    text?: string;
    timestamp?: string;
  }> | null;
  metadata?: {
    pageName?: string;
    pageId?: string;
    conversationId?: string;
    participantPsid?: string;
    customerPictureUrl?: string | null;
    noReply?: boolean;
    staffAbsent?: boolean;
    needsFollowUp?: boolean;
    auditDate?: string;
    auditDateFrom?: string;
    auditDateTo?: string;
    jobRunId?: string;
    fromAd?: boolean;
    adId?: string | null;
    adTitle?: string | null;
    referralSource?: string | null;
    suggestedReplies?: string | string[] | null;
    actionItems?:
      | Array<{ issue: string; suggestedReply: string }>
      | string
      | null;
    violations?: string | null;
    tokenUsage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
      model?: string;
    } | null;
    criteriaScores?: {
      greeting?: number;
      needs?: number;
      consult?: number;
      objection?: number;
      closing?: number;
    } | null;
    strengths?: string[] | null;
    weaknesses?: string[] | null;
    keywords?: string[] | null;
    sentiment?: {
      label?: string;
      customer?: string;
      staff?: string;
      tone?: "positive" | "neutral" | "negative";
    } | null;
    tags?: string[] | null;
    transcriptMetrics?: {
      firstResponseSec?: number | null;
      staffReplies?: number;
      customerMessages?: number;
      proactivePct?: number;
    } | null;
  } | null;
  createdAt: string;
}

export interface AuditComparisonStats {
  auditDate: string;
  auditId: string;
  staff: number;
  team: number;
  overall: number;
  staffSampleSize: number;
  teamSampleSize: number;
  daySampleSize: number;
}

export interface AuditScoreHistoryPoint {
  auditId: string;
  auditDate: string;
  score: number;
  label: string;
}

export interface AuditScoreHistory {
  auditId: string;
  points: AuditScoreHistoryPoint[];
}

export interface CskhCustomerInterestedProduct {
  productId: number;
  variantId: number;
  name: string;
  variantTitle: string;
  price: number;
  priceLabel: string;
  compareAtPrice: number | null;
  sku: string | null;
  imageUrl: string | null;
  inStock: boolean;
  matchReason: string;
}

export interface CskhCustomerIntent {
  summary: string;
  intentLabel: string;
  topics: string[];
  productMentions?: string[];
  products?: CskhCustomerInterestedProduct[];
  sapoConfigured?: boolean;
  urgency: "low" | "normal" | "high";
  suggestedFocus: string;
  suggestedReply?: string;
  analyzedAt: string;
  isStale?: boolean;
}

export type CskhIgMedia = {
  id: string;
  pageId: string;
  igMediaId: string;
  mediaType: string | null;
  caption: string | null;
  permalink: string | null;
  thumbnailUrl: string | null;
  lastCommentAt: string | null;
};
export type CskhIgComment = {
  id: string;
  pageId: string;
  igMediaId: string;
  igCommentId: string;
  parentIgCommentId: string | null;
  text: string;
  authorUsername: string | null;
  direction: string;
  hidden: boolean;
  commentedAt: string;
};

export function getCskhOAuthStartUrl(returnUrl?: string): string {
  backupAuthForOAuth();
  const base = getApiBaseUrl();
  const ret =
    returnUrl ||
    (typeof window !== "undefined" ? window.location.href.split("#")[0] : "");
  // Cookie httpOnly trên API domain — không gửi JWT trong URL (tránh lộ token / logout sau redirect)
  return `${base}/cskh/oauth/start?returnUrl=${encodeURIComponent(ret)}`;
}

export function getCskhSapoOAuthStartUrl(): string {
  const base = getApiBaseUrl();
  return `${base}/cskh/sapo/oauth/start`;
}

export interface CskhSapoStatus {
  oauthReady: boolean;
  apiReady: boolean;
  ordersReady?: boolean;
  dbCatalogReady?: boolean;
  catalogSource?: "api" | "db" | null;
  redirectUri: string | null;
  authorizeUrl: string | null;
  oauthStartUrl?: string | null;
  variantCount: number;
}

export interface CskhSapoCatalogItem {
  productId: number;
  variantId: number;
  name: string;
  productTitle?: string;
  variantTitle: string;
  category?: string | null;
  material?: string | null;
  unit?: string | null;
  price: number;
  priceLabel: string;
  sku: string | null;
  imageUrl: string | null;
  inStock: boolean;
  inventoryQuantity: number | null;
}

export async function fetchCskhSapoCatalog(): Promise<{
  source: "api" | "db" | null;
  items: CskhSapoCatalogItem[];
}> {
  const { data } = await apiClient.get<{
    source: "api" | "db" | null;
    items: CskhSapoCatalogItem[];
  }>("/cskh/sapo/catalog");
  return data;
}

export async function fetchCskhSapoStatus(): Promise<CskhSapoStatus> {
  const { data } = await apiClient.get<CskhSapoStatus>("/cskh/sapo/status");
  return data;
}

export interface ProductsAnalyticsKpi {
  key: string;
  label: string;
  value: string;
  raw: number | null;
  change: string;
  available: boolean;
  sub?: string;
}

export interface ProductsAnalyticsItem {
  productId: number;
  code: string;
  name: string;
  category: string;
  material: string | null;
  craftType?: string | null;
  imageUrl: string | null;
  size?: string;
  color?: string;
  price?: number | null;
  priceLabel?: string;
  variantCount?: number;
  variantHint?: string | null;
  messageCount?: number | null;
  messageCountLabel?: string;
  responseRate?: number | null;
  responseRateLabel?: string;
  closeRate?: number | null;
  closeRateLabel?: string;
  unitsSold: number;
  unitsSoldLabel: string;
  revenue: number;
  revenueLabel: string;
  revenuePerUnit?: number | null;
  revenuePerUnitLabel?: string;
  aiScore?: number | null;
  aiScoreLabel?: string;
  trend?: "up" | "down" | "flat";
}

export interface OmsOption {
  id: string;
  name: string;
}

export async function fetchOmsCategories(): Promise<OmsOption[]> {
  const { data } = await apiClient.get<OmsOption[]>("/cskh/oms/categories");
  return data;
}

export interface OmsLocationOption extends OmsOption {
  isDefault?: boolean;
}

export async function fetchOmsLocations(): Promise<OmsLocationOption[]> {
  const { data } = await apiClient.get<OmsLocationOption[]>(
    "/cskh/oms/locations",
  );
  return data;
}

export interface OmsCatalogItem {
  productId: string;
  variantId: string;
  name: string;
  variantTitle: string;
  sku: string | null;
  price: number;
  priceLabel: string;
  imageUrl: string | null;
  inStock: boolean;
  inventoryQuantity: number;
  stockByLocation: Record<string, number>;
  matchReason?: string;
}

export interface OmsAddress {
  address1: string | null;
  ward: string | null;
  district: string | null;
  province: string | null;
}

export interface OmsShippingInfo extends OmsAddress {
  name: string;
  phone: string | null;
}

export interface OmsCustomerSummary {
  id: string;
  name: string;
  phone: string | null;
  ordersCount: number;
}

export interface OmsCustomerProfile extends OmsCustomerSummary {
  email: string | null;
  totalSpent: number;
  shipping: OmsShippingInfo;
}

export interface OmsCustomerDuplicate extends OmsCustomerSummary {
  address: string | null;
  matched: string[];
}

export interface OmsCustomerInput {
  name: string;
  phone: string;
  address?: Partial<OmsAddress> | null;
}

export interface OmsOrderSource {
  value: string;
  label: string;
}

export interface OmsAttributionStaff {
  id: string;
  name: string;
  email: string;
}

export interface OmsOrderAttribution {
  channel: { id: string; name: string };
  closer: (OmsAttributionStaff & { isSale: boolean }) | null;
  sale: OmsAttributionStaff | null;
  editors: OmsAttributionStaff[];
}

export type VnRegionScheme = "old" | "new";

export interface VnRegion {
  code: number;
  name: string;
}

export async function fetchOmsOrderSources(): Promise<OmsOrderSource[]> {
  const { data } = await apiClient.get<OmsOrderSource[]>(
    "/cskh/oms/order-sources",
  );
  return data;
}

export async function fetchOmsOrderAttribution(
  conversationId: string,
): Promise<OmsOrderAttribution> {
  const { data } = await apiClient.get<OmsOrderAttribution>(
    "/cskh/oms/attribution",
    {
      params: { conversationId },
    },
  );
  return data;
}

export async function fetchVnRegions(
  scheme: VnRegionScheme,
  parent?: { provinceCode?: number; districtCode?: number },
): Promise<VnRegion[]> {
  const { data } = await apiClient.get<VnRegion[]>("/cskh/oms/regions", {
    params: { scheme, ...parent },
  });
  return data;
}

export async function searchOmsCustomers(
  q: string,
): Promise<OmsCustomerSummary[]> {
  const { data } = await apiClient.get<OmsCustomerSummary[]>(
    "/cskh/oms/customers",
    {
      params: { q },
    },
  );
  return data;
}

export async function fetchOmsCustomer(
  id: string,
): Promise<OmsCustomerProfile> {
  const { data } = await apiClient.get<OmsCustomerProfile>(
    `/cskh/oms/customers/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function findOmsCustomerDuplicates(
  input: OmsCustomerInput,
): Promise<OmsCustomerDuplicate[]> {
  const { data } = await apiClient.get<OmsCustomerDuplicate[]>(
    "/cskh/oms/customers/duplicates",
    {
      params: {
        name: input.name || undefined,
        phone: input.phone || undefined,
        address1: input.address?.address1 || undefined,
        ward: input.address?.ward || undefined,
        district: input.address?.district || undefined,
        province: input.address?.province || undefined,
      },
    },
  );
  return data;
}

export async function createOmsCustomer(
  input: OmsCustomerInput,
): Promise<OmsCustomerProfile> {
  const { data } = await apiClient.post<OmsCustomerProfile>(
    "/cskh/oms/customers",
    input,
  );
  return data;
}

export async function fetchOmsCatalog(q?: string): Promise<{
  ready: boolean;
  items: OmsCatalogItem[];
  total: number;
}> {
  const { data } = await apiClient.get<{
    ready: boolean;
    items: OmsCatalogItem[];
    total: number;
  }>("/cskh/oms/catalog", { params: q?.trim() ? { q: q.trim() } : undefined });
  return data;
}

export async function fetchOmsOrderSuggest(
  conversationId: string,
  mentions?: string[],
): Promise<{
  items: OmsCatalogItem[];
  phone: string | null;
  queries: string[];
  note: string | null;
}> {
  const { data } = await apiClient.get<{
    items: OmsCatalogItem[];
    phone: string | null;
    queries: string[];
    note: string | null;
  }>("/cskh/oms/suggest", {
    params: {
      conversationId,
      mentions: mentions?.filter(Boolean).join(",") || undefined,
    },
  });
  return data;
}

export interface CreateOmsOrderPayload {
  locationId: string;
  sourceName?: string;
  customer: { name: string; phone: string };
  editorUserId?: string;
  note?: string;
  shippingAddress?: OmsShippingInfo | null;
  totalShippingPrice?: number;
  totalReceived?: number;
  conversationId: string;
  platform?: string;
  adId?: string;
  reportMetaPurchase?: boolean;
  lineItems: Array<{
    sku: string;
    quantity: number;
    price: number;
    note?: string;
  }>;
}

export interface CreateOmsOrderResult {
  orderId: string;
  orderName: string | null;
  totalPrice: string | null;
  source: "oms";
  metaPurchase?: {
    attempted: boolean;
    ok: boolean;
    skipped?: boolean;
    reason?: string | null;
  };
}

export async function createOmsOrder(
  payload: CreateOmsOrderPayload,
): Promise<CreateOmsOrderResult> {
  const { data } = await apiClient.post<CreateOmsOrderResult>(
    "/cskh/oms/orders",
    payload,
  );
  return data;
}

export type CskhOrderStage =
  | "pending"
  | "confirmed"
  | "shipping"
  | "delivered"
  | "completed"
  | "cancelled";

export type CskhOrderPayment = "unpaid" | "partially_paid" | "paid" | "refunded";

export interface CskhOrderBrief {
  name: string | null;
  stage: CskhOrderStage;
  payment: CskhOrderPayment;
  totalPrice: number;
  itemsQuantity: number;
  firstItemName: string | null;
}

export interface CskhConversationOrder {
  id: string;
  source: string;
  externalOrderId: string;
  orderName: string | null;
  totalPrice: number;
  createdAt: string;
  createdByName: string | null;
  oms: CskhOrderBrief | null;
}

export interface CskhOrderDetailItem {
  id: string;
  name: string;
  variantTitle: string | null;
  sku: string | null;
  imageUrl: string | null;
  quantity: number;
  price: number;
  total: number;
}

export interface CskhOrderDetail {
  id: string;
  name: string | null;
  stage: CskhOrderStage;
  payment: CskhOrderPayment;
  createdOn: string | null;
  sourceName: string | null;
  locationName: string | null;
  saleName: string | null;
  editorName: string | null;
  note: string | null;
  currency: string;
  subtotalPrice: number;
  totalDiscounts: number;
  totalShippingPrice: number;
  totalPrice: number;
  totalReceived: number;
  items: CskhOrderDetailItem[];
  shipping: { name: string | null; phone: string | null; address: string | null } | null;
  customer: {
    name: string | null;
    phone: string | null;
    totalOrders: number | null;
    totalSpent: number | null;
  } | null;
  stockShortage: Array<{ sku: string; required: number; onHand: number }>;
}

export interface CskhConversationOrderDetail {
  order: CskhConversationOrder;
  detail: CskhOrderDetail | null;
  detailError: string | null;
}

export interface CskhConversationOrderList {
  items: CskhConversationOrder[];
  totalCount: number;
  totalValue: number;
}

export function conversationOrdersQueryKey(conversationId: string) {
  return ["cskh", "inbox", "conversation-orders", conversationId] as const;
}

export async function fetchConversationOrderDetail(
  conversationId: string,
  orderId: string,
  signal?: AbortSignal,
): Promise<CskhConversationOrderDetail> {
  const { data } = await apiClient.get<CskhConversationOrderDetail>(
    `/cskh/inbox/conversations/${conversationId}/orders/${orderId}`,
    { signal },
  );
  return data;
}

export async function fetchConversationOrders(
  conversationId: string,
  signal?: AbortSignal,
): Promise<CskhConversationOrderList> {
  const { data } = await apiClient.get<CskhConversationOrderList>(
    `/cskh/inbox/conversations/${conversationId}/orders`,
    { signal },
  );
  return data;
}

export type ProductOperationsPeriodType = "month" | "week" | "day";

export interface ProductOperationsDashboard {
  period: { type: ProductOperationsPeriodType; value: string };
  kpis: {
    ordered: number;
    orderedChangePct: number;
    shipped: number;
    shippedChangePct: number;
    shipToOrderRate: number;
    stockoutCount: number;
    stuckOrdersTotal: number;
  };
  topOrdered: Array<{
    rank: number;
    name: string;
    category: string;
    count: number;
    qty: number;
    changePct: number;
  }>;
  stockouts: Array<{
    name: string;
    sku: string;
    shortage: number;
    available: number;
    stuckOrders: number;
  }>;
  stockoutListCount: number;
  stockoutsPagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  topRevenueProducts: Array<{
    name: string;
    sku: string;
    quantity: number;
    orderCount: number;
    revenue: number;
  }>;
  revenueSummary: { totalRevenue: number; totalProducts: number };
  extraMetrics: Array<{
    key: string;
    label: string;
    value: string;
    caption: string;
  }>;
}

export async function fetchProductOperations(params?: {
  month?: string;
  week?: string;
  day?: string;
  categoryId?: string;
  locationId?: string;
  topLimit?: number;
  stockoutPage?: number;
  stockoutPageSize?: number;
}): Promise<ProductOperationsDashboard> {
  const { data } = await apiClient.get<ProductOperationsDashboard>(
    "/cskh/products/operations",
    {
      params,
    },
  );
  return data;
}

export interface ProductsAnalyticsDashboard {
  source: "database";
  kpis: ProductsAnalyticsKpi[];
  categories: string[];
  items: ProductsAnalyticsItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  topByRevenue: Array<{
    rank: number;
    productId: number;
    name: string;
    imageUrl: string | null;
    unitsSold: number;
    unitsSoldLabel: string;
    revenue: number;
    revenueLabel: string;
  }>;
  statusBreakdown: Array<{
    key: string;
    label: string;
    count: number;
    pct: number;
    color: string;
  }>;
  charts: {
    topSold: Array<{
      productId: number;
      name: string;
      unitsSold: number;
      revenue: number;
    }>;
    topCloseRate: Array<{ productId: number; name: string; closeRate: number }>;
  };
  insights: string[];
  naLabel: string;
}

export async function fetchProductsAnalytics(params?: {
  q?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}): Promise<ProductsAnalyticsDashboard> {
  const { data } = await apiClient.get<ProductsAnalyticsDashboard>(
    "/cskh/products/analytics",
    {
      params,
    },
  );
  return data;
}

export interface CustomersAnalyticsKpi {
  key: string;
  label: string;
  value: string;
  sub?: string;
}

export interface CustomersAnalyticsItem {
  id: string;
  conversationId: string | null;
  participantPsid: string | null;
  name: string;
  pictureUrl: string | null;
  pageId: string | null;
  pageName: string | null;
  channel: string;
  source: string;
  fromAd: boolean;
  status: string;
  statusLabels: Array<{ name: string; color: string }>;
  phone: string | null;
  phoneMasked: string | null;
  address: string | null;
  orderCount: number;
  orderCountLabel: string;
  totalSpend: number;
  totalSpendLabel: string;
  lastOrderAt: string;
  firstOrderAt: string;
  lastMessageAt: string | null;
  potentialLeadAt?: string | null;
}

export interface CustomersAnalyticsDashboard {
  source: "database";
  segment?: "potential" | "purchased";
  kpis: CustomersAnalyticsKpi[];
  channels: Array<{ pageId: string; pageName: string; customerCount: number }>;
  statuses: Array<{ name: string; color: string; count: number }>;
  items: CustomersAnalyticsItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export async function fetchCustomersAnalytics(params?: {
  q?: string;
  pageId?: string;
  status?: string;
  segment?: "potential" | "purchased";
  page?: number;
  pageSize?: number;
}): Promise<CustomersAnalyticsDashboard> {
  const { data } = await apiClient.get<CustomersAnalyticsDashboard>(
    "/cskh/customers",
    {
      params: {
        ...params,
        ...(params?.segment ? { segment: params.segment } : {}),
      },
    },
  );
  return data;
}

export interface CreateSapoOrderPayload {
  customerName: string;
  phone?: string;
  address?: string;
  note?: string;
  psid?: string;
  conversationId?: string;
  lineItems: Array<{ variantId: number; quantity: number }>;
}

export interface CreateSapoOrderResult {
  orderId: number;
  orderName: string | null;
  totalPrice: string | null;
  adminUrl: string | null;
  source?: "sapo_api" | "db";
}

export async function createSapoOrder(
  payload: CreateSapoOrderPayload,
): Promise<CreateSapoOrderResult> {
  const { data } = await apiClient.post<CreateSapoOrderResult>(
    "/cskh/sapo/orders",
    payload,
  );
  return data;
}

export async function fetchCskhPages(options?: {
  month?: string;
  date?: string;
  lite?: boolean;
}): Promise<CskhPagesResponse> {
  const month = options?.month?.trim();
  const date = options?.date?.trim();
  const params: Record<string, string> = {};
  if (month) params.month = month;
  if (date) params.date = date;
  if (options?.lite) params.lite = "1";
  const { data } = await apiClient.get<CskhPagesResponse>("/cskh/pages", {
    params: Object.keys(params).length ? params : undefined,
  });
  return data;
}

export const CSKH_PAGES_LITE_QUERY_KEY = ["cskh", "pages", "lite"] as const;

export async function syncCskhPagesAdSpend(date?: string): Promise<{
  synced: number;
  pages: number;
  dates: string[];
}> {
  const { data } = await apiClient.post<{
    synced: number;
    pages: number;
    dates: string[];
  }>("/cskh/pages/sync-ad-spend", null, {
    params: date ? { date } : undefined,
  });
  return data;
}

export async function connectTikTokAccounts(): Promise<{
  connected: boolean;
  oauthUser: string;
  pageCount: number;
  pages: Array<{ pageId: string; pageName: string; username: string }>;
}> {
  const { data } = await apiClient.post("/cskh/tiktok/connect");
  return data;
}

export async function refreshCskhOAuth(): Promise<{
  pageCount: number;
  oauthUser: string;
  instagramRepaired?: number;
  instagramStillBroken?: string[];
}> {
  const { data } = await apiClient.post<{
    pageCount: number;
    oauthUser: string;
    instagramRepaired?: number;
    instagramStillBroken?: string[];
  }>("/cskh/oauth/refresh");
  return data;
}

export async function repairCskhInstagramChannels(): Promise<{
  repaired: number;
  stillBroken: string[];
}> {
  const { data } = await apiClient.post<{
    repaired: number;
    stillBroken: string[];
  }>("/cskh/oauth/repair-instagram");
  return data;
}

export interface InstagramTestReadiness {
  ready: boolean;
  oauthConnected: boolean;
  oauthUser: string | null;
  fbAppConfigured: boolean;
  channels: Array<{
    pageId: string;
    pageName: string | null;
    enabled: boolean;
    instagramUsername: string | null;
    facebookPageId: string | null;
    facebookPageName: string | null;
    graphConversationsOk: boolean;
    graphError: string | null;
    conversationSampleCount: number;
    dbConversationCount: number;
  }>;
  steps: Array<{ id: string; label: string; ok: boolean; hint?: string }>;
  nextStepHint?: string | null;
  testerReminder: string;
}

export async function fetchInstagramTestReadiness(): Promise<InstagramTestReadiness> {
  const { data } = await apiClient.get<InstagramTestReadiness>(
    "/cskh/instagram/test-readiness",
  );
  return data;
}

export async function prepareInstagramTest(): Promise<{
  repair: { repaired: number; stillBroken: string[] };
  sync: Array<{
    pageId: string;
    pageName: string | null;
    synced: number;
    error?: string;
  }>;
  readiness: InstagramTestReadiness;
}> {
  const { data } = await apiClient.post<{
    repair: { repaired: number; stillBroken: string[] };
    sync: Array<{
      pageId: string;
      pageName: string | null;
      synced: number;
      error?: string;
    }>;
    readiness: InstagramTestReadiness;
  }>("/cskh/instagram/prepare-test");
  return data;
}

export async function setCskhPageEnabled(pageId: string, enabled: boolean) {
  const { data } = await apiClient.patch(`/cskh/pages/${pageId}/enabled`, {
    enabled,
  });
  return data;
}

export async function setCskhPagesEnabledBulk(
  enabled: boolean,
  pageIds?: string[],
) {
  const { data } = await apiClient.patch<{ updated: number; enabled: boolean }>(
    "/cskh/pages/bulk-enabled",
    { enabled, pageIds },
  );
  return data;
}

export async function deleteCskhPage(pageId: string) {
  const { data } = await apiClient.delete(`/cskh/pages/${pageId}`);
  return data;
}

export async function fetchLatestMonitor(): Promise<CskhJobRun | null> {
  const { data } = await apiClient.get<CskhJobRun | null>(
    "/cskh/monitor/latest",
  );
  return data;
}

export async function runMonitor(maxConversations?: number): Promise<{
  jobId: string;
  status: string;
  alreadyRunning?: boolean;
}> {
  const { data } = await apiClient.post<{
    jobId: string;
    status: string;
    alreadyRunning?: boolean;
  }>("/cskh/monitor/run", {
    maxConversations,
  });
  return data;
}

export async function runAudit(params: {
  auditDateFrom: string;
  auditDateTo: string;
  force?: boolean;
  /** Một kênh — bỏ qua nếu scanAllChannels. */
  pageId?: string;
  /** Quét tất cả kênh, mỗi kênh tối đa maxConversations cuộc. */
  scanAllChannels?: boolean;
  /** Số cuộc hội thoại muốn quét; để trống/undefined = quét toàn bộ. */
  maxConversations?: number;
}): Promise<{
  jobId: string;
  status: string;
  alreadyRunning?: boolean;
}> {
  const scanAllChannels = Boolean(params.scanAllChannels) || !params.pageId;
  const { data } = await apiClient.post<{
    jobId: string;
    status: string;
    alreadyRunning?: boolean;
  }>("/cskh/audit/run", {
    auditDateFrom: params.auditDateFrom,
    auditDateTo: params.auditDateTo,
    auditDate: params.auditDateFrom,
    force: params.force,
    pageId: scanAllChannels ? undefined : params.pageId,
    scanAllChannels,
    maxConversations: params.maxConversations,
  });
  return data;
}

export async function pauseAuditJob(): Promise<{
  paused: boolean;
  jobId?: string;
  message?: string;
}> {
  const { data } = await apiClient.post<{
    paused: boolean;
    jobId?: string;
    message?: string;
  }>("/cskh/audit/pause");
  return data;
}

export async function cancelAuditJob(): Promise<{ cancelled: number }> {
  const { data } = await apiClient.post<{ cancelled: number }>(
    "/cskh/audit/cancel",
  );
  return data;
}

export async function fetchRunningCskhJob(
  type: "monitor" | "audit",
): Promise<CskhJobRun | null> {
  const { data } = await apiClient.get<CskhJobRun | null>(
    `/cskh/jobs/running/${type}`,
  );
  return data;
}

export async function fetchCskhJob(jobId: string): Promise<CskhJobRun> {
  const { data } = await apiClient.get<CskhJobRun>(`/cskh/jobs/${jobId}`);
  return data;
}

export interface CskhAuditProgress {
  id: string;
  status: string;
  error?: string | null;
  startedAt: string;
  finishedAt?: string | null;
  summary?: CskhJobRun["summary"];
  audits: CskhAuditRow[];
}

export async function fetchAuditProgress(
  jobId: string,
): Promise<CskhAuditProgress> {
  const { data } = await apiClient.get<CskhAuditProgress>(
    `/cskh/audit/progress/${jobId}`,
  );
  return data;
}

export async function fetchCskhAudits(params?: {
  pageId?: string;
  jobRunId?: string;
  auditDate?: string;
  auditDateFrom?: string;
  auditDateTo?: string;
  limit?: number;
}): Promise<CskhAuditRow[]> {
  const { data } = await apiClient.get<CskhAuditRow[]>("/cskh/audits", {
    params,
  });
  return data;
}

export interface AuditDayStats {
  auditDate: string;
  auditDateFrom?: string;
  auditDateTo?: string;
  pageId?: string | null;
  total: number;
  passed: number;
  failed: number;
  fromAd: number;
}

export async function fetchAuditDayStats(
  auditDateFrom: string,
  auditDateTo: string,
  pageId?: string,
): Promise<AuditDayStats> {
  const { data } = await apiClient.get<AuditDayStats>(
    "/cskh/audits/day-stats",
    {
      params: { auditDateFrom, auditDateTo, auditDate: auditDateFrom, pageId },
    },
  );
  return data;
}

export interface CskhInsightKpi {
  label: string;
  value: string;
  unit: string;
  change: string;
  changePositive: boolean;
  sub: string;
}

export interface CskhInsightPageRow {
  pageId: string;
  pageName: string;
  auditCount: number;
  audited?: boolean;
  avgScore: number | null;
  passRate: number | null;
  riskRate: number | null;
  positiveRate: number | null;
  scoreChange: number | null;
  status: "good" | "warning" | "critical" | "pending";
  statusLabel: string;
  topIssue: string | null;
  topKeyword: string | null;
}

export interface CskhInsightDashboard {
  source: "chat_audits" | "cskh_inbox";
  period: { from: string; to: string; label: string };
  selectedPageId?: string | null;
  selectedPageName?: string | null;
  audited?: boolean;
  auditCount?: number;
  totalAnalyzed: number;
  avgScore: number | null;
  intro: string;
  kpis: CskhInsightKpi[];
  customerConcerns: {
    total: number;
    items: { label: string; count: number; pct: number; color: string }[];
  };
  closeRateFactors: {
    highClose: { label: string; pct: number; count: number }[];
    lostOrders: { label: string; pct: number; count: number }[];
  };
  videoTopics: {
    question: string;
    mentions: number;
    audience: string;
    angle: string;
    hook: string;
    script: string[];
    cta: string;
  }[];
  products: {
    name: string;
    visits: number;
    closeRate: string;
    revenue: string;
  }[];
  sentiment: {
    positive: number;
    neutral: number;
    negative: number;
    positiveChange: number;
  };
  adEfficiency: {
    name: string;
    quality: string;
    stars: number;
    closeRate: string;
    auditCount: number;
    source: string;
    conversationCount: number;
  }[];
  byPage?: {
    all: CskhInsightPageRow[];
    needsAttention: CskhInsightPageRow[];
    topPerformers: CskhInsightPageRow[];
    summary: { good: number; warning: number; critical: number; total: number };
  } | null;
  pageDirectory?: CskhInsightPageRow[];
  byCountry: {
    country: string;
    flag: string;
    insight: string;
    closeRate: string;
  }[];
}

export async function fetchCskhInsights(params: {
  auditDateFrom: string;
  auditDateTo: string;
  pageId?: string;
}): Promise<CskhInsightDashboard> {
  const { data } = await apiClient.get<CskhInsightDashboard>("/cskh/insights", {
    params,
  });
  return data;
}

export async function fetchAuditComparisonStats(
  auditDate: string,
  auditId: string,
): Promise<AuditComparisonStats> {
  const { data } = await apiClient.get<AuditComparisonStats>(
    "/cskh/audits/comparison",
    {
      params: { auditDate, auditId },
    },
  );
  return data;
}

export async function fetchAuditScoreHistory(
  auditId: string,
): Promise<AuditScoreHistory> {
  const { data } = await apiClient.get<AuditScoreHistory>(
    "/cskh/audits/score-history",
    {
      params: { auditId },
    },
  );
  return data;
}

export async function fetchCustomerIntent(
  conversationId: string,
  auditId?: string,
  signal?: AbortSignal,
): Promise<CskhCustomerIntent> {
  const { data } = await apiClient.get<CskhCustomerIntent>(
    `/cskh/inbox/conversations/${conversationId}/intent`,
    {
      params: auditId ? { auditId } : undefined,
      signal,
    },
  );
  return {
    summary: data.summary,
    intentLabel:
      data.intentLabel ??
      (data as { intent_label?: string }).intent_label ??
      "Chưa rõ",
    topics: data.topics ?? [],
    productMentions:
      data.productMentions ??
      (data as { product_mentions?: string[] }).product_mentions ??
      [],
    products: data.products ?? [],
    sapoConfigured:
      data.sapoConfigured ??
      (data as { sapo_configured?: boolean }).sapo_configured,
    urgency: data.urgency ?? "normal",
    suggestedFocus:
      data.suggestedFocus ??
      (data as { suggested_focus?: string }).suggested_focus ??
      "",
    suggestedReply:
      data.suggestedReply ??
      (data as { suggested_reply?: string }).suggested_reply ??
      "",
    analyzedAt:
      data.analyzedAt ?? (data as { analyzed_at?: string }).analyzed_at ?? "",
    isStale: data.isStale,
  };
}

export interface DeepSeekBalanceResponse {
  isAvailable?: boolean;
  currency?: string;
  totalBalance?: number;
  grantedBalance?: number;
  toppedUpBalance?: number;
  model?: string;
  error?: boolean;
  message?: string;
}

export interface AuditTokenStatsResponse {
  source?: "running" | "lastJob" | "none";
  jobId?: string | null;
  finishedAt?: string | null;
  tokenUsage?: {
    model?: string;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    perAuditAvg?: number;
  } | null;
}

export async function fetchAuditTokenStats(): Promise<AuditTokenStatsResponse> {
  const { data } = await apiClient.get<AuditTokenStatsResponse>(
    "/cskh/audit/token-stats",
  );
  return data;
}

export async function fetchDeepSeekBalance(): Promise<DeepSeekBalanceResponse> {
  const { data } =
    await apiClient.get<DeepSeekBalanceResponse>("/cskh/ai/balance");
  return data;
}

export interface CskhAdInsights {
  adId: string;
  adName: string | null;
  adsetName: string | null;
  campaignName: string | null;
  /** Ảnh creative / thumbnail từ Meta Marketing API */
  adImageUrl?: string | null;
  /** Permalink bài đăng Facebook của quảng cáo */
  adPostUrl?: string | null;
  currency: string | null;
  spend: number | null;
  impressions: number | null;
  clicks: number | null;
  messagingConversations: number | null;
  costPerConversation: number | null;
  dateStart: string | null;
  dateStop: string | null;
  estimatedForThisConversation: number | null;
  localConversationCount: number;
  unavailableReason: string | null;
  isPageLevelEstimate?: boolean;
  insightsScope?: "ad" | "campaign" | "adset" | "page" | null;
  /** @deprecated */
  isAccountLevelEstimate?: boolean;
  estimateNote?: string | null;
  connectedAdAccountId?: string | null;
  connectedAdAccountName?: string | null;
  topCampaigns?: Array<{
    campaignName: string;
    spend: number | null;
    messagingConversations: number | null;
  }>;
  metaFetchedAt?: string | null;
  refreshedFromMeta?: boolean;
}

export async function fetchConversationAdInsights(
  conversationId: string,
  signal?: AbortSignal,
  refresh = false,
): Promise<CskhAdInsights> {
  const { data } = await apiClient.get<CskhAdInsights>(
    `/cskh/inbox/conversations/${conversationId}/ad-insights`,
    {
      signal,
      params: refresh ? { refresh: "true" } : undefined,
    },
  );
  return data;
}

export interface CskhInboxLabelLog {
  id: string;
  action: "add" | "remove";
  labelId: string | null;
  labelName: string;
  labelType: "staff" | "status";
  actorName: string | null;
  createdAt: string;
}

export interface CskhInboxViewer {
  userId: number;
  fullName: string;
  avatarUrl: string | null;
  viewedAt: string;
  hasChot?: boolean;
}

export interface CskhInboxLabel {
  id: string;
  name: string;
  color: string;
  type: "staff" | "status";
  userId: number | null;
  sortOrder: number;
}

export interface CskhInboxConversation {
  id: string;
  pageId: string;
  pageName: string | null;
  platform?: "messenger" | "instagram" | "tiktok" | string;
  fbConversationId: string | null;
  participantPsid: string;
  customerName: string | null;
  customerPictureUrl?: string | null;
  fromAd?: boolean;
  adId?: string | null;
  adTitle?: string | null;
  adPostPermalink?: string | null;
  referralSource?: string | null;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  awaitingLabel?: boolean;
  needsReply?: boolean;
  pendingViewerCount?: number;
  updatedAt: string;
  customerLang?: string | null;
  customerLangLabel?: string | null;
  labels?: CskhInboxLabel[];
  labelsLocked?: boolean;
  viewers?: CskhInboxViewer[];

  kind?: "dm" | "fb_comment" | "ig_comment" | string;
  sourcePostId?: string | null;
  sourcePermalink?: string | null;
  sourceThumb?: string | null;

  isPotentialLead?: boolean;
  potentialLeadAt?: string | null;
}

export function isInboxComment(kind?: string | null): boolean {
  return kind === "fb_comment" || kind === "ig_comment";
}

export interface CskhInboxMessage {
  id: string;
  conversationId: string;
  fbMessageId: string | null;
  direction: "inbound" | "outbound";
  senderType: "customer" | "staff";
  text: string;
  /** NV gõ (VI) khi đã auto-dịch outbound */
  originalText?: string | null;
  /** Bản dịch VI để NV đọc (inbound) hoặc mirror originalText (outbound) */
  translatedText?: string | null;
  sourceLang?: string | null;
  messageType?: "text" | "image" | "sticker" | string;
  attachmentUrl?: string | null;
  /** Nhiều ảnh Facebook gửi cùng lúc (đã gộp từ nhiều row). */
  attachmentUrls?: string[];
  groupedMediaCount?: number;
  sentAt: string;
  status: "sent" | "pending" | "failed" | "read";
}

export interface CskhInboxConversationStats {
  total: number;
  fromAd: number;
  unread: number;
  needsReply: number;
  normal: number;
}

export interface CskhInboxConversationPage {
  items: CskhInboxConversation[];
  nextCursor: string | null;
  hasMore: boolean;
}

export async function fetchInboxConversationStats(options?: {
  pageId?: string;
  pageIds?: string[];
  platform?: "messenger" | "instagram" | "tiktok";
  month?: string;
  dateFrom?: string;
  dateTo?: string;
  signal?: AbortSignal;
}): Promise<CskhInboxConversationStats> {
  const params: Record<string, string> = {};
  if (options?.pageId) params.pageId = options.pageId;
  if (options?.pageIds?.length) params.pageIds = options.pageIds.join(",");
  if (options?.platform) params.platform = options.platform;
  if (options?.dateFrom) {
    params.dateFrom = options.dateFrom;
    if (options.dateTo) params.dateTo = options.dateTo;
  } else if (options?.month) params.month = options.month;
  const { data } = await apiClient.get<CskhInboxConversationStats>(
    "/cskh/inbox/conversation-stats",
    {
      params: Object.keys(params).length ? params : undefined,
      signal: options?.signal,
    },
  );
  return data;
}

export async function fetchInboxConversationsPage(options?: {
  pageId?: string;
  pageIds?: string[];
  fromAdOnly?: boolean;
  unreadOnly?: boolean;
  organicOnly?: boolean;
  needsReplyOnly?: boolean;
  limit?: number;
  cursor?: string;
  search?: string;
  sinceDays?: number;
  month?: string;
  dateFrom?: string;
  dateTo?: string;
  labelId?: string;
  unlabeledOnly?: boolean;
  includeLabels?: boolean;
  platform?: "messenger" | "instagram" | "tiktok";
  kind?: "dm" | "comment";
}): Promise<CskhInboxConversationPage> {
  const params: Record<string, string> = {};
  if (options?.pageId) params.pageId = options.pageId;
  if (options?.pageIds?.length) params.pageIds = options.pageIds.join(",");
  if (options?.fromAdOnly) params.fromAdOnly = "1";
  if (options?.unreadOnly) params.unreadOnly = "1";
  if (options?.organicOnly) params.organicOnly = "1";
  if (options?.needsReplyOnly) params.needsReplyOnly = "1";
  if (options?.limit != null && options.limit > 0)
    params.limit = String(options.limit);
  if (options?.cursor) params.cursor = options.cursor;
  if (options?.search) params.search = options.search;
  if (options?.dateFrom) {
    params.dateFrom = options.dateFrom;
    if (options.dateTo) params.dateTo = options.dateTo;
  } else if (options?.month) params.month = options.month;
  else if (options?.sinceDays != null && options.sinceDays > 0) {
    params.sinceDays = String(options.sinceDays);
  }
  if (options?.labelId) params.labelId = options.labelId;
  if (options?.unlabeledOnly) params.unlabeledOnly = "1";
  if (options?.includeLabels) params.includeLabels = "1";
  if (options?.platform) params.platform = options.platform;
  if (options?.kind) params.kind = options.kind;
  const { data } = await apiClient.get<CskhInboxConversationPage>(
    "/cskh/inbox/conversations",
    {
      params: Object.keys(params).length ? params : undefined,
    },
  );
  return data;
}

/** Tải nhiều trang — dùng audit / màn hình cần list đầy đủ (giới hạn server). */
export async function fetchInboxConversations(options?: {
  pageId?: string;
  fromAdOnly?: boolean;
  unreadOnly?: boolean;
  organicOnly?: boolean;
  maxItems?: number;
}): Promise<CskhInboxConversation[]> {
  const params: Record<string, string> = { legacy: "1" };
  if (options?.pageId) params.pageId = options.pageId;
  if (options?.fromAdOnly) params.fromAdOnly = "1";
  if (options?.unreadOnly) params.unreadOnly = "1";
  if (options?.organicOnly) params.organicOnly = "1";
  if (options?.maxItems != null && options.maxItems > 0) {
    params.limit = String(Math.min(options.maxItems, 5000));
  }
  const { data } = await apiClient.get<CskhInboxConversation[]>(
    "/cskh/inbox/conversations",
    {
      params,
    },
  );
  return data;
}

export async function backfillInboxAdReferrals(): Promise<{ updated: number }> {
  const { data } = await apiClient.post<{ updated: number }>(
    "/cskh/inbox/backfill-ad-referrals",
  );
  return data;
}

export async function fetchInboxMessages(
  conversationId: string,
  opts?: {
    since?: string;
    before?: string;
    refresh?: boolean;
    limit?: number;
    prefetch?: boolean;
  },
  signal?: AbortSignal,
): Promise<{
  conversation: CskhInboxConversation;
  messages: CskhInboxMessage[];
}> {
  const params: Record<string, string> = {};
  if (opts?.since) params.since = opts.since;
  if (opts?.before) params.before = opts.before;
  if (opts?.refresh) params.refresh = "1";
  if (opts?.prefetch) params.prefetch = "1";
  if (opts?.limit != null && opts.limit > 0) params.limit = String(opts.limit);
  const { data } = await apiClient.get<{
    conversation: CskhInboxConversation;
    messages: CskhInboxMessage[];
  }>(`/cskh/inbox/conversations/${conversationId}/messages`, {
    params: Object.keys(params).length ? params : undefined,
    signal,
  });
  return {
    conversation: data.conversation,
    messages: Array.isArray(data.messages) ? data.messages : [],
  };
}

const INBOX_MESSAGES_OPEN_LIMIT = 400;
const INBOX_BACKGROUND_REFRESH_MS = 45_000;
const lastInboxBackgroundRefresh = new Map<string, number>();

function shouldBackgroundRefreshMessages(
  conversationId: string,
  quick: { messages: CskhInboxMessage[] },
): boolean {
  if (quick.messages.length === 0) return true;
  const last = lastInboxBackgroundRefresh.get(conversationId) ?? 0;
  return Date.now() - last >= INBOX_BACKGROUND_REFRESH_MS;
}

/** Mở hội thoại — trả DB ngay, đồng bộ Graph nền (không chặn UI). */
export async function fetchInboxMessagesProgressive(
  conversationId: string,
  signal?: AbortSignal,
  onPartial?: (data: {
    conversation: CskhInboxConversation;
    messages: CskhInboxMessage[];
  }) => void,
): Promise<{
  conversation: CskhInboxConversation;
  messages: CskhInboxMessage[];
}> {
  const quick = await fetchInboxMessages(
    conversationId,
    { limit: INBOX_MESSAGES_OPEN_LIMIT },
    signal,
  );
  onPartial?.(quick);

  if (shouldBackgroundRefreshMessages(conversationId, quick)) {
    lastInboxBackgroundRefresh.set(conversationId, Date.now());
    void fetchInboxMessages(
      conversationId,
      { refresh: true, limit: INBOX_MESSAGES_OPEN_LIMIT },
      signal,
    )
      .then((fresh) => {
        if (signal?.aborted) return;
        onPartial?.(fresh);
      })
      .catch(() => {
        /* giữ tin DB nếu sync nền lỗi */
      });
  }

  return quick;
}

/** Prefetch tin nhắn khi hover — chỉ DB, không sync Graph. */
export function prefetchInboxMessages(
  qc: import("@tanstack/react-query").QueryClient,
  conversation: CskhInboxConversation,
) {
  const key = ["cskh", "inbox", "messages", conversation.id] as const;
  const existing = qc.getQueryData<{ messages?: CskhInboxMessage[] }>(key);
  if (existing?.messages?.some((m) => m.id && !m.id.startsWith("preview-")))
    return;

  void qc.prefetchQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      fetchInboxMessages(
        conversation.id,
        { limit: INBOX_MESSAGES_OPEN_LIMIT, prefetch: true },
        signal,
      ),
    staleTime: 120_000,
  });
}

/** Tải thêm lịch sử cũ khi user cuộn lên. */
export async function fetchInboxMessagesOlder(
  conversationId: string,
  beforeSentAt: string,
  signal?: AbortSignal,
): Promise<CskhInboxMessage[]> {
  const { messages } = await fetchInboxMessages(
    conversationId,
    { before: beforeSentAt, limit: INBOX_MESSAGES_OPEN_LIMIT },
    signal,
  );
  return messages;
}

export async function fetchInboxLabels(): Promise<CskhInboxLabel[]> {
  const { data } = await apiClient.get<CskhInboxLabel[]>("/cskh/inbox/labels");
  return data;
}

export async function fetchInboxLabelHistory(conversationId: string): Promise<CskhInboxLabelLog[]> {
  const { data } = await apiClient.get<CskhInboxLabelLog[]>(
    `/cskh/inbox/conversations/${conversationId}/label-history`,
  );
  return data;
}

export async function fetchInboxCloserLabels(pageId: string): Promise<CskhInboxLabel[]> {
  const { data } = await apiClient.get<CskhInboxLabel[]>("/cskh/inbox/labels/closers", {
    params: { pageId },
  });
  return data;
}

export async function fetchInboxViewHistory(conversationId: string): Promise<{
  viewers: CskhInboxViewer[];
  withoutChot: CskhInboxViewer[];
}> {
  const { data } = await apiClient.get<{
    viewers: CskhInboxViewer[];
    withoutChot: CskhInboxViewer[];
  }>(`/cskh/inbox/conversations/${conversationId}/view-history`);
  return data;
}

export async function toggleInboxConversationLabel(
  conversationId: string,
  labelId: string,
): Promise<CskhInboxLabel[]> {
  const { data } = await apiClient.post<CskhInboxLabel[]>(
    `/cskh/inbox/conversations/${conversationId}/labels/${labelId}/toggle`,
  );
  return data;
}

export async function resolveInboxMessageMedia(messageId: string): Promise<{
  id: string;
  attachmentUrl: string | null;
  attachmentUrls?: string[];
  messageType: string;
  text: string;
}> {
  const { data } = await apiClient.post<{
    id: string;
    attachmentUrl: string | null;
    attachmentUrls?: string[];
    messageType: string;
    text: string;
  }>(`/cskh/inbox/messages/${messageId}/resolve-media`);
  return data;
}

export async function sendInboxMessage(
  conversationId: string,
  text: string,
  options?: { autoTranslate?: boolean; originalText?: string },
): Promise<CskhInboxMessage> {
  const { data } = await apiClient.post<CskhInboxMessage>(
    `/cskh/inbox/conversations/${conversationId}/send`,
    {
      text,
      autoTranslate: Boolean(options?.autoTranslate),
      originalText: options?.originalText || undefined,
    },
  );
  return data;
}

export async function previewInboxTranslate(
  conversationId: string,
  text: string,
  targetLang?: string,
): Promise<{
  originalText: string;
  translatedText: string;
  detectedLang: string;
  targetLang: string;
  customerLang: string | null;
  customerLangLabel: string | null;
  sameLanguage: boolean;
}> {
  const { data } = await apiClient.post(
    `/cskh/inbox/conversations/${conversationId}/translate-preview`,
    { text, targetLang },
  );
  return data;
}

export async function translateInboxConversation(
  conversationId: string,
): Promise<{ translated: number; total: number }> {
  const { data } = await apiClient.post<{ translated: number; total: number }>(
    `/cskh/inbox/conversations/${conversationId}/translate`,
  );
  return data;
}

export async function detectInboxConversationLang(
  conversationId: string,
): Promise<{
  customerLang: string;
  customerLangLabel: string;
  confidence: string;
}> {
  const { data } = await apiClient.post(
    `/cskh/inbox/conversations/${conversationId}/detect-lang`,
  );
  return data;
}

export async function notifyInboxTyping(conversationId: string): Promise<void> {
  await apiClient.post(`/cskh/inbox/conversations/${conversationId}/typing`);
}

export async function markInboxAsRead(
  conversationId: string,
): Promise<{ markedAsRead: number }> {
  const { data } = await apiClient.post<{ markedAsRead: number }>(
    `/cskh/inbox/conversations/${conversationId}/mark-as-read`,
  );
  return data;
}

export async function markInboxAsUnread(
  conversationId: string,
): Promise<{ markedAsUnread: number }> {
  const { data } = await apiClient.post<{ markedAsUnread: number }>(
    `/cskh/inbox/conversations/${conversationId}/mark-as-unread`,
  );
  return data;
}

export type SyncInboxFromGraphResult =
  | {
      synced: number;
      pageCount: number;
      okPages?: number;
      failedPages?: number;
    }
  | { started: true; syncing: true; message: string };

export function isAsyncInboxSync(
  res: SyncInboxFromGraphResult,
): res is { started: true; syncing: true; message: string } {
  return "syncing" in res && res.syncing === true;
}

export async function syncInboxFromGraph(
  pageId?: string,
): Promise<SyncInboxFromGraphResult> {
  const { data } = await apiClient.post<SyncInboxFromGraphResult>(
    "/cskh/inbox/sync",
    {
      pageId,
    },
  );
  return data;
}

export interface CskhBackfillStatus {
  running: boolean;
  paused?: boolean;
  pauseRequested?: boolean;
  scope: "empty" | "all" | "";
  total: number;
  done: number;
  currentPage: string | null;
  pageConvsDone?: number;
  addedMessages: number;
  okPages: number;
  errorPages: Array<{ page: string; error: string; pageId?: string }>;
  completedPageIds?: string[];
  /** Ngày VN đang quét (YYYY-MM-DD). Null/undefined = quét toàn bộ. */
  scanDate?: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  jobId?: string | null;
}

/** Bắt đầu / tiếp tục quét. force=true bỏ qua tiến độ cũ. date=YYYY-MM-DD chỉ quét tin trong ngày đó. */
export async function startCskhBackfill(
  scope: "empty" | "all" = "all",
  options?: { force?: boolean; date?: string },
): Promise<CskhBackfillStatus> {
  const { data } = await apiClient.post<CskhBackfillStatus>(
    "/cskh/inbox/backfill",
    {
      scope,
      force: options?.force === true,
      date: options?.date || undefined,
    },
  );
  return data;
}

/** Tạm dừng quét — lưu tiến độ kênh đã quét vào DB. */
export async function pauseCskhBackfill(): Promise<{
  paused: boolean;
  message?: string;
}> {
  const { data } = await apiClient.post<{ paused: boolean; message?: string }>(
    "/cskh/inbox/backfill/pause",
  );
  return data;
}

/** Hủy toàn bộ quét — dừng ngay, xóa hàng đợi Redis. */
export async function cancelCskhBackfill(): Promise<{
  cancelled: number;
  queueCleared: number;
  message: string;
}> {
  const { data } = await apiClient.post<{
    cancelled: number;
    queueCleared: number;
    message: string;
  }>("/cskh/inbox/backfill/cancel");
  return data;
}

/** Lấy tiến độ quét đầy đủ để hiển thị thanh tiến trình. */
export async function fetchCskhBackfillStatus(): Promise<CskhBackfillStatus> {
  const { data } = await apiClient.get<CskhBackfillStatus>(
    "/cskh/inbox/backfill",
  );
  return data;
}

export async function linkAuditInbox(
  auditId: string,
): Promise<CskhInboxConversation> {
  const { data } = await apiClient.post<CskhInboxConversation>(
    "/cskh/inbox/link-audit",
    {
      auditId,
    },
  );
  return data;
}

export async function fetchInboxAuditHint(
  conversationId: string,
): Promise<CskhAuditRow | null> {
  const { data } = await apiClient.get<CskhAuditRow | null>(
    `/cskh/inbox/conversations/${conversationId}/audit-hint`,
  );
  return data;
}

export type AssistantChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

export type AssistantSource = { title?: string; snippet?: string };

export type AssistantChatResponse = {
  reply: string;
  blocked: boolean;
  blockReason?: string | null;
  sources?: AssistantSource[];
  scope?: string;
};

export type AssistantChatMode = "inbox_copilot" | "knowledge_lookup";

export async function chatInternalAssistant(payload: {
  message: string;
  mode?: AssistantChatMode;
  history?: AssistantChatHistoryItem[];
  conversationContext?: {
    conversationId?: string;
    customerName?: string | null;
    platform?: string;
    pageName?: string | null;
    fromAd?: boolean;
    labels?: string[];
    recentMessages?: { sender: string; text: string }[];
  };
}): Promise<AssistantChatResponse> {
  const { data } = await apiClient.post<AssistantChatResponse>(
    "/ai/assistant/chat",
    payload,
    {
      timeout: 95_000,
    },
  );
  return data;
}

// sendInboxMessageMedia: gửi tin nhắn media
export async function sendInboxMessageMedia(
  conversationId: string,
  file: File,
  text?: string,
): Promise<CskhInboxMessage> {
  const form = new FormData();
  form.append("file", file, file.name);
  if (text?.trim()) form.append("text", text.trim());

  const { data } = await apiClient.post<CskhInboxMessage>(
    `/cskh/inbox/conversations/${conversationId}/send-media`,
    form,
    {
      timeout: 120_000,
      transformRequest: [
        (body, headers) => {
          if (body instanceof FormData) {
            delete headers["Content-Type"];
          }
          return body;
        },
      ],
    },
  );
  return data;
}

/**
 * fetchIgCommentMedia là hàm lấy danh sách media Instagram.
 * @param pageId ID của kênh Instagram.
 * @param sync Nếu true, sẽ đồng bộ thông tin media từ Graph API.
 * @returns Danh sách media Instagram.
 */
export async function fetchIgCommentMedia(
  pageId: string,
  sync?: boolean,
): Promise<CskhIgMedia[]> {
  const { data } = await apiClient.get<CskhIgMedia[]>(
    "/cskh/instagram/comments/media",
    { params: { pageId, sync: sync ? "1" : undefined } },
  );
  return data;
}

/**
 * fetchIgComments là hàm lấy danh sách comment Instagram.
 * @param pageId ID của kênh Instagram.
 * @param mediaId ID của media Instagram.
 * @returns Danh sách comment Instagram.
 */
export async function fetchIgComments(
  pageId: string,
  mediaId: string,
): Promise<CskhIgComment[]> {
  const { data } = await apiClient.get<CskhIgComment[]>(
    "/cskh/instagram/comments",
    { params: { pageId, mediaId } },
  );
  return data;
}

/**
 * syncIgCommentsFromGraph là hàm đồng bộ thông tin comment từ Graph API.
 * @param pageId ID của kênh Instagram.
 * @param mediaId ID của media Instagram.
 * @returns Số lượng comment đã đồng bộ.
 */
export async function syncIgPageComments(pageId: string): Promise<{
  ok: boolean;
  postCount: number;
  threadTouches: number;
}> {
  const { data } = await apiClient.post<{
    ok: boolean;
    postCount: number;
    threadTouches: number;
  }>("/cskh/instagram/comments/sync", {}, { params: { pageId } });
  return data;
}

export async function syncIgCommentsFromGraph(
  pageId: string,
  mediaId: string,
): Promise<{ synced: number }> {
  const { data } = await apiClient.post<{ synced: number }>(
    "/cskh/instagram/comments/sync",
    {},
    { params: { pageId, mediaId } },
  );
  return data;
}

/**
 * replyIgComment là hàm trả lời comment Instagram.
 * @param pageId ID của kênh Instagram.
 * @param igCommentId ID của comment Instagram.
 * @param message Nội dung trả lời.
 * @returns Kết quả trả lời comment.
 */
export async function replyIgComment(
  pageId: string,
  igCommentId: string,
  message: string,
  conversationId?: string,
): Promise<{ ok: boolean; replyId: string | null }> {
  const { data } = await apiClient.post<{
    ok: boolean;
    replyId: string | null;
  }>(
    `/cskh/instagram/comments/${encodeURIComponent(igCommentId)}/reply`,
    { message },
    { params: { pageId, conversationId } },
  );
  return data;
}

/**
 * hideIgComment là hàm ẩn comment Instagram.
 * @param pageId ID của kênh Instagram.
 * @param igCommentId ID của comment Instagram.
 * @returns Kết quả ẩn comment.
 */
export async function hideIgComment(
  pageId: string,
  igCommentId: string,
): Promise<{ ok: boolean }> {
  const { data } = await apiClient.post<{ ok: boolean }>(
    `/cskh/instagram/comments/${encodeURIComponent(igCommentId)}/hide`,
    {},
    { params: { pageId } },
  );
  return data;
}

/**
 * syncFbComments là hàm đồng bộ thông tin bình luận từ Facebook.
 */
export async function syncFbComments(pageId: string) {
  const { data } = await apiClient.post<{
    ok: boolean;
    postCount: number;
    threadTouches: number;
  }>("/cskh/facebook/comments/sync", {}, { params: { pageId } });
  return data;
}

/**
 * replyFbComment là hàm trả lời bình luận Facebook.
 */
export async function replyFbComment(
  pageId: string,
  fbCommentId: string,
  message: string,
  conversationId?: string,
) {
  const { data } = await apiClient.post<{
    ok: boolean;
    replyId: string | null;
  }>(
    `/cskh/facebook/comments/${encodeURIComponent(fbCommentId)}/reply`,
    { message },
    { params: { pageId, conversationId } },
  );
  return data;
}

/**
 * hideFbComment là hàm ẩn bình luận Facebook.
 */
export async function hideFbComment(pageId: string, fbCommentId: string) {
  const { data } = await apiClient.post<{ ok: boolean }>(
    `/cskh/facebook/comments/${encodeURIComponent(fbCommentId)}/hide`,
    {},
    { params: { pageId } },
  );
  return data;
}

export interface MediaFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  folderId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  thumbUrl: string;
  createdAt: string;
}

/**
 * fetchMediaFolders là hàm lấy danh sách thư mục media.
 */
export async function fetchMediaFolders(): Promise<MediaFolder[]> {
  const { data } = await apiClient.get<MediaFolder[]>(
    "/cskh/media-library/folders",
  );
  return data;
}

/**
 * createMediaFolder là hàm tạo thư mục media.
 */
export async function createMediaFolder(name: string): Promise<MediaFolder> {
  const { data } = await apiClient.post<MediaFolder>(
    "/cskh/media-library/folders",
    {
      name,
    },
  );
  return data;
}

/**
 * deleteMediaFolder là hàm xóa thư mục media.
 */
export async function deleteMediaFolder(folderId: string): Promise<void> {
  await apiClient.delete(`/cskh/media-library/folders/${folderId}`);
}

/**
 * fetchMediaAssets là hàm lấy danh sách tài sản media.
 */
export async function fetchMediaAssets(
  folderId?: string,
): Promise<MediaAsset[]> {
  const { data } = await apiClient.get<MediaAsset[]>(
    "/cskh/media-library/assets",
    {
      params: folderId ? { folderId } : undefined,
    },
  );
  return data;
}

/**
 * uploadMediaAssets là hàm tải lên tài sản media.
 */
export async function uploadMediaAssets(
  folderId: string,
  files: File[],
): Promise<MediaAsset[]> {
  const form = new FormData();
  for (const file of files) form.append("files", file, file.name);
  const { data } = await apiClient.post<MediaAsset[]>(
    `/cskh/media-library/folders/${folderId}/assets`,
    form,
    {
      timeout: 120_000,
      transformRequest: [
        (body, headers) => {
          if (body instanceof FormData) delete headers["Content-Type"];
          return body;
        },
      ],
    },
  );
  return data;
}

/**
 * deleteMediaAsset là hàm xóa tài sản media.
 */
export async function deleteMediaAsset(assetId: string): Promise<void> {
  await apiClient.delete(`/cskh/media-library/assets/${assetId}`);
}

/** getCskhTikTokOAuthStartUrl là hàm để lấy URL đăng nhập cho TikTok Advertiser */
export function getCskhTikTokOAuthStartUrl(returnUrl?: string): string {
  backupAuthForOAuth();
  const base = getApiBaseUrl();
  const ret =
    returnUrl ||
    (typeof window !== "undefined" ? window.location.href.split("#")[0] : "");
  return `${base}/oauth/tiktok/start?returnUrl=${encodeURIComponent(ret)}`;
}

/**
 * setInboxPotentialLead là hàm để đánh dấu là lead tiềm năng.
 */
export async function setInboxPotentialLead(
  conversationId: string,
  marked: boolean,
): Promise<{
  id: string;
  isPotentialLead: boolean;
  potentialLeadAt: string | null;
}> {
  const { data } = await apiClient.post<{
    id: string;
    isPotentialLead: boolean;
    potentialLeadAt: string | null;
  }>(
    `/cskh/inbox/conversations/${encodeURIComponent(conversationId)}/potential-lead`,
    {
      marked,
    },
  );
  return data;
}
