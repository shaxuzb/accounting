import { lazy, Suspense, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Alert, Button, Empty, Table } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import DateRangeFilter from "@/components/ui/filters/DateRangeFilter";
import ListToolbar from "@/components/ui/filters/ListToolbar";
import SelectFilter from "@/components/ui/filters/SelectFilter";
import { getJson } from "@/modules/accountings/services/request";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { formatDate, numberSpacing } from "@/utils/utils";
import { reportManualEndpoints } from "../constants/endpoints";
import type { OperationalReportKey } from "../constants/permissions";
import ReportExportButton from "./ReportExportButton";
import ReportSummaryBar from "./ReportSummaryBar";

const CounterpartyCardModal = lazy(
  () => import("@/modules/settings/pages/counterparty/screens/CounterpartyCardModal"),
);

interface TurnoverDocument {
  documentTypeId: number;
  documentTypeName: string;
  documentId: number;
  docNumber: string;
  docDate: string;
  increase: number;
  decrease: number;
}

interface TurnoverRow {
  counterpartyId: number;
  counterpartyName: string;
  opening: number;
  increase: number;
  decrease: number;
  closing: number;
  advance: number;
  lastDate?: string | null;
  documents: TurnoverDocument[];
}

interface TurnoverReport {
  opening: number;
  increase: number;
  decrease: number;
  closing: number;
  advance: number;
  debt: number;
  rows: TurnoverRow[];
}

interface CounterpartyBalanceReportProps {
  report: Extract<OperationalReportKey, "receivable" | "payable">;
  exportPermission: string;
  /** The closing debt's column title. */
  balanceLabelKey: string;
  advanceLabelKey: string;
  /** Which accounts the figures come from, said on the page. */
  scopeNoteKey: string;
}

const money = (value: number) => (
  <span className="whitespace-nowrap tabular-nums">{numberSpacing(value, undefined, true)}</span>
);

/**
 * 1C «Задолженность покупателей» / «Задолженность поставщикам»: each counterparty's debt at the
 * start of the period, what it grew and fell by and the debt at the end, from the ledger — the
 * same figures as the trial balance and the dashboard. The advances stand in their own column.
 */
export default function CounterpartyBalanceReport({
  report,
  exportPermission,
  balanceLabelKey,
  advanceLabelKey,
  scopeNoteKey,
}: CounterpartyBalanceReportProps) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [card, setCard] = useState<number | null>(null);

  const params = useMemo(
    () =>
      Object.fromEntries(
        (["dateFrom", "dateTo", "counterpartyId"] as const)
          .map((key) => [key, searchParams.get(key)] as const)
          .filter((entry): entry is readonly ["dateFrom" | "dateTo" | "counterpartyId", string] => Boolean(entry[1])),
      ),
    [searchParams],
  );
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["reports", "debt-turnover", report, params],
    queryFn: () => getJson<TurnoverReport>(`/reports/${report}/turnover`, params),
  });
  const rows = data?.rows ?? [];

  const columns: TableColumnsType<TurnoverRow> = [
    {
      dataIndex: "counterpartyName",
      title: t("reports.fields.counterparty"),
      sorter: (a, b) => a.counterpartyName.localeCompare(b.counterpartyName),
      render: (name: string, row) =>
        row.counterpartyId === 0 ? (
          <span className="text-amber-600 dark:text-amber-400">{name}</span>
        ) : (
          <button type="button" className="text-left text-brand hover:underline" onClick={() => setCard(row.counterpartyId)}>
            {name}
          </button>
        ),
    },
    { dataIndex: "opening", title: t("reports.fields.openingDebt"), align: "right", sorter: (a, b) => a.opening - b.opening, render: money },
    { dataIndex: "increase", title: t("reports.fields.debtIncrease"), align: "right", sorter: (a, b) => a.increase - b.increase, render: money },
    { dataIndex: "decrease", title: t("reports.fields.debtDecrease"), align: "right", sorter: (a, b) => a.decrease - b.decrease, render: money },
    {
      dataIndex: "closing",
      title: t(balanceLabelKey),
      align: "right",
      sorter: (a, b) => a.closing - b.closing,
      render: (value: number) => (
        <span className={`font-semibold ${value < 0 ? "text-emerald-600 dark:text-emerald-400" : ""}`}>{money(value)}</span>
      ),
    },
    { dataIndex: "advance", title: t(advanceLabelKey), align: "right", sorter: (a, b) => a.advance - b.advance, render: money },
    {
      dataIndex: "lastDate",
      title: t("reports.fields.lastOperation"),
      render: (value?: string | null) => (value ? formatDate(value, "DD.MM.YYYY") : "—"),
    },
  ];

  const documentColumns: TableColumnsType<TurnoverDocument> = [
    { dataIndex: "docDate", title: t("reports.fields.docDate"), width: 110, render: (value) => formatDate(value, "DD.MM.YYYY") },
    {
      key: "document",
      title: t("reports.aging.document"),
      render: (_, row) => {
        const text = row.docNumber ? `${row.documentTypeName} № ${row.docNumber}` : row.documentTypeName;
        const path = documentRoute(row.documentTypeId, row.documentId);
        return path ? <Link to={path} className="text-brand hover:underline">{text}</Link> : text;
      },
    },
    { dataIndex: "increase", title: t("reports.fields.debtIncrease"), width: 170, align: "right", render: money },
    { dataIndex: "decrease", title: t("reports.fields.debtDecrease"), width: 170, align: "right", render: money },
  ];

  return (
    <div className="w-full">
      <ListToolbar
        filters={
          <>
            <SelectFilter
              paramKey="counterpartyId"
              placeholder="reports.fields.counterparty"
              path={reportManualEndpoints.counterparties}
              search
              width={240}
            />
            <DateRangeFilter placeholderKeys={["reports.fields.dateFrom", "reports.fields.dateTo"]} />
          </>
        }
        actions={
          <ReportExportButton report={report} permission={exportPermission} params={params} disabled={rows.length === 0} />
        }
        refreshing={isFetching}
        onRefresh={() => void refetch()}
      />

      <ReportSummaryBar
        items={[
          { labelKey: "reports.summary.totalDebt", value: data?.debt ?? 0 },
          { labelKey: "reports.fields.openingDebt", value: data?.opening ?? 0 },
          { labelKey: "reports.fields.debtIncrease", value: data?.increase ?? 0 },
          { labelKey: "reports.fields.debtDecrease", value: data?.decrease ?? 0 },
          { labelKey: balanceLabelKey, value: data?.closing ?? 0 },
          { labelKey: advanceLabelKey, value: data?.advance ?? 0 },
        ]}
        scopeNote={t(scopeNoteKey)}
      />

      <Card className="overflow-hidden border border-border">
        {isError && (
          <Alert
            showIcon
            type="error"
            className="m-3"
            message={t("reports.messages.loadError")}
            action={
              <Button size="small" onClick={() => void refetch()}>
                {t("reports.actions.retry")}
              </Button>
            }
          />
        )}
        <Table<TurnoverRow>
          size="small"
          loading={isFetching}
          columns={columns}
          dataSource={rows}
          rowKey="counterpartyId"
          locale={{
            emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("reports.messages.empty")} />,
          }}
          expandable={{
            rowExpandable: (row) => row.documents.length > 0,
            expandedRowRender: (row) => (
              // the parent table is as wide as its content: the inner one must not stretch with it
              <div className="max-w-[860px]">
                <Table<TurnoverDocument>
                  size="small"
                  columns={documentColumns}
                  dataSource={row.documents}
                  rowKey={(item) => `${item.documentTypeId}-${item.documentId}`}
                  pagination={{ pageSize: 10, size: "small", hideOnSinglePage: true, showSizeChanger: false }}
                />
              </div>
            ),
          }}
          pagination={{ defaultPageSize: 50, showSizeChanger: true, pageSizeOptions: [20, 50, 100, 500] }}
          scroll={{ x: "max-content", y: "calc(100vh - 360px)" }}
        />
      </Card>
      {card !== null && (
        <Suspense fallback={null}>
          <CounterpartyCardModal open id={card} onClose={() => setCard(null)} />
        </Suspense>
      )}
    </div>
  );
}
