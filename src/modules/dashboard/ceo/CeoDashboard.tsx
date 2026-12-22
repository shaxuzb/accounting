import { useState, type ReactNode } from "react";
import { Button, Modal, Segmented, Select, Skeleton, Tag } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BadgePercent,
  Barcode,
  BookOpenCheck,
  Box,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Coins,
  Database,
  Factory,
  FileCheck2,
  FileText,
  HandCoins,
  HeartPulse,
  Info,
  Landmark,
  LineChart,
  Receipt,
  RefreshCw,
  ScrollText,
  Scale,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  WalletCards,
} from "lucide-react";
import dayjs from "@/config/dayjs";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { fetchMarkingMonitor, markingMonitorKey } from "@/modules/settings/pages/integrations/aslbelgi/api";
import type { DashboardFilters, DashboardOverview } from "../types/type";
import TaskCalendarList from "../components/TaskCalendarList";
import ResultsChart, { type ResultsMode } from "./ResultsChart";
import AccountingWorkCard from "./AccountingWorkCard";
import BriefingCard from "./BriefingCard";
import { buildBriefing } from "./briefing";
import { change, compact, millions, percent } from "./format";
import type { AccountingWork, CeoDashboard as CeoData, CeoDebt, HealthArea, HealthFinding, HealthOverview, HealthResult } from "./types";

const C = "dashboard.ceo";

const areaIcon: Record<HealthArea, typeof Receipt> = {
  TAX: CheckCircle2,
  VAT: Receipt,
  EDO: FileCheck2,
  ACCOUNTING: BookOpenCheck,
  DATA: Database,
  POLICY: ScrollText,
};

const chipTone = {
  OK: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300",
  INFO: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300",
  WARNING: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300",
  ERROR: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300",
} as const;

function Card({ title, icon, extra, info, children, className = "" }: {
  title?: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
  info?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-(--theme-bg-card) p-4 shadow-(--theme-shadow) ${className}`}>
      {title && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {icon && <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--theme-bg-secondary) text-(--theme-brand)">{icon}</span>}
            <h3 className="truncate text-base font-semibold text-heading">{title}</h3>
            {info && (
              <span title={info} className="text-(--theme-text-secondary)">
                <Info className="size-4" />
              </span>
            )}
          </div>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-(--theme-brand) hover:bg-(--theme-bg-secondary)">
      {children} <ArrowRight className="size-3.5" />
    </button>
  );
}

function Delta({ value, inverse = false, note }: { value: number | null; inverse?: boolean; note?: string }) {
  if (value === null) return <span className="text-xs text-(--theme-text-secondary)">—</span>;
  const good = inverse ? value < 0 : value > 0;
  const Icon = value >= 0 ? ArrowUp : ArrowDown;
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <span className={`inline-flex items-center gap-0.5 font-semibold ${good ? "text-emerald-600" : "text-rose-600"}`}>
        <Icon className="size-3.5" />
        {percent(value)}
      </span>
      {note && <span className="text-[10px] text-(--theme-text-secondary)">{note}</span>}
    </span>
  );
}

interface Props {
  filters: DashboardFilters;
  overview: DashboardOverview | undefined;
}

/**
 * The head's dashboard («Korxona boshqaruv markazi»): the organization's state, the key figures beside
 * the previous period, the results month by month, the money, P&L, debts, VAT, balance and operations —
 * every figure from the books as the statements draw it.
 */
export default function CeoDashboard({ filters, overview }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const organizationId = useAppSelector((state) => state.organization.id);
  const [months, setMonths] = useState<6 | 12>(6);
  const [mode, setMode] = useState<ResultsMode>("profit");
  const [calendarOpen, setCalendarOpen] = useState(false);
  // the findings of one area, all of them or the gravest three
  const [healthArea, setHealthArea] = useState<string | null>(null);
  const [healthOpen, setHealthOpen] = useState(false);
  const [debtSide, setDebtSide] = useState<"receivables" | "payables">("receivables");

  const units = { mln: t(`${C}.mln`), mlrd: t(`${C}.mlrd`) };
  const soum = t(`${C}.soum`);
  const money = (value: number, digits?: number) => `${compact(value, units, digits)} ${soum}`;

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "ceo", organizationId, filters.dateFrom, filters.dateTo, months],
    queryFn: async () =>
      (await $axiosPrivate.get<CeoData>("/dashboard/ceo", {
        params: { dateFrom: filters.dateFrom ?? undefined, dateTo: filters.dateTo ?? undefined, months },
      })).data,
    enabled: organizationId > 0,
    placeholderData: (previous) => previous,
  });

  const healthKey = ["organization-health", organizationId];
  const healthOverviewKey = ["organization-health", "overview", organizationId];
  const { data: health } = useQuery({
    queryKey: healthKey,
    queryFn: async () => (await $axiosPrivate.get<HealthResult>("/organization-health")).data,
    enabled: organizationId > 0,
  });
  const { data: healthOverview } = useQuery({
    queryKey: healthOverviewKey,
    queryFn: async () => (await $axiosPrivate.get<HealthOverview>("/organization-health/overview")).data,
    enabled: organizationId > 0,
  });
  const runCheck = useMutation({
    mutationFn: async () => (await $axiosPrivate.post<HealthResult>("/organization-health/run", null, { timeout: 0 })).data,
    onSuccess: (result) => {
      queryClient.setQueryData(healthKey, result);
      void queryClient.invalidateQueries({ queryKey: healthOverviewKey });
      toast.success(t("dashboard.health.checked", { created: result.created, resolved: result.resolved }));
    },
    onError: errorHandlers,
  });

  const { data: work, isLoading: workLoading } = useQuery({
    queryKey: ["dashboard", "accounting-work", organizationId, filters.dateFrom, filters.dateTo],
    queryFn: async () =>
      (await $axiosPrivate.get<AccountingWork>("/dashboard/accounting-work", {
        params: { dateFrom: filters.dateFrom ?? undefined, dateTo: filters.dateTo ?? undefined },
      })).data,
    enabled: organizationId > 0,
    retry: false,
  });

  const { data: lowStock } = useQuery({
    queryKey: ["dashboard", "low-stock"],
    queryFn: async () =>
      (await $axiosPrivate.get<{ totalCount?: number; total?: number }>("product-stocks/products", {
        params: { belowMinimum: true, page: 1, pageSize: 1 },
      })).data,
    staleTime: 60_000,
    retry: false,
  });
  const { data: marking } = useQuery({
    queryKey: [...markingMonitorKey, organizationId],
    queryFn: fetchMarkingMonitor,
    enabled: organizationId > 0,
    retry: false,
  });

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((key) => (
          <div key={key} className="rounded-2xl border border-border bg-(--theme-bg-card) p-5">
            <Skeleton active paragraph={{ rows: 4 }} />
          </div>
        ))}
      </div>
    );
  }
  if (!data) return null;

  const findings = [...(health?.findings ?? [])].sort((a, b) => rank(a) - rank(b));
  const errors = findings.filter((x) => x.severity === "ERROR").length;
  const warnings = findings.filter((x) => x.severity === "WARNING").length;
  const checkedAt = health?.checkedAt && !health.checkedAt.startsWith("0001") ? health.checkedAt : null;
  const pnl = data.profitAndLoss;
  const margin = pnl.revenue ? (pnl.netProfit / pnl.revenue) * 100 : 0;
  const netFlow = data.cashFlow.inflow - data.cashFlow.outflow;
  const lowStockCount = lowStock?.totalCount ?? lowStock?.total ?? 0;
  const edoTotal = (overview?.electronicDocuments.statusCounts ?? []).reduce((sum, x) => sum + x.count, 0);
  const edoNew = (overview?.electronicDocuments.statusCounts ?? [])
    .filter((x) => ["INBOX", "NEW", "RECEIVED"].includes(x.status.toUpperCase()))
    .reduce((sum, x) => sum + x.count, 0);
  const vatFindings = findings.filter((x) => x.category === "VAT");
  const prevNote = t(`${C}.vsPrevious`);

  const kpis = [
    { key: "netProfit", icon: Coins, value: data.netProfit, tone: "bg-emerald-50/70 dark:bg-emerald-950/20", iconTone: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40", note: prevNote },
    { key: "cash", icon: Wallet, value: data.cash, tone: "bg-blue-50/70 dark:bg-blue-950/20", iconTone: "text-blue-600 bg-blue-100 dark:bg-blue-900/40" },
    { key: "revenue", icon: LineChart, value: data.revenue, tone: "bg-sky-50/70 dark:bg-sky-950/20", iconTone: "text-sky-600 bg-sky-100 dark:bg-sky-900/40" },
    { key: "expenses", icon: Receipt, value: data.expenses, tone: "bg-rose-50/70 dark:bg-rose-950/20", iconTone: "text-rose-600 bg-rose-100 dark:bg-rose-900/40", inverse: true },
    { key: "receivables", icon: Users, value: data.receivables, tone: "bg-violet-50/70 dark:bg-violet-950/20", iconTone: "text-violet-600 bg-violet-100 dark:bg-violet-900/40" },
    { key: "payables", icon: HandCoins, value: data.payables, tone: "bg-amber-50/70 dark:bg-amber-950/20", iconTone: "text-amber-600 bg-amber-100 dark:bg-amber-900/40", inverse: true },
  ];

  const debt: CeoDebt = debtSide === "receivables" ? data.receivablesDetail : data.payablesDetail;
  const bucketColors = ["bg-emerald-500", "bg-amber-400", "bg-orange-500", "bg-rose-500"];
  const bucketDots = ["bg-emerald-500", "bg-amber-400", "bg-orange-500", "bg-rose-500"];
  const bucketTotal = debt.buckets.reduce((sum, x) => sum + x.amount, 0);

  const comparison = [
    { key: "revenue", value: data.revenue },
    { key: "expenses", value: data.expenses, inverse: true },
    { key: "netProfit", value: data.netProfit },
    { key: "cash", value: data.cash },
    { key: "receivables", value: data.receivables },
    { key: "payables", value: data.payables, inverse: true },
    { key: "workingCapital", value: data.workingCapital },
  ];
  const cashDaysMax = Math.max(1, ...data.cashDays.map((x) => Math.abs(x.balance)));

  const tasks = overview?.tasks;
  const nextTask = tasks?.items.find((x) => !x.conditional);
  const vatDue = tasks?.items.find((x) => x.code === "VAT")?.date;

  // what the figures say, in words; the accountants' work is waited for, so the sentences do not jump
  const briefing = workLoading
    ? null
    : buildBriefing({ data, work, findings, checked: Boolean(checkedAt), tasks, money: (value) => money(value), t });

  const areaFindings = healthArea ? findings.filter((x) => x.category === healthArea) : findings;

  const plRows = [
    { key: "revenue", value: pnl.revenue, color: "bg-blue-600", bold: false },
    { key: "costOfSales", value: -pnl.costOfSales, color: "bg-blue-300", bold: false },
    { key: "grossProfit", value: pnl.grossProfit, color: "bg-emerald-500", bold: true },
    { key: "operatingExpenses", value: -pnl.operatingExpenses, color: "bg-amber-300", bold: false },
    { key: "taxesAndOther", value: -pnl.taxesAndOther, color: "bg-slate-300", bold: false },
  ];
  const plMax = Math.max(1, ...plRows.map((x) => Math.abs(x.value)));
  const ring = Math.max(0, Math.min(100, Math.abs(margin)));

  return (
    <div className="space-y-4">
      {/* the dashboard in words */}
      {briefing && <BriefingCard briefing={briefing} />}

      {/* the organization's state */}
      <Card
        title={
          <span className="flex flex-col">
            <span>{t("dashboard.health.title")}</span>
            <span className="text-xs font-normal text-(--theme-text-secondary)">
              {checkedAt ? t("dashboard.health.checkedAt", { at: dayjs(checkedAt).format("DD.MM.YYYY HH:mm") }) : t("dashboard.health.notChecked")}
            </span>
          </span>
        }
        icon={<HeartPulse className="size-5" />}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Tag color="red" className="m-0 px-2 py-0.5">{t("dashboard.health.errors", { count: errors })}</Tag>
            <Tag color="orange" className="m-0 px-2 py-0.5">{t("dashboard.health.warnings", { count: warnings })}</Tag>
            <Button size="small" icon={<RefreshCw className={`size-3.5 ${runCheck.isPending ? "animate-spin" : ""}`} />}
              onClick={() => runCheck.mutate()}>
              {t("dashboard.health.run")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {(healthOverview?.areas ?? []).map((area) => {
            const Icon = areaIcon[area.code] ?? CircleAlert;
            const StatusIcon = !checkedAt ? Info : area.status === "OK" ? CheckCircle2 : area.status === "ERROR" ? CircleAlert : AlertTriangle;
            return (
              <button key={area.code} type="button" disabled={area.count === 0}
                onClick={() => setHealthArea(healthArea === area.code ? null : area.code)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${healthArea === area.code ? "ring-2 ring-(--theme-brand)" : ""} ${checkedAt ? chipTone[area.status] : "border-border text-(--theme-text-secondary)"}`}>
                <span className="flex items-center gap-2 font-medium"><Icon className="size-4" />{t(`dashboard.health.categories.${area.code}`)}</span>
                <span className="flex items-center gap-1 text-xs font-semibold">
                  {area.status !== "OK" && area.count}
                  <StatusIcon className="size-4" />
                </span>
              </button>
            );
          })}
        </div>
        {findings.length > 0 && (
          <div className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-rose-100 dark:border-rose-900/50">
            {(healthOpen || healthArea ? areaFindings : areaFindings.slice(0, 3)).map((finding) => (
              <button key={finding.id} type="button" onClick={() => finding.link && navigate(finding.link)}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-(--theme-bg-secondary) ${finding.severity === "ERROR" ? "bg-rose-50/60 dark:bg-rose-950/20" : finding.severity === "WARNING" ? "bg-amber-50/50 dark:bg-amber-950/10" : "bg-blue-50/40 dark:bg-blue-950/10"}`}>
                <SeverityIcon finding={finding} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-heading">{finding.title}</span>
                  {finding.body && <span className="block truncate text-xs text-(--theme-text-secondary)">{finding.body}</span>}
                </span>
                <Tag color={finding.severity === "ERROR" ? "red" : finding.severity === "WARNING" ? "orange" : "blue"} className="m-0 hidden sm:inline-block">
                  {t(`dashboard.health.categories.${finding.category}`)}
                </Tag>
                <ChevronRight className="size-4 shrink-0 text-(--theme-text-secondary)" />
              </button>
            ))}
            {!healthArea && areaFindings.length > 3 && (
              <button type="button" onClick={() => setHealthOpen(!healthOpen)}
                className="w-full px-3 py-2 text-left text-sm text-(--theme-brand) hover:bg-(--theme-bg-secondary)">
                {healthOpen ? t(`${C}.briefing.less`) : t(`${C}.briefing.more`, { count: areaFindings.length - 3 })}
              </button>
            )}
          </div>
        )}
      </Card>

      {/* the key figures */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {kpis.map(({ key, icon: Icon, value, tone, iconTone, inverse, note }) => (
          <div key={key} className={`rounded-2xl border border-border p-4 shadow-(--theme-shadow) ${tone}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className={`flex size-8 items-center justify-center rounded-lg ${iconTone}`}><Icon className="size-4" /></span>
              <span title={t(`${C}.kpiHints.${key}`)} className="text-(--theme-text-secondary)"><Info className="size-4" /></span>
            </div>
            <div className="text-sm font-medium text-(--theme-text-secondary)">{t(`${C}.kpis.${key}`)}</div>
            <div className={`mt-1 text-2xl font-bold tracking-tight ${value.current < 0 ? "text-rose-600" : "text-heading"}`}>{money(value.current)}</div>
            <div className="mt-1"><Delta value={change(value.current, value.previous)} inverse={inverse} note={note} /></div>
          </div>
        ))}
      </div>

      {/* how the accountants work */}
      {work && (
        <Card title={t(`${C}.work.title`)} icon={<Users className="size-4" />} info={t(`${C}.work.hint`)}>
          <AccountingWorkCard work={work} filters={filters} />
        </Card>
      )}

      {/* the results' dynamics and the money */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={t(`${C}.dynamics`)} info={t(`${C}.dynamicsHint`)}
          extra={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented<ResultsMode> size="small" value={mode} onChange={setMode}
                options={(["profit", "revenue", "expenses", "gross"] as const).map((x) => ({ value: x, label: t(`${C}.modes.${x}`) }))} />
              <Select<6 | 12> size="small" value={months} onChange={setMonths} className="w-24"
                options={[{ value: 6, label: t(`${C}.months`, { count: 6 }) }, { value: 12, label: t(`${C}.months`, { count: 12 }) }]} />
            </div>
          }>
          <ResultsChart months={data.months} mode={mode}
            labels={{ revenue: t(`${C}.series.revenue`), expenses: t(`${C}.series.expenses`), netProfit: t(`${C}.series.netProfit`), gross: t(`${C}.series.gross`), mln: units.mln }} />
        </Card>

        <Card title={t(`${C}.cashFlow`)} info={t(`${C}.cashFlowHint`)}
          extra={<button type="button" onClick={() => navigate("/main/accountings/reports/cash-flow")} className="rounded-full p-1 hover:bg-(--theme-bg-secondary)"><ArrowRight className="size-4" /></button>}>
          <div className="space-y-1">
            {[
              { key: "opening", icon: CalendarDays, value: data.cashFlow.opening, tone: "text-blue-600" },
              { key: "inflow", icon: TrendingUp, value: data.cashFlow.inflow, tone: "text-emerald-600" },
              { key: "outflow", icon: TrendingDown, value: data.cashFlow.outflow, tone: "text-rose-600" },
              { key: "closing", icon: WalletCards, value: data.cashFlow.closing, tone: "text-blue-600" },
            ].map(({ key, icon: Icon, value, tone }) => (
              <div key={key} className="flex items-center justify-between border-b border-border py-2.5 text-sm last:border-0">
                <span className="flex items-center gap-3"><Icon className={`size-4 ${tone}`} />{t(`${C}.cash.${key}`)}</span>
                <span className="font-semibold text-heading">{money(value)}</span>
              </div>
            ))}
          </div>
          {/* 1C «Монитор бухгалтера»: the money on each of the last seven days */}
          <div className="mt-3">
            <div className="mb-1 text-xs text-(--theme-text-secondary)">{t(`${C}.cash.days`)}</div>
            <div className="flex h-16 items-end gap-1.5">
              {data.cashDays.map((x) => (
                <div key={x.date} className="flex h-full flex-1 flex-col justify-end gap-1" title={`${dayjs(x.date).format("DD.MM.YYYY")}: ${money(x.balance)}`}>
                  <span className={`block rounded-t ${x.balance < 0 ? "bg-rose-500" : "bg-blue-500"}`} style={{ height: `${(Math.abs(x.balance) / cashDaysMax) * 75}%`, minHeight: 2 }} />
                  <span className="text-center text-[10px] leading-none text-(--theme-text-secondary)">{dayjs(x.date).format("DD.MM")}</span>
                </div>
              ))}
            </div>
          </div>
          <div className={`mt-3 flex items-center justify-between rounded-xl px-3 py-3 ${netFlow < 0 ? "bg-rose-50 dark:bg-rose-950/20" : "bg-emerald-50 dark:bg-emerald-950/20"}`}>
            <span className="flex items-center gap-2 text-sm font-semibold"><Coins className="size-4 text-amber-500" />{t(`${C}.cash.net`)}</span>
            <span className={`text-lg font-bold ${netFlow < 0 ? "text-rose-600" : "text-emerald-600"}`}>{money(netFlow)}</span>
          </div>
        </Card>
      </div>

      {/* P&L and the debts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title={t(`${C}.pnl`)} icon={<Scale className="size-4" />} info={t(`${C}.pnlHint`)}
          extra={<LinkButton onClick={() => navigate("/main/accountings/reports/form-2")}>{t(`${C}.detailedReport`)}</LinkButton>}>
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex-1 space-y-1.5">
              {plRows.map((row) => (
                <div key={row.key} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
                  <span className={row.bold ? "font-semibold text-heading" : "text-(--theme-text-secondary)"}>{t(`${C}.pl.${row.key}`)}</span>
                  <span className="h-3 rounded-sm bg-(--theme-bg-secondary)">
                    <span className={`block h-3 rounded-sm ${row.color}`} style={{ width: `${(Math.abs(row.value) / plMax) * 100}%` }} />
                  </span>
                  <span className={`w-28 text-right tabular-nums ${row.bold ? "font-semibold" : ""}`}>{millions(row.value)} {units.mln}</span>
                </div>
              ))}
              <div className={`mt-2 flex items-center justify-between rounded-lg px-3 py-2 font-semibold ${pnl.netProfit >= 0 ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300" : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"}`}>
                <span>{t(`${C}.pl.netProfit`)}</span>
                <span className="tabular-nums">{millions(pnl.netProfit)} {units.mln}</span>
              </div>
            </div>
            <div className="flex w-full flex-col items-center justify-center rounded-xl border border-border p-3 text-center md:w-44">
              <span className="mb-2 text-xs font-semibold">{t(`${C}.margin`)}</span>
              <svg viewBox="0 0 36 36" className="size-24">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="3.2" className="text-slate-200 dark:text-slate-700" />
                <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.2" strokeLinecap="round"
                  stroke={margin >= 0 ? "#22c55e" : "#e11d48"} strokeDasharray={`${ring} ${100 - ring}`} transform="rotate(-90 18 18)" />
                <text x="18" y="20.5" textAnchor="middle" className="fill-current text-[7px] font-bold">{margin.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</text>
              </svg>
              <span className="mt-2 text-[11px] text-(--theme-text-secondary)">{t(`${C}.marginHint`, { value: margin.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) })}</span>
            </div>
          </div>
        </Card>

        <Card title={t(`${C}.debts`)} icon={<Users className="size-4" />} info={t(`${C}.debtsHint`)}
          extra={<LinkButton onClick={() => navigate(debtSide === "receivables" ? "/main/reports/receivable-aging" : "/main/reports/payable-aging")}>{t(`${C}.more`)}</LinkButton>}>
          <Segmented block value={debtSide} onChange={(value) => setDebtSide(value as "receivables" | "payables")}
            options={[{ value: "receivables", label: t(`${C}.receivablesTab`) }, { value: "payables", label: t(`${C}.payablesTab`) }]} />
          <div className="my-3 flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-heading">{money(debt.total)}</span>
            {debt.overdue === null && debt.total > 0 && (
              <button type="button" className="text-sm text-(--theme-brand) hover:underline" onClick={() => navigate("/main/settings/accounting-policy")}>
                {t(`${C}.noPaymentTerm`)}
              </button>
            )}
            {debt.overdue !== null && debt.total > 0 && (
              <span className={`text-sm font-medium ${debt.overdue > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                {t(`${C}.overdue`, { amount: money(debt.overdue), share: Math.round((debt.overdue / debt.total) * 100) })}
              </span>
            )}
          </div>
          {bucketTotal > 0 ? (
            <>
              <div className="flex h-3 overflow-hidden rounded-full">
                {debt.buckets.map((bucket, index) => (
                  <span key={bucket.bucket} className={bucketColors[index]} style={{ width: `${(bucket.amount / bucketTotal) * 100}%` }} />
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {debt.buckets.map((bucket, index) => (
                  <div key={bucket.bucket} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 text-sm">
                    <span className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${bucketDots[index]}`} />{t(`${C}.buckets.${bucket.bucket}`)}</span>
                    <span className="w-12 text-right text-(--theme-text-secondary)">{Math.round((bucket.amount / bucketTotal) * 100)}%</span>
                    <span className="w-24 text-right font-semibold tabular-nums">{millions(bucket.amount)} {units.mln}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-(--theme-text-secondary)">{t(`${C}.noAging`)}</p>
          )}
        </Card>
      </div>

      {/* the largest debtors and creditors */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {(["receivables", "payables"] as const).map((side) => {
          const detail = side === "receivables" ? data.receivablesDetail : data.payablesDetail;
          return (
            <Card key={side} title={t(`${C}.top.${side}`)} icon={<Building2 className="size-4" />}
              extra={<button type="button" onClick={() => navigate(side === "receivables" ? "/main/reports/receivable" : "/main/reports/payable")} className="rounded-full p-1 hover:bg-(--theme-bg-secondary)"><ArrowRight className="size-4" /></button>}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-(--theme-text-secondary)">
                    <th className="w-6 py-1 font-medium">#</th>
                    <th className="py-1 font-medium">{t(side === "receivables" ? `${C}.top.counterparty` : `${C}.top.supplier`)}</th>
                    <th className="py-1 text-right font-medium">{t(`${C}.top.amount`)}</th>
                    <th className="w-36 py-1 pl-4 font-medium">{t(`${C}.top.share`)}</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.top.length === 0 && (
                    <tr><td colSpan={4} className="py-3 text-center text-(--theme-text-secondary)">{t(`${C}.empty`)}</td></tr>
                  )}
                  {detail.top.map((row, index) => (
                    <tr key={`${row.counterpartyId}-${index}`} className="border-t border-border">
                      <td className="py-1.5">{index + 1}</td>
                      <td className="max-w-0 truncate py-1.5 pr-2" title={row.name}>{row.counterpartyId === 0 ? t(`${C}.top.others`) : row.name}</td>
                      <td className="py-1.5 text-right tabular-nums">{millions(row.amount, 2)}</td>
                      <td className="py-1.5 pl-4">
                        <span className="flex items-center gap-2">
                          <span className="w-12 text-right tabular-nums">{row.share.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</span>
                          <span className="h-1.5 flex-1 rounded-full bg-(--theme-bg-secondary)">
                            <span className="block h-1.5 rounded-full bg-blue-500" style={{ width: `${Math.min(100, row.share)}%` }} />
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          );
        })}
      </div>

      {/* VAT and the balance */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title={t(`${C}.tax`)} icon={<BadgePercent className="size-4" />} info={t(`${C}.taxHint`)}
          extra={healthOverview?.taxRegimeName ? <Tag color="green" className="m-0">{healthOverview.taxRegimeName}</Tag> : null}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Tile label={t(`${C}.vat.output`)} value={money(data.vat.output)} tone="bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300" />
            <Tile label={t(`${C}.vat.input`)} value={money(data.vat.input)} tone="bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300" />
            <Tile label={t(`${C}.vat.difference`)} value={money(data.vat.difference)} tone="bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" />
          </div>
          <div className="mt-3 space-y-2 text-sm">
            <Check ok={vatFindings.length === 0} text={t(vatFindings.length > 0 ? `${C}.vat.notReconciled` : `${C}.vat.reconciled`)} />
            {data.vat.isVatPayer !== false && vatDue && <Check ok text={t(`${C}.vat.deadline`, { date: dayjs(vatDue).format("DD.MM.YYYY") })} />}
            {vatFindings.length > 0 && (
              <div className="flex items-center justify-between gap-2">
                <Check ok={false} text={t(`${C}.vat.findings`, { count: vatFindings.length })} />
                <LinkButton onClick={() => navigate(vatFindings[0].link ?? "/main/accountings/tax-reports/vat-register")}>{t(`${C}.view`)}</LinkButton>
              </div>
            )}
          </div>
        </Card>

        <Card title={t(`${C}.balance`)} icon={<Landmark className="size-4" />} info={t(`${C}.balanceHint`)}
          extra={<LinkButton onClick={() => navigate("/main/accountings/reports/form-1")}>{t(`${C}.balanceReport`)}</LinkButton>}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Tile label={t(`${C}.bal.assets`)} value={money(data.balance.assets)} tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300" />
            <Tile label={t(`${C}.bal.liabilities`)} value={money(data.balance.liabilities)} tone="bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300" />
            <Tile label={t(`${C}.bal.equity`)} value={money(data.balance.equity)} tone="bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300" />
          </div>
          <div className="mt-3 divide-y divide-border text-sm">
            {[
              { key: "inventory", value: data.balance.inventory, icon: Box },
              { key: "fixedAssets", value: data.balance.fixedAssets, icon: Building2 },
              { key: "currentLiabilities", value: data.balance.currentLiabilities, icon: Scale },
              { key: "longTermLiabilities", value: data.balance.longTermLiabilities, icon: Landmark },
            ].map(({ key, value, icon: Icon }) => (
              <div key={key} className="flex items-center justify-between py-1.5">
                <span className="flex items-center gap-2"><Icon className="size-4 text-(--theme-text-secondary)" />{t(`${C}.bal.${key}`)}</span>
                <span className="font-semibold tabular-nums">{money(value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* the operations */}
      <Card title={t(`${C}.operations`)} icon={<Factory className="size-4" />} info={t(`${C}.operationsHint`)}>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
          <OpTile icon={Box} tone="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600" title={t(`${C}.ops.warehouse`)} value={money(data.operations.inventoryValue)} note={t(`${C}.ops.warehouseNote`)} onClick={() => navigate("/main/warehouses/warehouse")} />
          <OpTile icon={AlertTriangle} tone="bg-amber-50 dark:bg-amber-950/20 text-amber-500" title={t(`${C}.ops.lowStock`)} value={t(`${C}.count`, { count: lowStockCount })} note={t(`${C}.ops.lowStockNote`)} onClick={() => navigate("/main/warehouses/warehouse?belowMin=1")} />
          <OpTile icon={Factory} tone="bg-blue-50 dark:bg-blue-950/20 text-blue-600" title={t(`${C}.ops.production`)} value={t(`${C}.count`, { count: data.operations.productionReports })} note={t(`${C}.ops.productionNote`)} />
          <OpTile icon={Users} tone="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600" title={t(`${C}.ops.employees`)} value={t(`${C}.people`, { count: data.operations.employees })} note={t(`${C}.ops.employeesNote`)} />
          <OpTile icon={CalendarDays} tone="bg-blue-50 dark:bg-blue-950/20 text-blue-600" title={t(`${C}.ops.payroll`)} value={money(data.operations.payrollFund)} note={t(`${C}.ops.payrollNote`)} />
          <OpTile icon={FileText} tone="bg-blue-50 dark:bg-blue-950/20 text-blue-600" title={t(`${C}.ops.edo`)} value={t(`${C}.count`, { count: edoNew })} note={t(`${C}.ops.edoNote`)} />
          <OpTile icon={Barcode} tone="bg-rose-50 dark:bg-rose-950/20 text-rose-600" title={t(`${C}.ops.marking`)} value={t(`${C}.count`, { count: marking?.unchecked ?? 0 })} note={t(`${C}.ops.markingNote`)} onClick={() => navigate("/main/settings/integrations/asl-belgi")} />
        </div>
      </Card>

      {/* what needs attention, and the comparison */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title={t(`${C}.attention`)} icon={<CircleAlert className="size-4 text-rose-600" />} info={t(`${C}.attentionHint`)}
          extra={<Tag color="red" className="m-0">{t(`${C}.count`, { count: findings.length })}</Tag>}>
          {findings.length === 0 ? (
            checkedAt
              ? <p className="flex items-center gap-2 text-sm text-emerald-600"><CheckCircle2 className="size-4" />{t("dashboard.health.allGood")}</p>
              : <p className="flex items-center gap-2 text-sm text-(--theme-text-secondary)"><Info className="size-4" />{t("dashboard.health.notChecked")}</p>
          ) : (
            <div className="divide-y divide-border">
              {findings.slice(0, 5).map((finding) => (
                <div key={finding.id} className="flex items-center gap-3 py-2">
                  <SeverityIcon finding={finding} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-heading">{finding.title}</span>
                    {finding.body && <span className="block truncate text-xs text-(--theme-text-secondary)">{finding.body}</span>}
                  </span>
                  {finding.link && (
                    <Button size="small" type="default" className="shrink-0 text-(--theme-brand)" onClick={() => navigate(finding.link!)}>
                      {t(`${C}.view`)} <ArrowRight className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={t(`${C}.comparison`)} icon={<Scale className="size-4" />}
          info={t(`${C}.comparisonHint`, { from: dayjs(data.previousFrom).format("DD.MM.YYYY"), to: dayjs(data.previousTo).format("DD.MM.YYYY") })}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-(--theme-text-secondary)">
                <th className="py-1 font-medium">{t(`${C}.cmp.indicator`)}</th>
                <th className="py-1 text-right font-medium">{t(`${C}.cmp.current`)}</th>
                <th className="py-1 text-right font-medium">{t(`${C}.cmp.previous`)}</th>
                <th className="py-1 text-right font-medium">{t(`${C}.cmp.change`)}</th>
                <th className="py-1 text-right font-medium">{t(`${C}.cmp.yearAgo`)}</th>
                <th className="py-1 text-right font-medium">{t(`${C}.cmp.change`)}</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map(({ key, value, inverse }) => (
                <tr key={key} className="border-t border-border">
                  <td className="py-1.5">{t(`${C}.kpis.${key}`)}</td>
                  <td className="py-1.5 text-right tabular-nums">{millions(value.current)} {units.mln}</td>
                  <td className="py-1.5 text-right tabular-nums">{value.previous === 0 ? "—" : `${millions(value.previous)} ${units.mln}`}</td>
                  <td className="py-1.5 text-right"><Delta value={change(value.current, value.previous)} inverse={inverse} /></td>
                  <td className="py-1.5 text-right tabular-nums">{value.yearAgo === 0 ? "—" : `${millions(value.yearAgo)} ${units.mln}`}</td>
                  <td className="py-1.5 text-right"><Delta value={change(value.current, value.yearAgo)} inverse={inverse} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* the other sources */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MiniCard icon={Barcode} title={t(`${C}.mini.marking`)} label={t(`${C}.ops.markingNote`)} value={t(`${C}.count`, { count: marking?.unchecked ?? 0 })}
          action={t(`${C}.more`)} onClick={() => navigate("/main/settings/integrations/asl-belgi")} />
        <MiniCard icon={FileText} title={t(`${C}.mini.edo`)} label={t(`${C}.mini.edoTotal`)} value={t(`${C}.count`, { count: edoTotal })}
          action={t(`${C}.more`)} onClick={() => navigate("/main/documents")} />
        <MiniCard icon={Users} title={t(`${C}.mini.relations`)}
          label={`${t(`${C}.mini.incoming`)}: ${overview?.relationships.incoming.total ?? 0}  ·  ${t(`${C}.mini.outgoing`)}: ${overview?.relationships.outgoing.total ?? 0}`}
          value="" action={t(`${C}.more`)} onClick={() => navigate("/main/settings")} />
        <MiniCard icon={CalendarDays} title={t(`${C}.mini.tasks`)} value=""
          label={nextTask?.date
            ? t(`${C}.mini.tasksTotal`, { date: dayjs(nextTask.date).format("DD.MM.YYYY"), what: t(`dashboard.tasks.code.${nextTask.code}`) })
            : t("dashboard.tasks.empty")}
          action={tasks?.items.length ? t(`${C}.more`) : undefined} onClick={() => setCalendarOpen(true)} />
      </div>
      <Modal open={calendarOpen} onCancel={() => setCalendarOpen(false)} footer={null} width={820} title={t("dashboard.tasks.title")}>
        <p className="mb-3 text-xs text-(--theme-text-secondary)">{t("dashboard.tasks.description")}</p>
        {tasks && <TaskCalendarList summary={tasks} />}
      </Modal>

    </div>
  );
}

const rank = (finding: HealthFinding) => (finding.severity === "ERROR" ? 0 : finding.severity === "WARNING" ? 1 : 2);

function SeverityIcon({ finding }: { finding: HealthFinding }) {
  return finding.severity === "ERROR" ? (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/40"><CircleAlert className="size-4" /></span>
  ) : finding.severity === "WARNING" ? (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/40"><AlertTriangle className="size-4" /></span>
  ) : (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40"><Info className="size-4" /></span>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 ${tone}`}>
      <div className="text-xs font-medium opacity-80">{label}</div>
      <div className="mt-0.5 text-lg font-bold">{value}</div>
    </div>
  );
}

function Check({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className="flex items-center gap-2">
      {ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <AlertTriangle className="size-4 text-amber-500" />}
      {text}
    </span>
  );
}

function OpTile({ icon: Icon, tone, title, value, note, onClick }: {
  icon: typeof Box;
  tone: string;
  title: string;
  value: string;
  note: string;
  onClick?: () => void;
}) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick}
      className={`rounded-xl border border-border p-3 text-left ${tone.split(" ").filter((x) => x.startsWith("bg-") || x.startsWith("dark:bg-")).join(" ")} ${onClick ? "hover:shadow-md" : "cursor-default"}`}>
      <span className="flex items-center gap-2 text-sm font-semibold text-heading">
        <Icon className={`size-4 ${tone.split(" ").filter((x) => x.startsWith("text-")).join(" ")}`} />
        {title}
      </span>
      <span className="mt-1.5 block text-lg font-bold text-heading">{value}</span>
      <span className="block text-xs text-(--theme-text-secondary)">{note}</span>
    </button>
  );
}

function MiniCard({ icon: Icon, title, label, value, action, onClick }: {
  icon: typeof Box;
  title: string;
  label: string;
  value: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <section className="rounded-2xl border border-border bg-(--theme-bg-card) p-4 shadow-(--theme-shadow)">
      <div className="mb-2 flex items-center gap-2">
        <Icon className="size-4 text-(--theme-brand)" />
        <h4 className="text-sm font-semibold text-heading">{title}</h4>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-xs text-(--theme-text-secondary)">{label}</div>
          {value && <div className="text-xl font-bold text-heading">{value}</div>}
        </div>
        {action && onClick && (
          <Button size="small" onClick={onClick}>{action} <ArrowRight className="size-3.5" /></Button>
        )}
      </div>
    </section>
  );
}
