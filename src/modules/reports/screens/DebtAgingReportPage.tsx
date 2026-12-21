import { useState } from "react";
import { DatePicker, Segmented, Select, Table, Tag, Typography } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import { getJson } from "@/modules/accountings/services/request";
import { numberSpacing } from "@/utils/utils";

// 1C «Настройка интервалов»: the last day of each interval, the user's own choice is kept
const defaultIntervals = ["7", "15", "30", "60", "90"];
const intervalsKey = "reports.aging.intervals";
const isDays = (value: string) => /^\d{1,4}$/.test(value) && Number(value) > 0 && Number(value) <= 3650;
const inOrder = (values: string[]) =>
  [...new Set(values.map((x) => x.trim()).filter(isDays).map(Number))].sort((a, b) => a - b).slice(0, 10).map(String);
const savedIntervals = () => {
  const saved = inOrder((localStorage.getItem(intervalsKey) ?? "").split(","));
  return saved.length ? saved : defaultIntervals;
};

interface OverdueChange {
  counterpartyId: number;
  counterpartyName: string;
  overdue: number;
  monthStart: number;
  yearStart: number;
}

interface AgingDocument {
  contractId?: number | null;
  contractNumber?: string | null;
  documentTypeId: number;
  documentTypeName: string;
  documentId: number;
  docNumber: string;
  docDate: string;
  dueDate?: string | null;
  amount: number;
  ageDays: number;
  overdueDays?: number | null;
  bucket: string;
}

interface AgingCounterparty {
  counterpartyId: number;
  counterpartyName: string;
  amount: number;
  overdue: number;
  buckets: Record<string, number>;
  documents: AgingDocument[];
}

interface AgingReport {
  asOf: string;
  total: number;
  overdue: number;
  buckets: Record<string, number>;
  intervals: string[];
  counterparties: AgingCounterparty[];
  overdueChanges: OverdueChange[];
}

const money = (value?: number | null) => numberSpacing(Number(value ?? 0), undefined, true);
const day = (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "—");

/**
 * 1C «Задолженность покупателей (поставщикам) по срокам долга»: the debts still open, each at
 * the date of the document it arose on, by age, with what is past the contract's payment term.
 */
export default function DebtAgingReportPage({ side }: { side: "receivable" | "payable" }) {
  const { t } = useTranslation();
  const [date, setDate] = useState(dayjs());
  const [intervals, setIntervals] = useState(savedIntervals);
  const [view, setView] = useState<"aging" | "overdue">("aging");
  const asOf = date.format("YYYY-MM-DD");
  const { data, isFetching } = useQuery({
    queryKey: ["reports", "aging", side, asOf, intervals.join(",")],
    queryFn: () =>
      getJson<AgingReport>(`/reports/${side}/aging`, { date: asOf, intervals: intervals.join(","), compareOverdue: true }),
  });
  const bucketNames = data?.intervals ?? [];

  const changeIntervals = (values: string[]) => {
    const next = inOrder(values);
    const chosen = next.length ? next : defaultIntervals;
    localStorage.setItem(intervalsKey, chosen.join(","));
    setIntervals(chosen);
  };

  const bucketColumns = bucketNames.map((bucket) => ({
    key: bucket,
    title: t("reports.aging.days", { range: bucket }),
    width: 132,
    align: "right" as const,
    render: (_: unknown, row: AgingCounterparty) => <span className="whitespace-nowrap">{money(row.buckets[bucket])}</span>,
  }));

  const columns: TableColumnsType<AgingCounterparty> = [
    { dataIndex: "counterpartyName", title: t("reports.aging.counterparty"), ellipsis: true },
    {
      dataIndex: "amount",
      title: t("reports.aging.debt"),
      width: 140,
      align: "right",
      render: (value: number) => <b>{money(value)}</b>,
    },
    {
      dataIndex: "overdue",
      title: t("reports.aging.overdue"),
      width: 140,
      align: "right",
      render: (value: number) =>
        value > 0 ? <span className="text-red-600 dark:text-red-400">{money(value)}</span> : money(0),
    },
    ...bucketColumns,
  ];

  const documentColumns: TableColumnsType<AgingDocument> = [
    {
      key: "document",
      title: t("reports.aging.document"),
      render: (_, row) => (row.docNumber ? `${row.documentTypeName} №${row.docNumber}` : row.documentTypeName),
    },
    { dataIndex: "contractNumber", title: t("reports.aging.contract"), width: 140, render: (value) => value || "—" },
    { dataIndex: "docDate", title: t("reports.aging.docDate"), width: 120, render: day },
    {
      dataIndex: "dueDate",
      title: t("reports.aging.dueDate"),
      width: 120,
      render: (value?: string | null) => (value ? day(value) : t("reports.aging.noTerm")),
    },
    { dataIndex: "ageDays", title: t("reports.aging.ageDays"), width: 100, align: "right" },
    {
      dataIndex: "overdueDays",
      title: t("reports.aging.overdueDays"),
      width: 120,
      align: "right",
      render: (value?: number | null) => (value ? <Tag color="red">{value}</Tag> : "—"),
    },
    { dataIndex: "amount", title: t("reports.aging.debt"), width: 150, align: "right", render: money },
  ];

  const change = (from: "monthStart" | "yearStart") => (_: unknown, row: OverdueChange) => {
    const value = row.overdue - row[from];
    if (!value) return "—";
    // a grown overdue debt is bad news on either side
    return (
      <span className={value > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}>
        {value > 0 ? "+" : ""}
        {money(value)}
      </span>
    );
  };
  const amountColumn = { width: 150, align: "right" as const };
  const overdueColumns: TableColumnsType<OverdueChange> = [
    { dataIndex: "counterpartyName", title: t("reports.aging.counterparty"), ellipsis: true },
    { dataIndex: "overdue", title: t("reports.aging.overdueOn", { date: day(asOf) }), ...amountColumn, render: (value: number) => <b>{money(value)}</b> },
    { dataIndex: "monthStart", title: t("reports.aging.overdueOn", { date: day(date.startOf("month").toISOString()) }), ...amountColumn, render: money },
    { dataIndex: "yearStart", title: t("reports.aging.overdueOn", { date: day(date.startOf("year").toISOString()) }), ...amountColumn, render: money },
    { key: "sinceMonth", title: t("reports.aging.sinceMonth"), ...amountColumn, render: change("monthStart") },
    { key: "sinceYear", title: t("reports.aging.sinceYear"), ...amountColumn, render: change("yearStart") },
  ];
  const overdueTotal = (data?.overdueChanges ?? []).reduce<OverdueChange>(
    (sum, row) => ({
      ...sum,
      overdue: sum.overdue + row.overdue,
      monthStart: sum.monthStart + row.monthStart,
      yearStart: sum.yearStart + row.yearStart,
    }),
    { counterpartyId: 0, counterpartyName: "", overdue: 0, monthStart: 0, yearStart: 0 },
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Typography.Title level={4} className="!mb-1 !text-text">
            {t(side === "receivable" ? "reports.pages.receivableAging" : "reports.pages.payableAging")}
          </Typography.Title>
          <p className="text-sm text-secondary-text">{t("reports.aging.hint")}</p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <Segmented
            value={view}
            onChange={(value) => setView(value as "aging" | "overdue")}
            options={[
              { value: "aging", label: t("reports.aging.byAge") },
              { value: "overdue", label: t("reports.aging.overdue") },
            ]}
          />
          <div>
            <div className="mb-1 text-sm text-secondary-text">{t("reports.aging.intervals")}</div>
            <Select mode="tags" className="min-w-60" value={intervals} onChange={changeIntervals} tokenSeparators={[",", " "]} open={false} suffixIcon={null} />
          </div>
          <div>
            <div className="mb-1 text-sm text-secondary-text">{t("reports.aging.asOf")}</div>
            <DatePicker value={date} format="DD.MM.YYYY" allowClear={false} onChange={(value) => value && setDate(value)} />
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-8">
        <Card className="border border-border p-3">
          <div className="text-xs text-secondary-text">{t("reports.aging.debt")}</div>
          <div className="text-lg font-semibold">{money(data?.total)}</div>
        </Card>
        <Card className="border border-border p-3">
          <div className="text-xs text-secondary-text">{t("reports.aging.overdue")}</div>
          <div className="text-lg font-semibold text-red-600 dark:text-red-400">{money(data?.overdue)}</div>
        </Card>
        {bucketNames.map((bucket) => (
          <Card key={bucket} className="border border-border p-3">
            <div className="text-xs text-secondary-text">{t("reports.aging.days", { range: bucket })}</div>
            <div className="text-lg font-semibold">{money(data?.buckets?.[bucket])}</div>
          </Card>
        ))}
      </div>

      {/* clip, not hidden: a hidden box would keep the sticky titles from staying in view */}
      <Card className="overflow-clip border border-border">
        {view === "overdue" && (
          <Table<OverdueChange>
            rowKey="counterpartyId"
            size="middle"
            loading={isFetching}
            columns={overdueColumns}
            dataSource={data?.overdueChanges ?? []}
            pagination={false}
            tableLayout="fixed"
            scroll={{ x: 5 * 150 + 180 }}
            sticky={{ offsetHeader: 0 }}
            locale={{ emptyText: t("reports.aging.empty") }}
            summary={() => (
              <Table.Summary.Row className="font-semibold">
                <Table.Summary.Cell index={0}>{t("reports.aging.total")}</Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">{money(overdueTotal.overdue)}</Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">{money(overdueTotal.monthStart)}</Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">{money(overdueTotal.yearStart)}</Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">{change("monthStart")(null, overdueTotal)}</Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">{change("yearStart")(null, overdueTotal)}</Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
        )}
        {view === "aging" && <Table<AgingCounterparty>
          rowKey="counterpartyId"
          size="middle"
          loading={isFetching}
          columns={columns}
          dataSource={data?.counterparties ?? []}
          pagination={false}
          tableLayout="fixed"
          scroll={{ x: 48 + 2 * 140 + bucketNames.length * 122 + 160 }}
            sticky={{ offsetHeader: 0 }}
          locale={{ emptyText: t("reports.aging.empty") }}
          expandable={{
            expandedRowRender: (row) => (
              <Table<AgingDocument>
                rowKey={(item) => `${item.documentTypeId}-${item.documentId}-${item.contractId ?? 0}-${item.documentTypeName}-${item.docDate}-${item.amount}`}
                size="small"
                pagination={false}
                columns={documentColumns}
                dataSource={row.documents}
              />
            ),
          }}
        />}
      </Card>
    </div>
  );
}
