import { Empty, Select, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { BarController, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip } from "chart.js";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { Chart } from "react-chartjs-2";
import { useTranslation } from "react-i18next";
import { numberSpacing } from "@/utils/utils";
import type { AccountPeriods } from "../account-analysis/api";
import type { AnalyticBalance, ChessSheet, SubkontoAnalysis, SubkontoTurnovers } from "./api";

ChartJS.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);

const money = (value: number | null | undefined) => (value ? numberSpacing(value, undefined, true) : "");

const amount = (value: number | null | undefined, strong?: boolean) => (
  <span className={`whitespace-nowrap tabular-nums ${strong ? "font-semibold" : ""} ${value && value < 0 ? "text-error" : ""}`}>{money(value)}</span>
);

/** An amount that opens the entries behind it (1C «расшифровка»). */
export function DrillAmount({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" data-row-open className="cursor-pointer hover:text-brand-text hover:underline" onClick={onClick}>
      {children}
    </button>
  );
}

/** 1C «Анализ субконто»: every value with its balances, opened to the accounts it stands on. */
export function SubkontoAnalysisTable({
  data,
  balanceColumns,
  onOpenCard,
}: {
  data?: SubkontoAnalysis;
  balanceColumns: <T extends object>(get: (row: T) => AnalyticBalance) => ColumnsType<T>;
  onOpenCard: (entityId: number, accountId: number | null) => void;
}) {
  const { t } = useTranslation();
  type Row = { key: string; label: string; balance: AnalyticBalance; entityId: number | null; accountId: number | null; children?: Row[] };
  const rows: Row[] = (data?.rows ?? []).map((row) => ({
    key: String(row.entityId),
    label: row.name,
    balance: row.balance,
    entityId: row.entityId,
    accountId: null,
    children: row.accounts.map((a) => ({
      key: `${row.entityId}-${a.accountId}`,
      label: `${a.accountNumber} ${a.accountName}`,
      balance: a.balance,
      entityId: row.entityId,
      accountId: a.accountId,
    })),
  }));
  const total = data?.total;
  return (
    <Table<Row>
      size="small"
      bordered
      pagination={{ defaultPageSize: 50, showSizeChanger: true, pageSizeOptions: [50, 100, 500], showTotal: (count) => `${t("app.analyticReports.total")}: ${count}` }}
      columns={[
        {
          title: data?.subkontoTypeName ?? "",
          dataIndex: "label",
          fixed: "left",
          width: 340,
          render: (label: string, row) =>
            row.entityId ? (
              <a className={row.accountId ? "" : "font-semibold"} onClick={() => onOpenCard(row.entityId!, row.accountId)}>
                {label}
              </a>
            ) : (
              <span className={row.accountId ? "" : "font-semibold"}>{label}</span>
            ),
        },
        ...balanceColumns<Row>((row) => row.balance),
      ]}
      dataSource={rows}
      scroll={{ x: "max-content" }}
      summary={() =>
        total && (
          <Table.Summary.Row className="bg-primary-bg">
            <Table.Summary.Cell index={0}>
              <span className="font-semibold">{t("app.analyticReports.total")}</span>
            </Table.Summary.Cell>
            {[total.openingDebit, total.openingCredit, total.debit, total.credit, total.closingDebit, total.closingCredit].map((value, index) => (
              <Table.Summary.Cell key={index} index={index + 1} align="right">
                {amount(value, true)}
              </Table.Summary.Cell>
            ))}
          </Table.Summary.Row>
        )
      }
    />
  );
}

/** 1C «Обороты между субконто»: a value, the values it moved with and the accounts between them. */
export function SubkontoTurnoversTable({ data }: { data?: SubkontoTurnovers }) {
  const { t } = useTranslation();
  type Row = { key: string; level: number; label: string; debit: number; credit: number; children?: Row[] };
  const rows: Row[] = (data?.rows ?? []).map((row) => ({
    key: String(row.entityId),
    level: 0,
    label: row.name,
    debit: row.debit,
    credit: row.credit,
    children: row.correspondents.map((c) => ({
      key: `${row.entityId}|${c.entityId}`,
      level: 1,
      label: c.name,
      debit: c.debit,
      credit: c.credit,
      children: c.accounts.map((a) => ({
        key: `${row.entityId}|${c.entityId}|${a.accountNumber}|${a.correspondentNumber}`,
        level: 2,
        label: `${a.accountNumber} — ${a.correspondentNumber}`,
        debit: a.debit,
        credit: a.credit,
      })),
    })),
  }));
  return (
    <Table<Row>
      // opened when the data is there: the first level stays open
      key={`${data?.dateFrom}-${data?.dateTo}-${data?.subkontoTypeName}-${data?.correspondentSubkontoTypeName}`}
      size="small"
      bordered
      pagination={{ defaultPageSize: 50, showSizeChanger: true, hideOnSinglePage: true }}
      expandable={{ defaultExpandedRowKeys: rows.length <= 20 ? rows.map((row) => row.key) : [] }}
      columns={[
        {
          title: data ? `${data.subkontoTypeName} / ${data.correspondentSubkontoTypeName}` : "",
          dataIndex: "label",
          render: (label: string, row) => <span className={row.level === 0 ? "font-semibold" : row.level === 2 ? "text-secondary-text" : ""}>{label}</span>,
        },
        { title: t("app.analyticReports.debit"), width: 180, align: "right", render: (_, row) => amount(row.debit, row.level === 0) },
        { title: t("app.analyticReports.credit"), width: 180, align: "right", render: (_, row) => amount(row.credit, row.level === 0) },
      ]}
      dataSource={rows}
      summary={() =>
        data && (
          <Table.Summary.Row className="bg-primary-bg">
            <Table.Summary.Cell index={0}>
              <span className="font-semibold">{t("app.analyticReports.total")}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={1} align="right">{amount(data.debit, true)}</Table.Summary.Cell>
            <Table.Summary.Cell index={2} align="right">{amount(data.credit, true)}</Table.Summary.Cell>
          </Table.Summary.Row>
        )
      }
    />
  );
}

/** 1C «Сводные проводки»: the turnover of every debit — credit pair. */
export function SummaryEntriesTable({ data, onOpen }: { data?: ChessSheet; onOpen: (debit: string, credit: string) => void }) {
  const { t } = useTranslation();
  const debitNames = new Map((data?.debitAccounts ?? []).map((x) => [x.number, x.name]));
  const creditNames = new Map((data?.creditAccounts ?? []).map((x) => [x.number, x.name]));
  return (
    <Table<ChessSheet["cells"][number]>
      size="small"
      bordered
      pagination={false}
      rowKey={(row) => `${row.debit}-${row.credit}`}
      columns={[
        { title: t("app.analyticReports.debitAccount"), dataIndex: "debit", width: 100, sorter: (a, b) => a.debit.localeCompare(b.debit) },
        { title: t("app.analyticReports.accountName"), render: (_, row) => debitNames.get(row.debit) },
        { title: t("app.analyticReports.creditAccount"), dataIndex: "credit", width: 100, sorter: (a, b) => a.credit.localeCompare(b.credit) },
        { title: t("app.analyticReports.accountName"), render: (_, row) => creditNames.get(row.credit) },
        { title: t("app.analyticReports.amount"), width: 190, align: "right", sorter: (a, b) => a.amount - b.amount, render: (_, row) => <DrillAmount onClick={() => onOpen(row.debit, row.credit)}>{amount(row.amount)}</DrillAmount> },
      ]}
      dataSource={data?.cells ?? []}
      summary={() =>
        data && (
          <Table.Summary.Row className="bg-primary-bg">
            <Table.Summary.Cell index={0} colSpan={4}>
              <span className="font-semibold">{t("app.analyticReports.total")}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={4} align="right">{amount(data.total, true)}</Table.Summary.Cell>
          </Table.Summary.Row>
        )
      }
    />
  );
}

export type DiagramMetric = "turnover" | "opening" | "closing";

/** The points of the diagram: the months of the period, or the days with a movement. */
export const diagramPoints = (data: AccountPeriods | undefined, byDay: boolean) =>
  byDay
    ? (data?.days ?? []).map((x) => ({ label: dayjs(x.date).format("DD.MM.YYYY"), balance: x.balance }))
    : (data?.months ?? []).map((x) => ({ label: dayjs(new Date(x.year, x.month - 1, 1)).format("MM.YYYY"), balance: x.balance }));

/** 1C «Диаграмма»: an account's turnovers or balance over the period. */
export function AccountDiagram({
  data,
  byDay,
  metric,
  onMetric,
}: {
  data?: AccountPeriods;
  byDay: boolean;
  metric: DiagramMetric;
  onMetric: (metric: DiagramMetric) => void;
}) {
  const { t } = useTranslation();
  const points = diagramPoints(data, byDay);
  const bar = (label: string, values: number[], color: string) => ({ type: "bar" as const, label, data: values, backgroundColor: color, borderRadius: 3, maxBarThickness: 42 });
  const datasets =
    metric === "turnover"
      ? [
          bar(t("app.analyticReports.debit"), points.map((x) => x.balance.debit), "#34c77b"),
          bar(t("app.analyticReports.credit"), points.map((x) => x.balance.credit), "#f0a23b"),
        ]
      : [
          {
            type: "line" as const,
            label: t(`app.analyticReports.${metric}`),
            // a balance below zero stands on the credit
            data: points.map((x) => (metric === "opening" ? x.balance.openingDebit - x.balance.openingCredit : x.balance.closingDebit - x.balance.closingCredit)),
            borderColor: "#1d4ed8",
            backgroundColor: "#1d4ed8",
            borderWidth: 2,
            pointRadius: 3,
          },
        ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">
          {data?.accountNumber} {data?.accountName}
        </span>
        <Select<DiagramMetric>
          className="w-60"
          value={metric}
          onChange={onMetric}
          options={(["turnover", "opening", "closing"] as const).map((value) => ({ value, label: t(`app.analyticReports.${value}`) }))}
        />
      </div>
      {points.length === 0 ? (
        <Empty />
      ) : (
        <div className="h-96">
          <Chart
            type="bar"
            data={{ labels: points.map((x) => x.label), datasets }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              interaction: { mode: "index", intersect: false },
              plugins: {
                legend: { display: metric === "turnover", position: "top", align: "start", labels: { boxWidth: 10, boxHeight: 10 } },
                tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ${money(Number(item.raw)) || "0"}` } },
              },
              scales: {
                x: { grid: { display: false } },
                y: { grid: { color: "rgba(148,163,184,0.2)" }, ticks: { callback: (value) => Number(value).toLocaleString("ru-RU") } },
              },
            }}
          />
        </div>
      )}
    </div>
  );
}
