import { useMemo, useState } from "react";
import { DatePicker, Input, Table } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import { getJson } from "@/modules/accountings/services/request";

interface DebtRow {
  periodYear: number;
  periodMonth: number;
  employeeId: number;
  employeeNumber?: string | null;
  employeeName: string;
  openingAmount: number;
  accruedAmount: number;
  paidAmount: number;
  closingAmount: number;
}

const sums = ["openingAmount", "accruedAmount", "paidAmount", "closingAmount"] as const;
type Line = Pick<DebtRow, (typeof sums)[number]> & {
  key: string;
  name: string;
  employeeId?: number;
  level: "month" | "employee" | "total";
  children?: Line[];
};

const money = (value: number) =>
  value ? value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
const sumOf = (rows: DebtRow[]) =>
  Object.fromEntries(sums.map((field) => [field, rows.reduce((s, r) => s + r[field], 0)])) as Pick<DebtRow, (typeof sums)[number]>;

/** 1C «Структура задолженности перед работниками»: what is owed by the month of the pay and the employee. */
export default function PayrollDebtReportPage() {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("month"), dayjs().endOf("month")]);
  const [search, setSearch] = useState("");
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const query = useQuery({
    queryKey: ["payroll", "reports", "debt", params],
    queryFn: () => getJson<DebtRow[]>("payroll/reports/debt-structure", params),
  });

  const lines = useMemo(() => {
    const text = search.trim().toLowerCase();
    const rows = (query.data ?? []).filter((r) => !text || `${r.employeeNumber ?? ""} ${r.employeeName}`.toLowerCase().includes(text));
    if (rows.length === 0) return [];
    const months = new Map<string, DebtRow[]>();
    for (const row of rows) {
      const key = `${String(row.periodMonth).padStart(2, "0")}.${row.periodYear}`;
      months.set(key, [...(months.get(key) ?? []), row]);
    }
    return [
      ...[...months].map(([month, of]): Line => ({
        ...sumOf(of), key: month, name: month, level: "month",
        children: of.map((r): Line => ({ ...r, key: `${month}-${r.employeeId}`, name: r.employeeName, level: "employee" })),
      })),
      { ...sumOf(rows), key: "total", name: t("payroll.debt.total"), level: "total" } as Line,
    ];
  }, [query.data, search, t]);

  const columns: TableColumnsType<Line> = [
    {
      title: t("payroll.fields.employee"), dataIndex: "name",
      render: (name: string, row) =>
        row.employeeId ? <Link className="text-primary hover:underline" to={`/main/hr/employees/${row.employeeId}`}>{name}</Link> : name,
    },
    ...sums.map((field) => ({
      title: t(`payroll.debt.${field}`), dataIndex: field, width: 180, align: "right" as const, render: money,
    })),
  ];

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3 border border-border p-3">
        <DatePicker.RangePicker format="DD.MM.YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0], value[1]])} />
        <Input.Search allowClear className="w-72!" placeholder={t("payroll.fields.employee")} onSearch={setSearch} />
      </Card>
      <Card className="overflow-hidden border border-border">
        {/* a new answer is a new table: every month opens on it, as 1C shows the report */}
        <Table<Line> key={`${params.from}-${params.to}-${search}-${query.dataUpdatedAt}`} rowKey="key" size="small" bordered loading={query.isFetching}
          columns={columns} dataSource={lines} pagination={false} expandable={{ defaultExpandAllRows: true }}
          scroll={{ x: 900, y: "calc(100vh - 280px)" }}
          rowClassName={(row) => (row.level === "employee" ? "" : "bg-surface-secondary font-semibold")}
          locale={{ emptyText: t("payroll.debt.empty") }} />
      </Card>
    </div>
  );
}
