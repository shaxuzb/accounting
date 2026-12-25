import { foldUz } from "@/shared/utils/foldUz";
import { Button, Empty, Input, Pagination, Segmented, Spin, Switch, Table, Tabs, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { ArrowDownLeft, ArrowUpRight, ExternalLink, FileSpreadsheet, Printer, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { numberSpacing } from "@/utils/utils";
import { getJson } from "../../services/request";
import { exportReportTable, printReportTable, type ReportTable } from "../accounting-report/utils/reportOutput";
import {
  useAccountAnalysis,
  useAccountSubkontoTypes,
  useSubkontoBalance,
  type AccountAnalysisRow,
  type AnalyticBalance,
  type SubkontoBalanceRow,
} from "../analytic-reports/api";
import {
  ALL_TIME_FROM,
  ALL_TIME_TO,
  useAccountPeriods,
  useDrillLedger,
  type DrillEntry,
  type DrillLedger,
  type DrillSide,
} from "./api";

export type DrillTab = "entries" | "corr" | "subkonto" | "months";

export interface AccountDrillProps {
  accountId: number;
  /** The period of the trial balance; empty — all time. */
  dateFrom?: string | null;
  dateTo?: string | null;
  /** The turnover cell opened: its side only. */
  initialSide?: DrillSide | null;
  initialTab?: DrillTab;
  /** The entries against this account only (a cell of the chess sheet, a row of the account analysis). */
  initialCorr?: { id: number; number: string } | null;
  /** The entries of one value of the analytics only (a row of the balance by analytics). */
  initialSubkonto?: SubkontoFilter | null;
  /** Opens another account's analysis (a correspondent account). */
  onOpenAccount: (accountId: number, label: string) => void;
}

export interface SubkontoFilter {
  typeId: number;
  entityId: number | null;
  label: string;
}

const PAGE_SIZE = 50;
const money = (value: number | null | undefined) => (value ? numberSpacing(value, undefined, true) : "");

/**
 * An account opened from the trial balance — what 1C spreads over «Карточка счета», «Анализ
 * счета», «ОСВ по счету» and «Анализ счета по периодам», on one panel: the entries with the
 * document, the correspondent account and the analytics, the turnovers by correspondent
 * account (where the debit came from, where the credit went), the balances by analytics and
 * month by month. Every row narrows the entries; a correspondent account opens its own analysis.
 */
export default function AccountDrill({ accountId, dateFrom, dateTo, initialSide = null, initialTab = "entries", initialCorr = null, initialSubkonto = null, onOpenAccount }: AccountDrillProps) {
  const { t } = useTranslation();
  const from = dateFrom || ALL_TIME_FROM;
  const to = dateTo || ALL_TIME_TO;
  const [tab, setTab] = useState<DrillTab>(initialTab);
  const [side, setSide] = useState<DrillSide | null>(initialSide);
  const [corr, setCorr] = useState<{ id: number; number: string } | null>(initialCorr);
  const [subkonto, setSubkonto] = useState<SubkontoFilter | null>(initialSubkonto);
  const [month, setMonth] = useState<{ from: string; to: string; label: string } | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [subkontoTypeId, setSubkontoTypeId] = useState<number | null>(null);
  const [showReversals, setShowReversals] = useState(false);
  const [byDay, setByDay] = useState(false);

  const period = { dateFrom: month?.from ?? from, dateTo: month?.to ?? to };
  const ledgerParams = {
    accountId,
    ...period,
    side,
    corrAccountId: corr?.id ?? null,
    subkontoTypeId: subkonto?.typeId ?? null,
    entityId: subkonto?.entityId ?? null,
    search: search.trim() || undefined,
    showReversals: showReversals || undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  // read on every tab: the cards above show the balance on the account's own side, which the ledger gives
  const ledger = useDrillLedger(ledgerParams, true);
  const analysis = useAccountAnalysis({ accountId, dateFrom: from, dateTo: to }, true);
  const types = useAccountSubkontoTypes(accountId);
  const activeType = subkontoTypeId ?? types.data?.[0]?.id ?? null;
  const balance = useSubkontoBalance({ accountId, subkontoTypeId: activeType, dateFrom: from, dateTo: to }, tab === "subkonto");
  const periods = useAccountPeriods({ accountId, dateFrom: from, dateTo: to, byDay: byDay || undefined }, tab === "months");

  const total = analysis.data?.total;
  const accountTitle = analysis.data ? `${analysis.data.accountNumber} ${analysis.data.accountName}` : (ledger.data ? `${ledger.data.accountCode} ${ledger.data.accountName}` : "");

  const showEntries = (patch: { side?: DrillSide | null; corr?: { id: number; number: string } | null; subkonto?: SubkontoFilter | null; month?: typeof month }) => {
    if ("side" in patch) setSide(patch.side ?? null);
    if ("corr" in patch) setCorr(patch.corr ?? null);
    if ("subkonto" in patch) setSubkonto(patch.subkonto ?? null);
    if ("month" in patch) setMonth(patch.month ?? null);
    setPage(1);
    setTab("entries");
  };

  const periodSwitcher = (
    <Segmented
      value={byDay ? "day" : "month"}
      onChange={(value) => setByDay(value === "day")}
      options={[
        { value: "month", label: t("app.accountDrill.byMonths") },
        { value: "day", label: t("app.accountDrill.byDays") },
      ]}
    />
  );

  const summary = total && (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <SummaryCard title={t("app.analyticReports.opening")} value={sideBalanceText(total.openingDebit - total.openingCredit, ledger.data?.accountTypeId ?? null, t)} />
      <SummaryCard
        title={t("app.accountDrill.debitTurnover")}
        value={money(total.debit) || "0"}
        tone="debit"
        active={side === "debit" && !corr && !subkonto}
        onClick={() => showEntries({ side: "debit", corr: null, subkonto: null })}
      />
      <SummaryCard
        title={t("app.accountDrill.creditTurnover")}
        value={money(total.credit) || "0"}
        tone="credit"
        active={side === "credit" && !corr && !subkonto}
        onClick={() => showEntries({ side: "credit", corr: null, subkonto: null })}
      />
      <SummaryCard title={t("app.analyticReports.closing")} value={sideBalanceText(total.closingDebit - total.closingCredit, ledger.data?.accountTypeId ?? null, t)} />
    </div>
  );

  return (
    <div className="space-y-3">
      {accountTitle && (
        <div className="text-sm text-secondary-text">
          <b className="text-text">{accountTitle}</b> ·{" "}
          {dateFrom || dateTo
            ? `${dateFrom ? dayjs(dateFrom).format("DD.MM.YYYY") : "…"} — ${dateTo ? dayjs(dateTo).format("DD.MM.YYYY") : "…"}`
            : t("app.accountDrill.allTime")}
        </div>
      )}
      {summary}
      <Tabs
        // not clipped: a clipping box would hold the tables' sticky titles inside it
        className="overflow-visible!"
        activeKey={tab}
        onChange={(key) => setTab(key as DrillTab)}
        items={[
          {
            key: "entries",
            label: t("app.accountDrill.entries"),
            children: (
              <EntriesTab
                ledger={ledger.data}
                loading={ledger.isFetching}
                params={ledgerParams}
                accountTitle={accountTitle}
                filters={
                  <>
                    {side && (
                      <Tag closable color={side === "debit" ? "green" : "orange"} onClose={() => showEntries({ side: null })}>
                        {t(side === "debit" ? "app.accountDrill.onlyDebit" : "app.accountDrill.onlyCredit")}
                      </Tag>
                    )}
                    {corr && (
                      <Tag closable color="blue" onClose={() => showEntries({ corr: null })}>
                        {t("app.accountDrill.corr")}: {corr.number}
                      </Tag>
                    )}
                    {subkonto && (
                      <Tag closable color="purple" onClose={() => showEntries({ subkonto: null })}>
                        {subkonto.label}
                      </Tag>
                    )}
                    {month && (
                      <Tag closable color="cyan" onClose={() => showEntries({ month: null })}>
                        {month.label}
                      </Tag>
                    )}
                  </>
                }
                search={search}
                onSearch={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                page={page}
                onPage={setPage}
                onCorr={(entry) =>
                  entry.corrAccountId && showEntries({ corr: { id: entry.corrAccountId, number: entry.corrAccountNumber ?? "" } })
                }
                showReversals={showReversals}
                onShowReversals={(value) => {
                  setShowReversals(value);
                  setPage(1);
                }}
              />
            ),
          },
          {
            key: "corr",
            label: t("app.accountDrill.correspondents"),
            children: (
              <CorrespondentsTab
                rows={analysis.data?.rows ?? []}
                loading={analysis.isFetching}
                onShow={(row, rowSide) => showEntries({ side: rowSide, corr: row.accountId ? { id: row.accountId, number: row.accountNumber } : null, subkonto: null })}
                onOpenAccount={onOpenAccount}
              />
            ),
          },
          {
            key: "subkonto",
            label: t("app.accountDrill.bySubkonto"),
            disabled: !types.isLoading && !types.data?.length,
            children: (
                <BalanceTable<SubkontoBalanceRow>
                  // another analytics is another list: its search and page start anew
                  key={activeType ?? 0}
                  switcher={(types.data?.length ?? 0) > 1 && (
                    <Segmented
                      value={activeType ?? undefined}
                      onChange={(value) => setSubkontoTypeId(Number(value))}
                      options={(types.data ?? []).map((x) => ({ value: x.id, label: x.name }))}
                    />
                  )}
                  rows={balance.data?.rows ?? []}
                  total={balance.data?.total}
                  loading={balance.isFetching}
                  rowKey={(row) => String(row.entityId)}
                  nameTitle={balance.data?.subkontoTypeName ?? ""}
                  name={(row) => row.name}
                  get={(row) => row.balance}
                  onRow={(row) =>
                    activeType &&
                    showEntries({
                      subkonto: { typeId: activeType, entityId: row.entityId, label: `${balance.data?.subkontoTypeName ?? ""}: ${row.name}` },
                      corr: null,
                    })
                  }
                />
            ),
          },
          {
            key: "months",
            label: t("app.accountDrill.byPeriods"),
            children: (
              byDay ? (
                <BalanceTable<{ date: string; balance: AnalyticBalance }>
                  switcher={periodSwitcher}
                  rows={periods.data?.days ?? []}
                  total={periods.data?.total}
                  loading={periods.isFetching}
                  rowKey={(row) => row.date}
                  nameTitle={t("app.analyticReports.date")}
                  name={(row) => dayjs(row.date).format("DD.MM.YYYY")}
                  get={(row) => row.balance}
                  onRow={(row) => {
                    const day = dayjs(row.date);
                    showEntries({ month: { from: day.format("YYYY-MM-DD"), to: day.format("YYYY-MM-DD"), label: day.format("DD.MM.YYYY") } });
                  }}
                />
              ) : (
              <BalanceTable<{ year: number; month: number; balance: AnalyticBalance }>
                switcher={periodSwitcher}
                rows={periods.data?.months ?? []}
                total={periods.data?.total}
                loading={periods.isFetching}
                rowKey={(row) => `${row.year}-${row.month}`}
                nameTitle={t("app.accountDrill.month")}
                name={(row) => dayjs(new Date(row.year, row.month - 1, 1)).format("MM.YYYY")}
                get={(row) => row.balance}
                onRow={(row) => {
                  const start = dayjs(new Date(row.year, row.month - 1, 1));
                  const end = start.endOf("month");
                  showEntries({
                    month: {
                      from: (start.isBefore(dayjs(from)) ? dayjs(from) : start).format("YYYY-MM-DD"),
                      to: (end.isAfter(dayjs(to)) ? dayjs(to) : end).format("YYYY-MM-DD"),
                      label: start.format("MM.YYYY"),
                    },
                  });
                }}
              />
              )
            ),
          },
        ]}
      />
    </div>
  );
}

function SummaryCard({ title, value, tone, active, onClick }: { title: string; value: string; tone?: "debit" | "credit"; active?: boolean; onClick?: () => void }) {
  const color = tone === "debit" ? "text-success" : tone === "credit" ? "text-warning" : "text-text";
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className={`rounded-md border px-3 py-2 text-left transition ${active ? "border-primary bg-primary/5" : "border-border"} ${onClick ? "cursor-pointer hover:border-primary" : "cursor-default"}`}
    >
      <div className="text-xs text-secondary-text">{title}</div>
      <div className={`text-base font-semibold tabular-nums ${color}`}>{value}</div>
    </button>
  );
}

/** A row of the card: an entry, or the opening balance standing at its top (1C «Сальдо на начало»). */
type CardRow = DrillEntry | { kind: "opening"; id: "opening" };
const isOpening = (row: CardRow): row is { kind: "opening"; id: "opening" } => "kind" in row;

function EntriesTab({
  ledger,
  loading,
  params,
  accountTitle,
  filters,
  search,
  onSearch,
  page,
  onPage,
  onCorr,
  showReversals,
  onShowReversals,
}: {
  ledger?: DrillLedger;
  loading: boolean;
  params: Record<string, unknown>;
  accountTitle: string;
  filters: React.ReactNode;
  search: string;
  onSearch: (value: string) => void;
  page: number;
  onPage: (page: number) => void;
  onCorr: (entry: DrillEntry) => void;
  showReversals: boolean;
  onShowReversals: (value: boolean) => void;
}) {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState(false);
  const partial = ledger?.partial ?? false;
  const typeId = ledger?.accountTypeId ?? null;

  // laid out as 1C's «Карточка счета»: the analytics of each side, the debit and the credit each with its
  // account and sum (the sum on this account's side), the running balance on the account's own side
  const columns = useMemo<ColumnsType<CardRow>>(() => {
    const own = (row: DrillEntry) => row.accountNumber ?? ledger?.accountCode ?? "";
    const corrLink = (row: DrillEntry) =>
      row.corrAccountNumber ? (
        <Tooltip title={row.corrAccountName}>
          <button type="button" className="font-medium text-primary hover:underline" onClick={() => onCorr(row)}>
            {row.corrAccountNumber}
          </button>
        </Tooltip>
      ) : (
        "—"
      );
    const isDebit = (row: DrillEntry) => row.debit !== 0;
    return [
      {
        title: t("app.analyticReports.date"),
        width: 96,
        onCell: (row) => (isOpening(row) ? { colSpan: 8 } : {}),
        render: (_, row) =>
          isOpening(row) ? (
            <span className="font-semibold">{t("app.analyticReports.opening")}</span>
          ) : (
            dayjs(row.postingDate).format("DD.MM.YYYY")
          ),
      },
      {
        title: t("app.accountDrill.document"),
        width: 230,
        onCell: (row) => (isOpening(row) ? { colSpan: 0 } : {}),
        render: (_, row) => {
          if (isOpening(row)) return null;
          const label = `${row.documentType}${row.documentNumber ? ` №${row.documentNumber}` : ""}`;
          const path = documentRoute(row.documentTypeId, row.documentId);
          return (
            <div className={row.isReversal ? "italic text-secondary-text" : ""}>
              {path ? (
                <Link to={path} className="text-primary hover:underline">
                  {label}
                </Link>
              ) : (
                label
              )}
              {row.isReversal && <Tag className="ml-1">{t("app.accountDrill.storno")}</Tag>}
              {row.description && <div className="text-xs text-secondary-text">{row.description}</div>}
            </div>
          );
        },
      },
      {
        title: t("app.accountDrill.analyticsDt"),
        width: 200,
        onCell: (row) => (isOpening(row) ? { colSpan: 0 } : {}),
        render: (_, row) =>
          isOpening(row) ? null : <span className="text-xs">{(isDebit(row) ? row.analytics : row.corrAnalytics) ?? ""}</span>,
      },
      {
        title: t("app.accountDrill.analyticsKt"),
        width: 200,
        onCell: (row) => (isOpening(row) ? { colSpan: 0 } : {}),
        render: (_, row) =>
          isOpening(row) ? null : <span className="text-xs">{(isDebit(row) ? row.corrAnalytics : row.analytics) ?? ""}</span>,
      },
      {
        title: t("app.analyticReports.debit"),
        children: [
          {
            title: t("app.accountDrill.account"),
            width: 80,
            onCell: (row: CardRow) => (isOpening(row) ? { colSpan: 0 } : {}),
            render: (_: unknown, row: CardRow) => (isOpening(row) ? null : isDebit(row) ? own(row) : corrLink(row)),
          },
          {
            title: t("app.accountDrill.amount"),
            width: 130,
            align: "right" as const,
            onCell: (row: CardRow) => (isOpening(row) ? { colSpan: 0 } : {}),
            render: (_: unknown, row: CardRow) =>
              isOpening(row) || !isDebit(row) ? null : (
                <div className={`tabular-nums ${row.debit < 0 ? "text-danger" : "text-success"}`}>
                  {money(row.debit)}
                  <Extra row={row} />
                </div>
              ),
          },
        ],
      },
      {
        title: t("app.analyticReports.credit"),
        children: [
          {
            title: t("app.accountDrill.account"),
            width: 80,
            onCell: (row: CardRow) => (isOpening(row) ? { colSpan: 0 } : {}),
            render: (_: unknown, row: CardRow) => (isOpening(row) ? null : isDebit(row) ? corrLink(row) : own(row)),
          },
          {
            title: t("app.accountDrill.amount"),
            width: 130,
            align: "right" as const,
            onCell: (row: CardRow) => (isOpening(row) ? { colSpan: 0 } : {}),
            render: (_: unknown, row: CardRow) =>
              isOpening(row) || isDebit(row) ? null : (
                <div className={`tabular-nums ${row.credit < 0 ? "text-danger" : "text-warning"}`}>
                  {money(row.credit)}
                  <Extra row={row} />
                </div>
              ),
          },
        ],
      },
      ...(partial
        ? []
        : [
            {
              title: t("app.accountDrill.currentBalance"),
              width: 160,
              align: "right" as const,
              render: (_: unknown, row: CardRow) => (
                <SideBalance value={isOpening(row) ? (ledger?.openingBalance ?? 0) : row.runningBalance} typeId={typeId} />
              ),
            },
          ]),
    ];
  }, [ledger?.accountCode, ledger?.openingBalance, onCorr, partial, t, typeId]);

  const rows: CardRow[] = [
    ...(!partial && page === 1 && ledger ? [{ kind: "opening" as const, id: "opening" as const }] : []),
    ...(ledger?.transactions ?? []),
  ];

  const outputTable = async (): Promise<ReportTable | null> => {
    setExporting(true);
    try {
      // every entry, a part at a time: a long account is exported whole, not cut at one request's size
      const EXPORT_PAGE = 5000;
      const all = await getJson<DrillLedger>("/register/ledger", { ...params, page: 1, pageSize: EXPORT_PAGE });
      for (let next = 2; all.transactions.length < all.totalCount; next++) {
        const part = await getJson<DrillLedger>("/register/ledger", { ...params, page: next, pageSize: EXPORT_PAGE });
        if (part.transactions.length === 0) break;
        all.transactions.push(...part.transactions);
      }
      const side = (value: number) => sideBalanceText(value, all.accountTypeId ?? null, t);
      const rows = all.transactions.map((row) => {
        const debit = row.debit !== 0;
        const own = row.accountNumber ?? all.accountCode;
        return [
          dayjs(row.postingDate).format("DD.MM.YYYY"),
          [`${row.documentType}${row.documentNumber ? ` №${row.documentNumber}` : ""}`, row.description].filter(Boolean).join("\n"),
          (debit ? row.analytics : row.corrAnalytics) ?? "",
          (debit ? row.corrAnalytics : row.analytics) ?? "",
          debit ? own : (row.corrAccountNumber ?? ""),
          debit ? row.debit : null,
          debit ? (row.corrAccountNumber ?? "") : own,
          debit ? null : row.credit,
          ...(all.partial ? [] : [side(row.runningBalance)]),
        ];
      });
      return {
        fileName: `hisob-kartochkasi-${all.accountCode}`,
        title: `${t("app.accountDrill.cardTitle")}: ${accountTitle}`,
        headerLines: [`${dayjs(String(params.dateFrom)).format("DD.MM.YYYY")} — ${dayjs(String(params.dateTo)).format("DD.MM.YYYY")}`],
        columns: [
          t("app.analyticReports.date"),
          t("app.accountDrill.document"),
          t("app.accountDrill.analyticsDt"),
          t("app.accountDrill.analyticsKt"),
          `${t("app.analyticReports.debit")}: ${t("app.accountDrill.account")}`,
          `${t("app.analyticReports.debit")}: ${t("app.accountDrill.amount")}`,
          `${t("app.analyticReports.credit")}: ${t("app.accountDrill.account")}`,
          `${t("app.analyticReports.credit")}: ${t("app.accountDrill.amount")}`,
          ...(all.partial ? [] : [t("app.accountDrill.currentBalance")]),
        ],
        rows: [
          [t("app.analyticReports.opening"), "", "", "", "", null, "", null, ...(all.partial ? [] : [side(all.openingBalance)])],
          ...rows,
          [t("app.accountDrill.turnoverAndClosing"), "", "", "", "", all.totalDebit, "", all.totalCredit, ...(all.partial ? [] : [side(all.closingBalance)])],
        ],
        boldRows: [0, rows.length + 1],
      };
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          allowClear
          className="w-64!"
          prefix={<Search className="size-4 text-secondary-text" />}
          placeholder={t("app.accountDrill.searchPlaceholder")}
          defaultValue={search}
          onPressEnter={(event) => onSearch((event.target as HTMLInputElement).value)}
          onChange={(event) => !event.target.value && onSearch("")}
        />
        {filters}
        <Tooltip title={t("app.accountDrill.showReversalsHint")}>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-secondary-text">
            <Switch size="small" checked={showReversals} onChange={onShowReversals} />
            {t("app.accountDrill.showReversals")}
          </label>
        </Tooltip>
        <div className="ml-auto flex gap-2">
          <Button
            icon={<FileSpreadsheet className="size-4 text-success" />}
            loading={exporting}
            disabled={!ledger?.totalCount}
            onClick={() => void outputTable().then((table) => table && exportReportTable(table))}
          >
            Excel
          </Button>
          <Button
            icon={<Printer className="size-4" />}
            loading={exporting}
            disabled={!ledger?.totalCount}
            onClick={() => void outputTable().then((table) => table && printReportTable(table))}
          >
            {t("app.accountDrill.print")}
          </Button>
        </div>
      </div>
      {partial && <div className="text-xs text-secondary-text">{t("app.accountDrill.partialHint")}</div>}
      <Table<CardRow>
        size="small"
        bordered
        rowKey={(row) => (isOpening(row) ? "opening" : `${row.id}-${row.debit !== 0 ? "d" : "c"}`)}
        rowClassName={(row) => (isOpening(row) ? "bg-surface-muted" : row.isReversal ? "opacity-70" : "")}
        loading={loading}
        columns={columns}
        dataSource={rows}
        locale={{ emptyText: <Empty description={t("app.accountDrill.noEntries")} /> }}
        scroll={{ x: 1150 }}
        // the server pages the entries; the opening row on page 1 is extra, so the table itself does not page
        // (it would cut the page's last entry to keep 50 rows)
        pagination={false}
        summary={() =>
          ledger ? (
            <Table.Summary.Row className="bg-surface-muted font-semibold">
              <Table.Summary.Cell index={0} colSpan={5}>
                {partial ? t("app.analyticReports.total") : t("app.accountDrill.turnoverAndClosing")}
              </Table.Summary.Cell>
              <Table.Summary.Cell index={5} align="right">
                <span className="tabular-nums text-success">{money(ledger.totalDebit) || "0"}</span>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={6} />
              <Table.Summary.Cell index={7} align="right">
                <span className="tabular-nums text-warning">{money(ledger.totalCredit) || "0"}</span>
              </Table.Summary.Cell>
              {!partial && (
                <Table.Summary.Cell index={8} align="right">
                  <SideBalance value={ledger.closingBalance} typeId={typeId} />
                </Table.Summary.Cell>
              )}
            </Table.Summary.Row>
          ) : null
        }
      />
      {(ledger?.totalCount ?? 0) > 0 && (
        <div className="flex justify-end">
          <Pagination
            size="small"
            current={page}
            pageSize={PAGE_SIZE}
            total={ledger?.totalCount ?? 0}
            showSizeChanger={false}
            onChange={onPage}
            showTotal={(count) => t("app.accountDrill.entriesCount", { count })}
          />
        </div>
      )}
    </div>
  );
}

/**
 * A balance on the account's own side, as 1C's card and trial balance show it: an active account's in
 * the debit — below zero with a minus, in red (4610 «Д -2 600 000»); a passive one's in the credit; an
 * active-passive one's on the side of its sign.
 */
function sideBalance(net: number, typeId: number | null): { side: "dt" | "kt"; value: number } {
  if (typeId === ACTIVE || typeId === COUNTER_PASSIVE) return { side: "dt", value: net };
  if (typeId === PASSIVE || typeId === COUNTER_ACTIVE) return { side: "kt", value: -net };
  return net >= 0 ? { side: "dt", value: net } : { side: "kt", value: -net };
}

const ACTIVE = 1;
const PASSIVE = 2;
const COUNTER_ACTIVE = 4;
const COUNTER_PASSIVE = 5;

function sideBalanceText(net: number, typeId: number | null, t: (key: string) => string) {
  if (net === 0) return "0";
  const { side, value } = sideBalance(net, typeId);
  return `${t(side === "dt" ? "app.accountDrill.dt" : "app.accountDrill.kt")} ${value < 0 ? "-" : ""}${numberSpacing(Math.abs(value), undefined, true)}`;
}

function SideBalance({ value, typeId }: { value: number; typeId: number | null }) {
  const { t } = useTranslation();
  const negative = value !== 0 && sideBalance(value, typeId).value < 0;
  return <span className={`whitespace-nowrap tabular-nums ${negative ? "font-medium text-danger" : ""}`}>{sideBalanceText(value, typeId, t)}</span>;
}

/** The quantity and the currency amount of an entry, under its sum. */
function Extra({ row }: { row: DrillEntry }) {
  const parts = [
    row.quantity ? `${Number(row.quantity)}` : null,
    row.currencyAmount ? `${numberSpacing(row.currencyAmount, undefined, true)} ${row.currency}` : null,
  ].filter(Boolean);
  return parts.length ? <div className="text-xs text-secondary-text">{parts.join(" · ")}</div> : null;
}

function CorrespondentsTab({
  rows,
  loading,
  onShow,
  onOpenAccount,
}: {
  rows: AccountAnalysisRow[];
  loading: boolean;
  onShow: (row: AccountAnalysisRow, side: DrillSide) => void;
  onOpenAccount: (accountId: number, label: string) => void;
}) {
  const { t } = useTranslation();
  const table = (rowSide: DrillSide) => {
    const list = rows
      .filter((row) => (rowSide === "debit" ? row.debit : row.credit) !== 0)
      .sort((a, b) => (rowSide === "debit" ? b.debit - a.debit : b.credit - a.credit));
    const sum = list.reduce((s, row) => s + (rowSide === "debit" ? row.debit : row.credit), 0);
    const columns: ColumnsType<AccountAnalysisRow> = [
      {
        title: t("app.accountDrill.account"),
        render: (_, row) => (
          <div className="flex items-start gap-1">
            <div className="min-w-0">
              <b>{row.accountNumber}</b> <span className="text-secondary-text">{row.accountName}</span>
            </div>
            {row.accountId && (
              <Tooltip title={t("app.accountDrill.openAccount")}>
                <Button
                  size="small"
                  type="text"
                  icon={<ExternalLink className="size-3.5" />}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenAccount(row.accountId!, `${row.accountNumber} ${row.accountName}`);
                  }}
                />
              </Tooltip>
            )}
          </div>
        ),
      },
      {
        title: t("app.accountDrill.amount"),
        width: 150,
        align: "right",
        render: (_, row) => <span className="tabular-nums">{money(rowSide === "debit" ? row.debit : row.credit)}</span>,
      },
      {
        title: "%",
        width: 60,
        align: "right",
        render: (_, row) => (sum ? `${Math.round(((rowSide === "debit" ? row.debit : row.credit) / sum) * 1000) / 10}` : ""),
      },
    ];
    return (
      <div className="min-w-0 flex-1">
        <div className={`mb-1 flex items-center gap-1 font-semibold ${rowSide === "debit" ? "text-success" : "text-warning"}`}>
          {rowSide === "debit" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
          {t(rowSide === "debit" ? "app.accountDrill.cameFrom" : "app.accountDrill.wentTo")}
          <span className="ml-auto tabular-nums">{money(sum)}</span>
        </div>
        <Table<AccountAnalysisRow>
          size="small"
          bordered
          rowKey={(row) => `${row.accountNumber}-${rowSide}`}
          loading={loading}
          columns={columns}
          dataSource={list}
          pagination={false}
          onRow={(row) => ({ onClick: () => onShow(row, rowSide), className: "cursor-pointer" })}
          locale={{ emptyText: <Empty description={t("app.accountDrill.noTurnover")} /> }}
        />
      </div>
    );
  };
  return (
    <div className="space-y-2">
      <div className="text-xs text-secondary-text">{t("app.accountDrill.corrHint")}</div>
      <div className="flex flex-col gap-4 xl:flex-row">
        {table("debit")}
        {table("credit")}
      </div>
    </div>
  );
}

const BALANCE_PAGE_SIZE = 100;

function BalanceTable<T extends object>({
  switcher,
  rows,
  total,
  loading,
  rowKey,
  nameTitle,
  name,
  get,
  onRow,
}: {
  /** What the list is cut by (the analytics, months or days): stands at the left of the search. */
  switcher?: ReactNode;
  rows: T[];
  total?: AnalyticBalance;
  loading: boolean;
  rowKey: (row: T) => string;
  nameTitle: string;
  name: (row: T) => string;
  get: (row: T) => AnalyticBalance;
  onRow: (row: T) => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const needle = foldUz(search);
  const shown = needle ? rows.filter((row) => foldUz(name(row)).includes(needle)) : rows;
  const amount = (value: number, tone: string) => <span className={`whitespace-nowrap tabular-nums ${tone}`}>{money(value)}</span>;
  // the turnover is coloured by its side; the balances stay plain, so the eye finds each group
  const pair = (debit: (b: AnalyticBalance) => number, credit: (b: AnalyticBalance) => number, title: string, debitTone = "", creditTone = "") => ({
    title,
    children: [
      { title: t("app.analyticReports.debit"), width: 160, align: "right" as const, render: (_: unknown, row: T) => amount(debit(get(row)), debitTone) },
      { title: t("app.analyticReports.credit"), width: 160, align: "right" as const, render: (_: unknown, row: T) => amount(credit(get(row)), creditTone) },
    ],
  });
  const columns: ColumnsType<T> = [
    { title: nameTitle, render: (_, row) => <span className="group-hover/row:text-blue-600">{name(row)}</span> },
    pair((b) => b.openingDebit, (b) => b.openingCredit, t("app.analyticReports.opening")),
    pair((b) => b.debit, (b) => b.credit, t("app.analyticReports.turnover"), "text-success", "text-warning"),
    pair((b) => b.closingDebit, (b) => b.closingCredit, t("app.analyticReports.closing"), "font-medium", "font-medium"),
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {switcher}
        {rows.length > 15 && (
          <Input
            allowClear
            className="ml-auto w-64!"
            prefix={<Search className="size-4 text-secondary-text" />}
            placeholder={t("app.accountDrill.searchRows")}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        )}
      </div>
      {loading && !rows.length ? (
        <Spin className="block py-8" />
      ) : (
        <Table<T>
          size="small"
          bordered
          rowKey={rowKey}
          loading={loading}
          columns={columns}
          dataSource={shown}
          pagination={
            shown.length > BALANCE_PAGE_SIZE && {
              size: "small",
              current: page,
              pageSize: BALANCE_PAGE_SIZE,
              showSizeChanger: false,
              onChange: setPage,
              showTotal: (count) => t("app.accountDrill.rowsCount", { count }),
            }
          }
          sticky={{ offsetHeader: 0 }}
          scroll={{ x: 1180 }}
          onRow={(row) => ({ onClick: () => onRow(row), className: "group/row cursor-pointer" })}
          locale={{ emptyText: <Empty description={t(needle ? "app.accountDrill.nothingFound" : "app.accountDrill.noTurnover")} /> }}
          // the account's total stays in sight; a search shows part of the rows, so it has no total
          summary={() =>
            total && !needle ? (
              <Table.Summary fixed>
                <Table.Summary.Row className="bg-surface-muted font-semibold">
                  <Table.Summary.Cell index={0}>{t("app.analyticReports.total")}</Table.Summary.Cell>
                  {(["openingDebit", "openingCredit", "debit", "credit", "closingDebit", "closingCredit"] as const).map((key, index) => (
                    <Table.Summary.Cell key={key} index={index + 1} align="right">
                      <span className="whitespace-nowrap tabular-nums">{money(total[key])}</span>
                    </Table.Summary.Cell>
                  ))}
                </Table.Summary.Row>
              </Table.Summary>
            ) : null
          }
        />
      )}
    </div>
  );
}
