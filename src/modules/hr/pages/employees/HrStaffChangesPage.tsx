import { useMemo, useState } from "react";
import { Button, DatePicker, Segmented, Table } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import type { Dayjs } from "dayjs";
import { FileSpreadsheet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import Card from "@/components/ui/card/Card";
import dayjs from "@/config/dayjs";
import { exportForm } from "@/modules/accountings/pages/regulated-forms/shared";
import { getJson } from "@/modules/accountings/services/request";

const TYPES = ["HIRE", "TRANSFER", "DISMISSAL"] as const;
type ChangeType = (typeof TYPES)[number];

interface StaffChange {
  type: ChangeType;
  date: string;
  employeeId: number;
  employeeNumber: string;
  employeeName: string;
  departmentName?: string | null;
  positionName?: string | null;
  rate: number;
}

interface SummaryRow {
  key: string;
  name: string;
  isTotal?: boolean;
  cells: Record<ChangeType | "total", { count: number; rate: number }>;
}

interface ListRow {
  key: string;
  name: string;
  count?: number;
  change?: StaffChange;
  children?: ListRow[];
}

const tally = (rows: StaffChange[]) => ({ count: rows.length, rate: rows.reduce((sum, x) => sum + x.rate, 0) });
const summaryRow = (key: string, name: string, rows: StaffChange[], isTotal?: boolean): SummaryRow => ({
  key,
  name,
  isTotal,
  cells: {
    HIRE: tally(rows.filter((x) => x.type === "HIRE")),
    TRANSFER: tally(rows.filter((x) => x.type === "TRANSFER")),
    DISMISSAL: tally(rows.filter((x) => x.type === "DISMISSAL")),
    total: tally(rows),
  },
});

/** 1C «Свод по кадровым изменениям» and its list: who was hired, transferred and dismissed, by department. */
export default function HrStaffChangesPage() {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs]>(() => [dayjs().startOf("year"), dayjs()]);
  const [view, setView] = useState<"summary" | "list">("summary");
  const params = { from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") };
  const query = useQuery({
    queryKey: ["hr", "staff-changes", params],
    queryFn: () => getJson<StaffChange[]>("hr/roster/changes", params),
  });

  const departments = useMemo(() => {
    const groups = new Map<string, StaffChange[]>();
    for (const row of query.data ?? []) {
      const name = row.departmentName ?? t("hr.roster.noDepartment");
      groups.set(name, [...(groups.get(name) ?? []), row]);
    }
    return [...groups];
  }, [query.data, t]);

  const typeName = (type: ChangeType) => t(`payroll.enums.hrOrderType.${type}`);
  const summary = departments.length
    ? [...departments.map(([name, rows]) => summaryRow(name, name, rows)), summaryRow("total", t("payroll.debt.total"), query.data ?? [], true)]
    : [];
  const list: ListRow[] = departments.map(([department, rows]) => ({
    key: department,
    name: department,
    count: rows.length,
    children: TYPES.filter((type) => rows.some((x) => x.type === type)).map((type) => {
      const changes = rows.filter((x) => x.type === type);
      return {
        key: `${department}-${type}`,
        name: typeName(type),
        count: changes.length,
        children: changes.map((change, index) => ({
          key: `${department}-${type}-${change.employeeId}-${index}`,
          name: change.employeeName,
          change,
        })),
      };
    }),
  }));

  const exportXlsx = () => {
    const title = t("hr.changes.title");
    const period = `${range[0].format("DD.MM.YYYY")} — ${range[1].format("DD.MM.YYYY")}`;
    if (view === "summary")
      exportForm(
        `kadr-ozgarishlari-${params.from}-${params.to}.xlsx`,
        [title, period],
        [t("hr.changes.department"), ...[...TYPES.map(typeName), t("payroll.debt.total")].flatMap((x) => [`${x}: ${t("hr.changes.count")}`, `${x}: ${t("hr.roster.rate")}`])],
        summary.map((x) => [x.name, ...[...TYPES, "total" as const].flatMap((type) => [x.cells[type].count, x.cells[type].rate])]),
      );
    else
      exportForm(
        `kadr-ozgarishlari-royxati-${params.from}-${params.to}.xlsx`,
        [title, period],
        [t("hr.changes.department"), t("hr.changes.event"), t("hr.changes.date"), t("hr.roster.number"), t("payroll.fields.employee"), t("hr.roster.position"), t("hr.roster.rate")],
        (query.data ?? []).map((x) => [x.departmentName ?? "", typeName(x.type), dayjs(x.date).format("DD.MM.YYYY"), x.employeeNumber, x.employeeName, x.positionName ?? "", x.rate]),
      );
  };

  const summaryColumns: TableColumnsType<SummaryRow> = [
    { title: t("hr.changes.department"), dataIndex: "name" },
    ...[...TYPES, "total" as const].map((type) => ({
      title: type === "total" ? t("payroll.debt.total") : typeName(type),
      key: type,
      children: [
        { title: t("hr.changes.count"), key: `${type}-count`, width: 90, align: "right" as const, render: (_: unknown, x: SummaryRow) => x.cells[type].count || "" },
        { title: t("hr.roster.rate"), key: `${type}-rate`, width: 90, align: "right" as const, render: (_: unknown, x: SummaryRow) => x.cells[type].rate || "" },
      ],
    })),
  ];
  const listColumns: TableColumnsType<ListRow> = [
    {
      title: t("hr.changes.department"),
      dataIndex: "name",
      render: (name: string, x) =>
        x.change ? (
          <Link className="text-primary hover:underline" to={`/main/hr/employees/${x.change.employeeId}`}>{name}</Link>
        ) : (
          <b>{name} — {x.count}</b>
        ),
    },
    { title: t("hr.changes.date"), key: "date", width: 120, render: (_, x) => x.change && dayjs(x.change.date).format("DD.MM.YYYY") },
    { title: t("hr.roster.number"), key: "number", width: 130, render: (_, x) => x.change?.employeeNumber },
    { title: t("hr.roster.position"), key: "position", render: (_, x) => x.change?.positionName },
    { title: t("hr.roster.rate"), key: "rate", width: 90, align: "right", render: (_, x) => x.change?.rate },
  ];

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-3 border border-border p-3">
        <DatePicker.RangePicker format="DD.MM.YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0], value[1]])} />
        <Segmented<"summary" | "list"> value={view} onChange={setView}
          options={[{ value: "summary", label: t("hr.changes.summary") }, { value: "list", label: t("hr.changes.list") }]} />
        <Button className="ml-auto" icon={<FileSpreadsheet className="size-4" />} disabled={!query.data?.length} onClick={exportXlsx}>Excel</Button>
      </Card>
      <Card className="overflow-hidden border border-border">
        {view === "summary" ? (
          <Table<SummaryRow> rowKey="key" size="small" bordered loading={query.isFetching} columns={summaryColumns} dataSource={summary}
            pagination={false} scroll={{ x: 1000, y: "calc(100vh - 320px)" }} locale={{ emptyText: t("hr.changes.empty") }}
            rowClassName={(x) => (x.isTotal ? "bg-surface-secondary font-semibold" : "")} />
        ) : (
          <Table<ListRow> key={`${params.from}-${params.to}-${query.dataUpdatedAt}`} rowKey="key" size="small" bordered loading={query.isFetching}
            columns={listColumns} dataSource={list} pagination={false} expandable={{ defaultExpandAllRows: true }}
            scroll={{ x: 900, y: "calc(100vh - 280px)" }} locale={{ emptyText: t("hr.changes.empty") }}
            rowClassName={(x) => (x.change ? "" : "bg-surface-secondary")} />
        )}
      </Card>
    </div>
  );
}
