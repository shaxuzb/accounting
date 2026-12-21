import { useMemo, useState } from "react";
import { Input, Segmented, Table, Tabs, DatePicker } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { FA_REPORT_TABS } from "@/app/navigation/pageTabs";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import SelectCustom from "@/components/fields/SelectCustom";
import { getJson } from "@/modules/accountings/services/request";
import { selectListEndpoints } from "@/shared/constants/selectLists";

interface StatementRow {
  assetId: number;
  assetKindId: number;
  inventoryNumber: string;
  name: string;
  departmentName?: string | null;
  initialCost: number;
  depreciableCost: number;
  depreciationMethod?: string | null;
  usefulLifeMonths?: number | null;
  costStart: number;
  depreciationStart: number;
  costIncrease: number;
  depreciationForPeriod: number;
  costDecrease: number;
  depreciationDecrease: number;
  costEnd: number;
  depreciationEnd: number;
  residualValue: number;
}

interface BookRow {
  assetId: number;
  assetKindId: number;
  inventoryNumber: string;
  name: string;
  acceptedOn?: string | null;
  acceptanceDocument?: string | null;
  departmentName?: string | null;
  responsibleName?: string | null;
  initialCost: number;
  usefulLifeMonths?: number | null;
  depreciationMethod?: string | null;
  accumulatedDepreciation: number;
  residualValue: number;
  disposedOn?: string | null;
  disposalDocument?: string | null;
  statusName: string;
}

/** a line of the statement: an asset, or a department's / the report's sums */
type StatementLine = StatementRow & { key: string; total?: boolean };

type Tab = "statement" | "book";

const money = (value?: number | null) =>
  value ? value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
const date = (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "");

const statementSums = [
  "initialCost", "depreciableCost", "costStart", "depreciationStart", "costIncrease", "depreciationForPeriod",
  "costDecrease", "costEnd", "depreciationEnd", "residualValue",
] as const;

/** 1C «Ведомость амортизации ОС» and «Инвентарная книга ОС» (ОС-6б): the asset register as the ledger holds it. */
export default function FaReportsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "book" ? "book" : "statement";
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("year"), dayjs().endOf("month")]);
  const [kind, setKind] = useState<number>(searchParams.get("assetKindId") === "2" ? 2 : 1);
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const params = {
    dateFrom: range[0].format("YYYY-MM-DD"),
    dateTo: range[1].format("YYYY-MM-DD"),
    assetKindId: kind,
    departmentId,
    search: search || undefined,
  };
  const statement = useQuery({
    queryKey: ["fa-report-statement", params],
    queryFn: () => getJson<StatementRow[]>("fa/reports/depreciation-statement", params),
    enabled: tab === "statement",
  });
  const book = useQuery({
    queryKey: ["fa-report-book", params],
    queryFn: () => getJson<BookRow[]>("fa/reports/inventory-book", params),
    enabled: tab === "book",
  });

  const assetLink = (row: { assetId: number; name: string }) => (
    <Link className="text-primary hover:underline" to={`/main/fa/assets/${row.assetId}`}>{row.name}</Link>
  );

  const statementRows = useMemo(() => {
    const rows = statement.data ?? [];
    if (rows.length === 0) return [];
    const sumRow = (key: string, name: string, of: StatementRow[]): StatementLine => {
      const line = { assetId: 0, assetKindId: kind, inventoryNumber: "", name, key, total: true } as StatementLine;
      for (const field of statementSums) (line as unknown as Record<string, number>)[field] = of.reduce((s, r) => s + r[field], 0);
      return line;
    };
    // 1C's layout: the department's line with its sums, its assets under it
    const byDepartment = new Map<string, StatementRow[]>();
    for (const row of rows) {
      const name = row.departmentName ?? "";
      byDepartment.set(name, [...(byDepartment.get(name) ?? []), row]);
    }
    return [
      ...[...byDepartment].flatMap(([name, of]) => [
        sumRow(`dep-${name}`, name || t("faReports.noDepartment"), of),
        ...of.map((r): StatementLine => ({ ...r, key: String(r.assetId) })),
      ]),
      sumRow("total", t("faReports.total"), rows),
    ];
  }, [statement.data, kind, t]);

  const num = (key: keyof StatementRow, title: string, width = 140) => ({
    title, dataIndex: key, width, align: "right" as const, render: (v: number) => money(v),
  });
  const statementColumns: TableColumnsType<StatementLine> = [
    { title: t("faReports.inventoryNumber"), dataIndex: "inventoryNumber", width: 110, fixed: "left" },
    {
      title: t("faReports.asset"), dataIndex: "name", width: 260, fixed: "left", ellipsis: true,
      render: (_: string, row) => (row.total ? <b>{row.name}</b> : assetLink(row)),
    },
    { title: t("faReports.method"), dataIndex: "depreciationMethod", width: 160, ellipsis: true },
    { title: t("faReports.usefulLife"), dataIndex: "usefulLifeMonths", width: 90, align: "right" },
    num("initialCost", t("faReports.initialCost")),
    num("depreciableCost", t("faReports.depreciableCost")),
    num("costStart", t("faReports.costStart")),
    num("depreciationStart", t("faReports.depreciationStart")),
    num("costIncrease", t("faReports.costIncrease")),
    num("depreciationForPeriod", t("faReports.depreciationForPeriod")),
    num("costDecrease", t("faReports.costDecrease")),
    num("costEnd", t("faReports.costEnd")),
    num("depreciationEnd", t("faReports.depreciationEnd")),
    num("residualValue", t("faReports.residualValue")),
  ];

  const bookColumns: TableColumnsType<BookRow> = [
    { title: "№", width: 50, align: "center", render: (_: unknown, __: BookRow, index: number) => index + 1 },
    { title: t("faReports.asset"), dataIndex: "name", width: 240, ellipsis: true, render: (_: string, row) => assetLink(row) },
    { title: t("faReports.inventoryNumber"), dataIndex: "inventoryNumber", width: 110 },
    {
      title: t("faReports.received"),
      children: [
        { title: t("faReports.document"), dataIndex: "acceptanceDocument", width: 220, ellipsis: true },
        { title: t("faReports.acceptedOn"), dataIndex: "acceptedOn", width: 100, render: date },
        { title: t("faReports.department"), dataIndex: "departmentName", width: 150, ellipsis: true },
        { title: t("faReports.responsible"), dataIndex: "responsibleName", width: 150, ellipsis: true },
        { title: t("faReports.initialCost"), dataIndex: "initialCost", width: 140, align: "right", render: money },
        { title: t("faReports.usefulLife"), dataIndex: "usefulLifeMonths", width: 90, align: "right" },
        { title: t("faReports.accumulatedDepreciation"), dataIndex: "accumulatedDepreciation", width: 140, align: "right", render: money },
        { title: t("faReports.residualValue"), dataIndex: "residualValue", width: 140, align: "right", render: money },
      ],
    },
    {
      title: t("faReports.disposed"),
      children: [
        { title: t("faReports.document"), dataIndex: "disposalDocument", width: 220, ellipsis: true },
        { title: t("faReports.disposedOn"), dataIndex: "disposedOn", width: 100, render: date },
      ],
    },
  ];

  return (
    <div className="space-y-3">
      <Tabs activeKey={tab} onChange={(key) => setSearchParams((prev) => { prev.set("tab", key); return prev; })}
        items={[
          ...FA_REPORT_TABS.map((key) => ({ key, label: t(`faReports.${key}`) })),
        ]} />
      <Card className="flex flex-wrap items-end gap-3 border border-border p-3">
        <DatePicker.RangePicker format="DD.MM.YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0], value[1]])} />
        <Segmented value={kind} onChange={(value) => setKind(Number(value))}
          options={[{ value: 1, label: t("faReports.fixed") }, { value: 2, label: t("faReports.intangible") }]} />
        <div className="w-56">
          <SelectCustom label="" placeholder="faReports.allDepartments" path={selectListEndpoints.departmentsSelectList} marginBottom="mb-0!" clearable value={departmentId}
            onChange={(value) => setDepartmentId((value as number | null) ?? null)} />
        </div>
        <Input.Search allowClear className="w-64" placeholder={t("faReports.search")} onSearch={setSearch} />
      </Card>
      <Card className="overflow-hidden border border-border">
        {tab === "statement" ? (
          <Table rowKey="key" size="small" bordered loading={statement.isFetching} columns={statementColumns}
            dataSource={statementRows} pagination={false} scroll={{ x: 2090, y: "calc(100vh - 320px)" }} tableLayout="fixed"
            rowClassName={(row) => (row.total ? "bg-surface-secondary font-semibold" : "")}
            locale={{ emptyText: t("faReports.empty") }} />
        ) : (
          <Table rowKey="assetId" size="small" bordered loading={book.isFetching} columns={bookColumns}
            dataSource={book.data ?? []} pagination={false} scroll={{ x: 2050, y: "calc(100vh - 340px)" }} tableLayout="fixed"
            locale={{ emptyText: t("faReports.empty") }} />
        )}
      </Card>
    </div>
  );
}
