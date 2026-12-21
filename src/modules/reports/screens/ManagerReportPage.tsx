import { useState, type ReactNode } from "react";
import { Alert, Button, DatePicker, Empty, Segmented, Spin, Table, Tabs } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { FileSpreadsheet, RefreshCw } from "lucide-react";
import { Chart } from "react-chartjs-2";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import Card from "@/components/ui/card/Card";
import dayjs from "@/config/dayjs";
import { exportForm } from "@/modules/accountings/pages/regulated-forms/shared";
import { getJson } from "@/modules/accountings/services/request";
import { MANAGER_TABS as TABS, useTabParam } from "@/app/navigation/pageTabs";
import { usePersistedState, useScopedStorageKey } from "@/shared/persistence/usePersistedState";
import { numberSpacing } from "@/utils/utils";

ChartJS.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);

/** A period of more days than this has no view by day. */
const MAX_DAYS = 92;
type Tab = (typeof TABS)[number];
const INTERVALS = ["day", "month", "quarter", "year"] as const;
type Interval = (typeof INTERVALS)[number];

interface Series {
  code: string;
  name?: string | null;
  values: number[];
  total: number;
}
interface Comparison {
  code: string;
  current: number;
  previous: number;
  yearAgo?: number | null;
}
interface CashBalance {
  accountNumber: string;
  accountName: string;
  amount: number;
  places: { name?: string | null; amount: number }[];
}
interface ManagerReport {
  dateFrom: string;
  dateTo: string;
  interval: Interval;
  intervals: { from: string; to: string }[];
  sales: Series[];
  results: Series[];
  moneyIn: Series[];
  moneyOut: Series[];
  customerDebt: number[];
  supplierDebt: number[];
  cashBalances: CashBalance[];
  workingCapital: { code: string; start: number; end: number }[];
  operational: { date: string; compareDate: string; day: Comparison[]; month: Comparison[]; balances: Comparison[] };
}
interface State {
  tab: Tab;
  dateFrom: string;
  dateTo: string;
  interval: Interval;
}
interface Row {
  key: string;
  name: string;
  values: number[];
  total?: number;
  bold?: boolean;
}

const R = "reports.manager";
const ISO = "YYYY-MM-DD";
const COLORS = ["#2563eb", "#34c77b", "#f0a23b", "#8b5cf6", "#ef4444", "#14b8a6", "#64748b", "#ec4899", "#a3a635", "#0ea5e9"];
/** More lines than this make the stacked bars unreadable: the rest are one. */
const CHART_LINES = 7;
/** A grown figure is good news for these and bad news for the others. */
const GROWTH_IS_BAD = new Set(["customerDebt", "customerOverdue", "supplierDebt", "supplierOverdue"]);

const money = (value?: number | null) => numberSpacing(Number(value ?? 0), undefined, true);
const num = (value?: number | null) => <span className={`whitespace-nowrap tabular-nums ${Number(value) < 0 ? "text-red-600 dark:text-red-400" : ""}`}>{value ? money(value) : "—"}</span>;
const day = (value: string) => dayjs(value).format("DD.MM.YYYY");
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The change against an earlier figure, as 1C's «Изм.». */
function Change({ code, current, previous }: { code: string; current: number; previous?: number | null }) {
  if (!previous || current === previous) return <span>—</span>;
  const percent = ((current - previous) / Math.abs(previous)) * 100;
  const good = percent > 0 !== GROWTH_IS_BAD.has(code);
  return (
    <span className={`whitespace-nowrap tabular-nums ${good ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
      {percent > 0 ? "+" : "−"}
      {Math.abs(percent).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%
    </span>
  );
}

interface Dataset {
  type: "bar" | "line";
  label: string;
  data: number[];
  color: string;
}

function ReportChart({ labels, datasets, stacked }: { labels: string[]; datasets: Dataset[]; stacked?: boolean }) {
  const { t } = useTranslation();
  const mln = (value: number) => Math.round((value / 1e6) * 10) / 10;
  return (
    <div className="h-72">
      <Chart
        type="bar"
        data={{
          labels,
          datasets: datasets.map((x) => ({
            type: x.type,
            label: x.label,
            data: x.data.map(mln),
            backgroundColor: x.color,
            borderColor: x.color,
            ...(x.type === "line" ? { borderWidth: 2, pointRadius: 3, order: 1 } : { borderWidth: 0, borderRadius: 3, maxBarThickness: 48, order: 2 }),
          })),
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: datasets.length > 1, position: "top", align: "start", labels: { boxWidth: 10, boxHeight: 10 } },
            tooltip: {
              filter: (item) => Number(item.raw) !== 0,
              callbacks: { label: (item) => `${item.dataset.label}: ${Number(item.raw).toLocaleString("ru-RU")} ${t(`${R}.mln`)}` },
            },
          },
          scales: {
            x: { stacked, grid: { display: false } },
            y: {
              stacked,
              grid: { color: "rgba(148,163,184,0.2)" },
              title: { display: true, text: t(`${R}.mln`) },
              ticks: { callback: (value) => Number(value).toLocaleString("ru-RU") },
            },
          },
        }}
      />
    </div>
  );
}

/**
 * 1C «Отчеты руководителю»: the operational figures against other days, sales, income and expenses, working
 * capital, cash balances, money in and out and the debts over a period.
 */
export default function ManagerReportPage() {
  const { t } = useTranslation();
  const [state, setState] = usePersistedState<State>(useScopedStorageKey("reports", "manager"), {
    tab: "operational",
    dateFrom: dayjs().startOf("year").format(ISO),
    dateTo: dayjs().format(ISO),
    interval: "month",
  });
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }));
  useTabParam(TABS, (tab) => patch({ tab: tab as Tab }));
  const [compareDate, setCompareDate] = useState<string | null>(null);

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["reports", "manager", state.dateFrom, state.dateTo, state.interval, compareDate],
    queryFn: () =>
      getJson<ManagerReport>("/reports/manager", {
        dateFrom: state.dateFrom,
        dateTo: state.dateTo,
        interval: state.interval,
        ...(compareDate ? { compareDate } : {}),
      }),
    placeholderData: (previous) => previous,
  });

  const line = (code: string) => t(`${R}.lines.${code}`);
  const labels = (data?.intervals ?? []).map((x) => {
    const from = dayjs(x.from);
    if (data?.interval === "day") return from.format("DD.MM");
    if (data?.interval === "year") return from.format("YYYY");
    if (data?.interval === "quarter") return `${Math.floor(from.month() / 3) + 1}/${from.format("YYYY")}`;
    return capital(from.format("MMM YYYY"));
  });

  const accountName = (x: Series) => `${x.code} ${x.name ?? ""}`.trim();
  const totals = (series: Series[]): Row => ({
    key: "total",
    name: t(`${R}.total`),
    values: labels.map((_, index) => series.reduce((sum, x) => sum + x.values[index], 0)),
    total: series.reduce((sum, x) => sum + x.total, 0),
    bold: true,
  });
  const rowsOf = (): Row[] => {
    if (!data) return [];
    switch (state.tab) {
      case "sales":
        return [...data.sales.map((x) => ({ key: x.code, name: line(x.code), values: x.values, total: x.total })), totals(data.sales)];
      case "results":
        return data.results.map((x) => ({
          key: x.code,
          name: line(x.code),
          values: x.values,
          total: x.total,
          bold: x.code === "gross" || x.code === "profit",
        }));
      case "moneyIn":
      case "moneyOut":
        return data[state.tab].length
          ? [...data[state.tab].map((x) => ({ key: x.code, name: accountName(x), values: x.values, total: x.total })), totals(data[state.tab])]
          : [];
      case "customerDebt":
      case "supplierDebt":
        return [{ key: "debt", name: line("debt"), values: data[state.tab] }];
      default:
        return [];
    }
  };
  const rows = rowsOf();
  const withTotal = rows.some((x) => x.total !== undefined);

  const datasets = (): Dataset[] => {
    if (!data) return [];
    const of = (code: string) => data.results.find((x) => x.code === code)?.values ?? [];
    switch (state.tab) {
      case "sales":
        return data.sales
          .filter((x) => x.total !== 0)
          .map((x, index) => ({ type: "bar", label: line(x.code), data: x.values, color: COLORS[index] }));
      case "results":
        return [
          { type: "line", label: line("revenue"), data: of("revenue"), color: "#34c77b" },
          { type: "line", label: line("cost"), data: of("cost"), color: "#f0a23b" },
          { type: "bar", label: line("gross"), data: of("gross"), color: "#93b4f5" },
        ];
      case "moneyIn":
      case "moneyOut": {
        const series = data[state.tab];
        const shown = series.slice(0, CHART_LINES);
        const rest = series.slice(CHART_LINES);
        const result: Dataset[] = shown.map((x, index) => ({ type: "bar", label: accountName(x), data: x.values, color: COLORS[index] }));
        if (rest.length) result.push({ type: "bar", label: "…", data: totals(rest).values, color: COLORS[CHART_LINES] });
        return result;
      }
      case "customerDebt":
      case "supplierDebt":
        return [{ type: "line", label: line("debt"), data: data[state.tab], color: "#2563eb" }];
      default:
        return [];
    }
  };

  const seriesColumns: TableColumnsType<Row> = [
    {
      dataIndex: "name",
      title: t(`${R}.indicator`),
      width: 260,
      fixed: "left",
      ellipsis: true,
      render: (value: string, row) => <span className={row.bold ? "font-semibold" : ""}>{value}</span>,
    },
    ...labels.map((label, index) => ({
      key: String(index),
      title: label,
      width: 140,
      align: "right" as const,
      render: (_: unknown, row: Row) => <span className={row.bold ? "font-semibold" : ""}>{num(row.values[index])}</span>,
    })),
    ...(withTotal
      ? [
          {
            dataIndex: "total",
            title: t(`${R}.total`),
            width: 150,
            fixed: "right" as const,
            align: "right" as const,
            render: (value: number) => <span className="font-semibold">{num(value)}</span>,
          },
        ]
      : []),
  ];

  const comparisonTable = (items: Comparison[], currentTitle: string, previousTitle: ReactNode, withYear = false) => (
    <Table<Comparison>
      size="small"
      bordered
      pagination={false}
      rowKey="code"
      dataSource={items}
      scroll={{ x: "max-content" }}
      columns={[
        {
          dataIndex: "code",
          title: t(`${R}.indicator`),
          render: (code: string) => <span className={code.endsWith("Overdue") ? "pl-4" : ""}>{line(code)}</span>,
        },
        { dataIndex: "current", title: currentTitle, width: 190, align: "right", render: num },
        { dataIndex: "previous", title: previousTitle, width: 190, align: "right", render: num },
        {
          key: "change",
          title: t(`${R}.change`),
          width: 110,
          align: "right",
          render: (_, row) => <Change code={row.code} current={row.current} previous={row.previous} />,
        },
        ...(withYear
          ? [
              { dataIndex: "yearAgo", title: t(`${R}.op.yearAgo`), width: 190, align: "right" as const, render: num },
              {
                key: "yearChange",
                title: t(`${R}.change`),
                width: 110,
                align: "right" as const,
                render: (_: unknown, row: Comparison) => <Change code={row.code} current={row.current} previous={row.yearAgo} />,
              },
            ]
          : []),
      ]}
    />
  );

  const operational = data && (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 font-semibold">{t(`${R}.op.day`)}</h3>
        {comparisonTable(
          data.operational.day,
          t(`${R}.op.today`, { date: day(data.operational.date) }),
          <DatePicker
            size="small"
            format="DD.MM.YYYY"
            aria-label={t(`${R}.compareWith`)}
            title={t(`${R}.compareWith`)}
            value={dayjs(data.operational.compareDate)}
            onChange={(value) => setCompareDate(value ? value.format(ISO) : null)}
          />,
        )}
      </div>
      <div>
        <h3 className="mb-2 font-semibold">{t(`${R}.op.month`)}</h3>
        {comparisonTable(data.operational.month, t(`${R}.op.current`), t(`${R}.op.lastMonth`), true)}
        <p className="mt-1 text-secondary-text">{t(`${R}.op.note`)}</p>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">{t(`${R}.op.balances`)}</h3>
        {comparisonTable(data.operational.balances, t(`${R}.op.today`, { date: day(data.operational.date) }), t(`${R}.op.monthStart`))}
      </div>
    </div>
  );

  const capitalStart = data?.workingCapital.reduce((sum, x) => sum + x.start, 0) ?? 0;
  const capitalEnd = data?.workingCapital.reduce((sum, x) => sum + x.end, 0) ?? 0;
  const share = (value: number, of: number) => (of ? `${((value / of) * 100).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%` : "—");
  const capitalRows = [...(data?.workingCapital ?? []), { code: "total", start: capitalStart, end: capitalEnd }];
  const capitalTable = data && (
    <Table
      size="small"
      bordered
      pagination={false}
      rowKey="code"
      dataSource={capitalRows}
      scroll={{ x: "max-content" }}
      rowClassName={(row) => (row.code === "total" ? "font-semibold" : "")}
      columns={[
        { dataIndex: "code", title: t(`${R}.indicator`), render: (code: string) => (code === "total" ? t(`${R}.total`) : line(code)) },
        { dataIndex: "start", title: `${t(`${R}.opening`)} (${day(data.dateFrom)})`, width: 220, align: "right", render: num },
        { key: "startShare", title: t(`${R}.share`), width: 90, align: "right", render: (_, row) => share(row.start, capitalStart) },
        { dataIndex: "end", title: `${t(`${R}.closing`)} (${day(data.dateTo)})`, width: 220, align: "right", render: num },
        { key: "endShare", title: t(`${R}.share`), width: 90, align: "right", render: (_, row) => share(row.end, capitalEnd) },
        { key: "change", title: t(`${R}.change`), width: 110, align: "right", render: (_, row) => <Change code={row.code} current={row.end} previous={row.start} /> },
      ]}
    />
  );

  const cashRows = [
    ...(data?.cashBalances ?? []).map((x) => ({
      key: x.accountNumber,
      name: `${x.accountNumber} ${x.accountName}`,
      amount: x.amount,
      bold: true,
      children: x.places.length
        ? x.places.map((p, index) => ({ key: `${x.accountNumber}-${index}`, name: p.name ?? t(`${R}.unspecified`), amount: p.amount, bold: false }))
        : undefined,
    })),
  ];
  const cashTotal = cashRows.reduce((sum, x) => sum + x.amount, 0);
  const cashTable = data && (
    <Table
      key={`${data.dateTo}-${cashRows.length}`}
      size="small"
      bordered
      pagination={false}
      dataSource={cashRows}
      expandable={{ defaultExpandAllRows: true }}
      columns={[
        { dataIndex: "name", title: t(`${R}.indicator`), render: (value: string, row) => <span className={row.bold ? "font-semibold" : ""}>{value}</span> },
        { dataIndex: "amount", title: day(data.dateTo), width: 220, align: "right", render: (value: number, row) => <span className={row.bold ? "font-semibold" : ""}>{num(value)}</span> },
      ]}
      summary={() => (
        <Table.Summary.Row>
          <Table.Summary.Cell index={0}>
            <b>{t(`${R}.total`)}</b>
          </Table.Summary.Cell>
          <Table.Summary.Cell index={1} align="right">
            <b>{num(cashTotal)}</b>
          </Table.Summary.Cell>
        </Table.Summary.Row>
      )}
    />
  );

  const exportExcel = () => {
    if (!data) return;
    const title = t(`${R}.tabs.${state.tab}`);
    const header = [title, `${day(data.dateFrom)} – ${day(data.dateTo)}`];
    const file = `${title}_${state.dateFrom}_${state.dateTo}.xlsx`;
    if (state.tab === "operational") {
      const cells = (items: Comparison[]) => items.map((x) => [line(x.code), x.current, x.previous, x.yearAgo ?? null]);
      exportForm(
        file,
        header,
        [t(`${R}.indicator`), t(`${R}.op.today`, { date: day(data.operational.date) }), t(`${R}.compareWith`), t(`${R}.op.yearAgo`)],
        [
          [`${t(`${R}.op.day`)} (${day(data.operational.compareDate)})`],
          ...cells(data.operational.day),
          [t(`${R}.op.month`)],
          ...cells(data.operational.month),
          [t(`${R}.op.balances`)],
          ...cells(data.operational.balances),
        ],
      );
    } else if (state.tab === "capital") {
      exportForm(file, header, [t(`${R}.indicator`), t(`${R}.opening`), t(`${R}.closing`)],
        capitalRows.map((x) => [x.code === "total" ? t(`${R}.total`) : line(x.code), x.start, x.end]));
    } else if (state.tab === "cash") {
      exportForm(file, header, [t(`${R}.indicator`), day(data.dateTo)], [
        ...cashRows.flatMap((x) => [[x.name, x.amount], ...(x.children ?? []).map((p) => [`   ${p.name}`, p.amount])]),
        [t(`${R}.total`), cashTotal],
      ]);
    } else {
      exportForm(file, header, [t(`${R}.indicator`), ...labels, ...(withTotal ? [t(`${R}.total`)] : [])],
        rows.map((x) => [x.name, ...x.values, ...(withTotal ? [x.total ?? null] : [])]));
    }
  };

  // where the figures are seen document by document
  const details: Partial<Record<Tab, string>> = {
    sales: "/main/reports/sales",
    cash: "/main/reports/bank",
    customerDebt: "/main/reports/receivable-aging",
    supplierDebt: "/main/reports/payable-aging",
  };

  const body = () => {
    if (isError) return <Alert type="error" showIcon message={t(`${R}.error`)} />;
    if (!data) return <div className="h-72" />;
    if (state.tab === "operational") return operational;
    if (state.tab === "capital") return capitalTable;
    if (state.tab === "cash") return cashRows.length ? cashTable : <Empty description={t(`${R}.empty`)} />;
    if (!rows.length) return <Empty description={t(`${R}.empty`)} />;
    return (
      <div className="space-y-4">
        <ReportChart labels={labels} datasets={datasets()} stacked={state.tab !== "results"} />
        {state.tab === "sales" && <p className="text-secondary-text">{t(`${R}.salesNote`)}</p>}
        <Table<Row> size="small" bordered pagination={false} dataSource={rows} columns={seriesColumns} scroll={{ x: "max-content" }} />
      </div>
    );
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <DatePicker.RangePicker
          allowClear={false}
          format="DD.MM.YYYY"
          value={[dayjs(state.dateFrom), dayjs(state.dateTo)]}
          onChange={(value) => value?.[0] && value[1] && patch({ dateFrom: value[0].format(ISO), dateTo: value[1].format(ISO) })}
        />
        <Segmented<Interval>
          value={data && !isFetching ? data.interval : state.interval}
          onChange={(interval) => patch({ interval })}
          options={INTERVALS.map((value) => ({
            value,
            label: t(`${R}.${value}`),
            // the server shows a longer period by month
            ...(value === "day" && dayjs(state.dateTo).diff(state.dateFrom, "day") >= MAX_DAYS ? { disabled: true, title: t(`${R}.dayLimit`, { days: MAX_DAYS }) } : {}),
          }))}
        />
        <div className="ml-auto flex items-center gap-2">
          {details[state.tab] && <Link to={details[state.tab]!}>{t(`${R}.details`)}</Link>}
          <Button icon={<FileSpreadsheet size={15} />} disabled={!data} onClick={exportExcel}>
            {t(`${R}.export`)}
          </Button>
          <Button icon={<RefreshCw size={15} />} aria-label="refresh" loading={isFetching} onClick={() => refetch()} />
        </div>
      </div>
      <Tabs size="small" activeKey={state.tab} onChange={(tab) => patch({ tab: tab as Tab })} items={TABS.map((key) => ({ key, label: t(`${R}.tabs.${key}`) }))} />
      <Spin spinning={isFetching}>{body()}</Spin>
    </Card>
  );
}
