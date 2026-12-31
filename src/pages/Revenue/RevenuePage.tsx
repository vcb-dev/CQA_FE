import { ChatCircleText, Storefront, UserList, UsersThree } from "@phosphor-icons/react";
import { useSearchParams } from "react-router-dom";
import { PageTabs, type PageTab } from "@/components/PageTabs";
import { RevenueReportView, type RevenueView } from "@/features/revenue/RevenueReportView";
import { usePermission } from "@/features/user-access/api";
import PagesPage from "@/pages/Pages/PagesPage";

type TabKey = RevenueView | "messages";

const REVENUE_TABS: PageTab<TabKey>[] = [
  { key: "channel", label: "Kênh", icon: <Storefront size={16} /> },
  { key: "team", label: "Team", icon: <UsersThree size={16} /> },
  { key: "employee", label: "Nhân viên", icon: <UserList size={16} /> },
];

const MESSAGES_TAB: PageTab<TabKey> = {
  key: "messages",
  label: "Tin nhắn & quảng cáo",
  icon: <ChatCircleText size={16} />,
};

export default function RevenuePage() {
  const [params, setParams] = useSearchParams();
  const canViewRevenue = usePermission("revenue.view");
  const canViewChannels = usePermission("channel.view");

  const tabs = [...(canViewRevenue ? REVENUE_TABS : []), ...(canViewChannels ? [MESSAGES_TAB] : [])];
  const active = (tabs.find((tab) => tab.key === params.get("tab")) ?? tabs[0])?.key;

  if (!active) return null;

  const onChange = (key: TabKey) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", key);
        return next;
      },
      { replace: true },
    );

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <PageTabs label="Xem doanh thu theo" tabs={tabs} active={active} onChange={onChange} />
      {active === "messages" ? (
        <div className="min-h-0 flex-1">
          <PagesPage />
        </div>
      ) : (
        <RevenueReportView view={active} />
      )}
    </div>
  );
}
