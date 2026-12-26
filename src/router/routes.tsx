import { lazy, Suspense, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import PageLoader from "@/components/PageLoader";

const DashboardPage = lazy(() => import("@/pages/Dashboard/DashboardPage"));
const ConversationsPage = lazy(() => import("@/pages/Conversations/ConversationsPage"));
const AIInsightPage = lazy(() => import("@/pages/AIInsight/AIInsightPage"));
const QualityPage = lazy(() => import("@/pages/Quality/QualityPage"));
const EmployeesPage = lazy(() => import("@/pages/Employees/EmployeesPage"));
const CustomersPage = lazy(() => import("@/pages/Customers/CustomersPage"));
const RevenuePage = lazy(() => import("@/pages/Revenue/RevenuePage"));
const ProductsPage = lazy(() => import("@/pages/Products/ProductsPage"));
const SettingsPage = lazy(() => import("@/pages/Settings/SettingsPage"));

function lazyPage(element: ReactNode, label?: string) {
  return <Suspense fallback={<PageLoader label={label} />}>{element}</Suspense>;
}

export const routes = [
  { path: "/", element: lazyPage(<DashboardPage />, "Đang tải tổng quan...") },
  { path: "/conversations", element: lazyPage(<ConversationsPage />) },
  { path: "/ai-insight", element: lazyPage(<AIInsightPage />) },
  { path: "/quality", element: lazyPage(<QualityPage />) },
  { path: "/employees", element: lazyPage(<EmployeesPage />) },
  { path: "/customers", element: lazyPage(<CustomersPage />) },
  { path: "/revenue", element: lazyPage(<RevenuePage />) },
  { path: "/pages", element: <Navigate to="/revenue" replace /> },
  { path: "/products", element: lazyPage(<ProductsPage />) },
  { path: "/settings", element: lazyPage(<SettingsPage />) },
];
