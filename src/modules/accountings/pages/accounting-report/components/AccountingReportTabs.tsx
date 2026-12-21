import ScrollTabs from "@/shared/components/ScrollTabs";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { accountingReportTabs as tabs } from "@/app/navigation/pageTabs";

/** The first report the user may open: the reports' menu item opens it. */
export function FirstAllowedReport() {
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions);
  const first = ["balance-sheet", ...tabs.map((tab) => tab.key)]
    .map((key) => tabs.find((tab) => tab.key === key)!)
    .find((tab) => !permissions || permissions.includes(tab.permission));
  return <Navigate to={first?.key ?? "balance-sheet"} replace />;
}

export default function AccountingReportTabs() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions);
  const visible = permissions ? tabs.filter((tab) => permissions.includes(tab.permission)) : tabs;
  const activeKey =
    tabs.find((tab) => location.pathname.endsWith(`/${tab.key}`))?.key ??
    tabs[0].key;
  const reportsPath = location.pathname.replace(/\/[^/]+\/?$/, "");

  // more reports than fit a narrow screen: the row scrolls, the chosen one comes to its middle
  return (
    <ScrollTabs
      activeKey={activeKey}
      onChange={(key) => navigate(`${reportsPath}/${key}`)}
      items={visible.map((tab) => ({
        key: tab.key,
        label: t(tab.labelKey),
      }))}
    />
  );
}
