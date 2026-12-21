import { useState } from "react";
import { Button, Checkbox, DatePicker, Table, Tabs } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import type { Dayjs } from "dayjs";
import { FileSpreadsheet } from "lucide-react";
import { PAYROLL_SUMMARY_TABS as TABS, useTabParam } from "@/app/navigation/pageTabs";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import Card from "@/components/ui/card/Card";
import dayjs from "@/config/dayjs";
import { exportForm } from "@/modules/accountings/pages/regulated-forms/shared";
import { getJson } from "@/modules/accountings/services/request";

type Tab = (typeof TABS)[number];

interface PayrollSummary {
  rows: { section: string; name: string; departmentName?: string | null; amount: number; days: number; hours: number }[];
  balances: { departmentName?: string | null; opening: number; closing: number }[];
  postings: { debitNumber: string; debitName: string; debitAnalytic?: string | null; creditNumber: string; creditName: string; amount: number }[];
  costs: { departmentName?: string | null; accountNumber?: string | null; accountName?: string | null; pay: number; employerTax: number }[];
  writs: { year: number; month: number; employeeId: number; employeeName: string; name: string; base: number; rate?: number | null; amount: number }[];
}

interface Line {
  key: string;
  name: string;
  to?: string;
  bold?: boolean;
  values: Record<string, number | undefined>;
  children?: Line[];
}

const money = (value?: number) =>
  value ? value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
const quantity = (value?: number) => (value ? value.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) : "");
const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0);
const groupBy = <T,>(rows: T[], key: (row: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return [...groups];
};
const flatten = (lines: Line[], depth = 0): { line: Line; depth: number }[] =>
  lines.flatMap((line) => [{ line, depth }, ...flatten(line.children ?? [], depth + 1)]);

/**
 * 1C's payroll reports of a period on one page: «Свод начислений и удержаний», «Отражение зарплаты в регл. учете»,
 * «Анализ расходов на оплату труда» and «Исполнительные листы».
 */
export default function PayrollSummaryPage() {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs]>(() => [dayjs().startOf("month"), dayjs().endOf("month")]);
  const [tab, setTab] = useState<Tab>("summary");
  useTabParam(TABS, (key) => setTab(key as Tab));
  const [byDepartment, setByDepartment] = useState(false);
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const query = useQuery({
    queryKey: ["payroll", "reports", "summary", params],
    queryFn: () => getJson<PayrollSummary>("payroll/reports/summary", params),
  });
  const data = query.data;
  const k = (key: string) => t(`payroll.summary.${key}`);
  const total = t("payroll.debt.total");
  const noDepartment = t("hr.roster.noDepartment");

  /** The five sections of 1C's summary, the employer's taxes apart (the pay is not cut by them). */
  const sectionsOf = (prefix: string, rows: PayrollSummary["rows"], balances: PayrollSummary["balances"]): Line[] => {
    const section = (code: string, title: string): Line => {
      const own = rows.filter((x) => x.section === code);
      return {
        key: `${prefix}${code}`,
        name: title,
        bold: true,
        values: { amount: sum(own, (x) => x.amount), days: sum(own, (x) => x.days), hours: sum(own, (x) => x.hours) },
        children: own.length
          ? groupBy(own, (x) => x.name).map(([name, items]) => ({
              key: `${prefix}${code}-${name}`,
              name: code === "PAID" ? k(`source.${name}`) : name,
              values: { amount: sum(items, (x) => x.amount), days: sum(items, (x) => x.days), hours: sum(items, (x) => x.hours) },
            }))
          : undefined,
      };
    };
    return [
      { key: `${prefix}opening`, name: k("opening"), bold: true, values: { amount: sum(balances, (x) => x.opening) } },
      section("ACCRUED", k("accrued")),
      section("WITHHELD", k("withheld")),
      section("PAID", k("paid")),
      { key: `${prefix}closing`, name: k("closing"), bold: true, values: { amount: sum(balances, (x) => x.closing) } },
      section("EMPLOYER", k("employer")),
    ];
  };

  const summaryLines = (): Line[] => {
    if (!data || (data.rows.length === 0 && data.balances.length === 0)) return [];
    const whole = sectionsOf("", data.rows, data.balances);
    if (!byDepartment) return whole;
    const names = [...new Set([...data.rows, ...data.balances].map((x) => x.departmentName ?? ""))].sort();
    return [
      ...names.map((name) => ({
        key: `d-${name}`,
        name: name || noDepartment,
        bold: true,
        values: {},
        children: sectionsOf(`d-${name}-`, data.rows.filter((x) => (x.departmentName ?? "") === name), data.balances.filter((x) => (x.departmentName ?? "") === name)),
      })),
      { key: "total", name: total, bold: true, values: {}, children: whole },
    ];
  };

  const creditAccounts = [...new Map((data?.postings ?? []).map((x) => [x.creditNumber, x.creditName]))].sort(([a], [b]) => a.localeCompare(b));
  const creditValues = (rows: PayrollSummary["postings"]) => ({
    ...Object.fromEntries(creditAccounts.map(([number]) => [number, sum(rows.filter((x) => x.creditNumber === number), (x) => x.amount)])),
    total: sum(rows, (x) => x.amount),
  });
  const costValues = (rows: PayrollSummary["costs"]) => {
    const pay = sum(rows, (x) => x.pay);
    const employerTax = sum(rows, (x) => x.employerTax);
    return { pay, employerTax, total: pay + employerTax };
  };

  const views: Record<Tab, { title: string; columns: { key: string; title: string; format: (value?: number) => string }[]; lines: Line[] }> = {
    summary: {
      title: k("item"),
      columns: [
        { key: "amount", title: k("amount"), format: money },
        { key: "days", title: k("days"), format: quantity },
        { key: "hours", title: k("hours"), format: quantity },
      ],
      lines: summaryLines(),
    },
    postings: {
      title: k("debit"),
      columns: [
        ...creditAccounts.map(([number, name]) => ({ key: number, title: `${k("credit")} ${number} ${name}`, format: money })),
        { key: "total", title: total, format: money },
      ],
      lines: data?.postings.length
        ? [
            ...groupBy(data.postings, (x) => `${x.debitNumber} ${x.debitName}`).map(([name, rows]) => ({
              key: name,
              name,
              bold: true,
              values: creditValues(rows),
              children: rows.some((x) => x.debitAnalytic)
                ? groupBy(rows, (x) => x.debitAnalytic ?? "—").map(([analytic, items]) => ({ key: `${name}-${analytic}`, name: analytic, values: creditValues(items) }))
                : undefined,
            })),
            { key: "total", name: total, bold: true, values: creditValues(data.postings) },
          ]
        : [],
    },
    costs: {
      title: k("departmentAccount"),
      columns: [
        { key: "pay", title: k("pay"), format: money },
        { key: "employerTax", title: k("employerTax"), format: money },
        { key: "total", title: k("totalCost"), format: money },
      ],
      lines: data?.costs.length
        ? [
            ...groupBy(data.costs, (x) => x.departmentName ?? noDepartment).map(([name, rows]) => ({
              key: name,
              name,
              bold: true,
              values: costValues(rows),
              children: rows.map((x) => ({ key: `${name}-${x.accountNumber}`, name: `${x.accountNumber ?? "—"} ${x.accountName ?? ""}`.trim(), values: costValues([x]) })),
            })),
            { key: "total", name: total, bold: true, values: costValues(data.costs) },
          ]
        : [],
    },
    writs: {
      title: k("monthEmployee"),
      columns: [
        { key: "base", title: k("base"), format: money },
        { key: "rate", title: "%", format: quantity },
        { key: "amount", title: k("writAmount"), format: money },
      ],
      lines: data?.writs.length
        ? [
            ...groupBy(data.writs, (x) => `${t(`payroll.months.${x.month}`)} ${x.year}`).map(([month, rows]) => ({
              key: month,
              name: month,
              bold: true,
              values: { amount: sum(rows, (x) => x.amount) },
              children: rows.map((x, index) => ({
                key: `${month}-${x.employeeId}-${index}`,
                name: `${x.employeeName} · ${x.name}`,
                to: `/main/hr/employees/${x.employeeId}`,
                values: { base: x.base, rate: x.rate ?? undefined, amount: x.amount },
              })),
            })),
            { key: "total", name: total, bold: true, values: { amount: sum(data.writs, (x) => x.amount) } },
          ]
        : [],
    },
  };
  const view = views[tab];
  const columns: TableColumnsType<Line> = [
    {
      title: view.title,
      dataIndex: "name",
      width: 380,
      render: (name: string, line) =>
        line.to ? <Link className="text-primary hover:underline" to={line.to}>{name}</Link> : line.bold ? <b>{name}</b> : name,
    },
    ...view.columns.map((column) => ({
      title: column.title,
      key: column.key,
      width: 170,
      align: "right" as const,
      render: (_: unknown, line: Line) => (line.bold ? <b>{column.format(line.values[column.key])}</b> : column.format(line.values[column.key])),
    })),
  ];

  const exportXlsx = () =>
    exportForm(
      `ish-haqi-${tab}-${params.from}-${params.to}.xlsx`,
      [k(`tabs.${tab}`), `${range[0].format("DD.MM.YYYY")} — ${range[1].format("DD.MM.YYYY")}`],
      [view.title, ...view.columns.map((x) => x.title)],
      flatten(view.lines).map(({ line, depth }) => ["   ".repeat(depth) + line.name, ...view.columns.map((x) => line.values[x.key] ?? "")]),
    );

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3 border border-border p-3">
        <DatePicker.RangePicker picker="month" format="MMMM YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0].startOf("month"), value[1].endOf("month")])} />
        {tab === "summary" && (
          <Checkbox checked={byDepartment} onChange={(event) => setByDepartment(event.target.checked)}>{k("byDepartment")}</Checkbox>
        )}
        <Button className="ml-auto" icon={<FileSpreadsheet className="size-4" />} disabled={view.lines.length === 0} onClick={exportXlsx}>Excel</Button>
      </Card>
      <Card className="overflow-hidden border border-border px-3 pb-3">
        <Tabs activeKey={tab} onChange={(key) => setTab(key as Tab)} items={TABS.map((key) => ({ key, label: k(`tabs.${key}`) }))} />
        <Table<Line> key={`${tab}-${byDepartment}-${params.from}-${params.to}-${query.dataUpdatedAt}`} rowKey="key" size="small" bordered
          loading={query.isFetching} columns={columns} dataSource={view.lines} pagination={false} expandable={{ defaultExpandAllRows: true }}
          scroll={{ x: 380 + view.columns.length * 170, y: "calc(100vh - 340px)" }}
          rowClassName={(line) => (line.bold ? "bg-surface-secondary" : "")} locale={{ emptyText: k("empty") }} />
      </Card>
    </div>
  );
}
