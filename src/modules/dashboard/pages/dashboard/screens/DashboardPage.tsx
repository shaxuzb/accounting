import { useState } from "react";
import { Alert, Button, Segmented, Skeleton } from "antd";
import { CalendarDays } from "lucide-react";
import { useTranslation } from "react-i18next";
import DashboardHeader from "../../../components/DashboardHeader";
import CashSummaryWidget from "../../../components/CashSummaryWidget";
import ElectronicDocumentsWidget from "../../../components/ElectronicDocumentsWidget";
import ReceivablesPayablesWidget from "../../../components/ReceivablesPayablesWidget";
import RelationshipsWidget from "../../../components/RelationshipsWidget";
import TaxSummaryWidget from "../../../components/TaxSummaryWidget";
import TaxBenefitsWidget from "../../../components/TaxBenefitsWidget";
import OrganizationHealthWidget from "../../../components/OrganizationHealthWidget";
import AslBelgiWidget from "../../../components/AslBelgiWidget";
import DashboardSection from "../../../components/DashboardSection";
import TaskCalendarList from "../../../components/TaskCalendarList";
import LowStockAlert from "../../../components/LowStockAlert";
import CeoDashboard from "../../../ceo/CeoDashboard";
import { useDashboard } from "../../../hooks/useDashboard";

type View = "ceo" | "accountant";
const VIEW_KEY = "dashboard-view";

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "accountant" ? "accountant" : "ceo";
  } catch {
    return "ceo";
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Dashboard loading" role="status">
      {["header", "cash", "health", "documents"].map((key) => (
        <div
          key={key}
          className="rounded-2xl border border-border bg-(--theme-bg-card) p-5"
        >
          <Skeleton active paragraph={{ rows: key === "cash" ? 5 : 2 }} />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const { data, error, isLoading, isFetching, refetch, filters, setFilters } =
    useDashboard();
  const [view, setView] = useState<View>(readView);

  const changeView = (next: View) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // the choice is only a convenience
    }
  };

  return (
    <div className="w-full min-w-0 pb-8">
      <DashboardHeader
        filters={filters}
        onFiltersChange={setFilters}
        onRefresh={() => void refetch()}
        isFetching={isFetching}
      />

      <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-(--theme-bg-card) px-5 py-4 shadow-(--theme-shadow)">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-heading">{t("dashboard.ceo.title")}</h1>
          <p className="text-sm text-(--theme-text-secondary)">{t("dashboard.ceo.subtitle")}</p>
        </div>
        <Segmented<View>
          size="large"
          value={view}
          onChange={changeView}
          options={[
            { value: "ceo", label: t("dashboard.ceo.viewCeo") },
            { value: "accountant", label: t("dashboard.ceo.viewAccountant") },
          ]}
        />
      </section>

      {view === "ceo" ? (
        <CeoDashboard filters={filters} overview={data} />
      ) : (
        <>
          {isLoading && !data ? <DashboardSkeleton /> : null}

          {error && !data ? (
            <Alert
              type="error"
              showIcon
              message={t("dashboard.loadError")}
              description={t("dashboard.loadErrorDescription")}
              action={
                <Button size="small" onClick={() => void refetch()}>
                  {t("common.reload")}
                </Button>
              }
            />
          ) : null}

          {data ? (
            <div className="space-y-5">
              <LowStockAlert />
              <OrganizationHealthWidget />
              <AslBelgiWidget />
              <TaxSummaryWidget summary={data.tax} />
              <TaxBenefitsWidget />
              <CashSummaryWidget summary={data.cash} />
              <RelationshipsWidget summary={data.relationships} />
              <ReceivablesPayablesWidget
                receivables={data.receivables}
                payables={data.payables}
              />
              <ElectronicDocumentsWidget
                summary={data.electronicDocuments}
                relationships={data.relationships}
              />
              <DashboardSection
                title={t("dashboard.tasks.title")}
                description={t("dashboard.tasks.description")}
                icon={<CalendarDays className="size-5" />}
              >
                <TaskCalendarList summary={data.tasks} />
              </DashboardSection>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
