import { filterByLabel } from "@/shared/utils/foldUz";
import { useEffect, useState } from "react";
import { Alert, Button, DatePicker, Empty, Segmented, Select, Spin, Switch, Table, Tabs } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { FileSpreadsheet, Printer, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { documentRoute } from "@/shared/constants/documentRoutes";
import ContractSelect from "@/components/fields/ContractSelect";
import SelectCustom from "@/components/fields/SelectCustom";
import {
  chartAccountOptionLabel,
  chartAccountSelectedLabel,
  counterpartySelectDisplayConfig,
  selectListEndpoints,
} from "@/shared/constants/selectLists";
import { usePersistedState, useScopedStorageKey } from "@/shared/persistence/usePersistedState";
import { numberSpacing } from "@/utils/utils";
import AccountingReportPageShell from "../accounting-report/components/AccountingReportPageShell";
import { exportForm } from "../regulated-forms/shared";
import {
  useAccountAnalysis,
  useAccountSubkontoTypes,
  useChessSheet,
  useGeneralLedger,
  useReconciliationAct,
  useSubkontoAnalysis,
  useSubkontoBalance,
  useSubkontoCard,
  useSubkontoKinds,
  useSubkontoTurnovers,
  type AccountAnalysisRow,
  type AnalyticBalance,
  type ChessSheet,
  type GeneralLedgerAccount,
  type SubkontoBalanceRow,
  type SubkontoCardRow,
} from "./api";
import ReconciliationActSheet, { exportActSheet, printActSheet, type ActLanguage } from "./ReconciliationActSheet";
import { REPORT_KINDS } from "@/app/navigation/pageTabs";
import { useAccountPeriods } from "../account-analysis/api";
import AccountDrillPanel, { type DrillTarget } from "../account-analysis/AccountDrillPanel";
import { AccountDiagram, diagramPoints, DrillAmount, SubkontoAnalysisTable, SubkontoTurnoversTable, SummaryEntriesTable, type DiagramMetric } from "./MoreReports";

type ReportKind = (typeof REPORT_KINDS)[number];

interface State {
  report: ReportKind;
  dateFrom: string;
  dateTo: string;
  accountId: number | null;
  subkontoTypeId: number | null;
  entityId: number | null;
  detailed: boolean;
  counterpartyId?: number | null;
  contractId?: number | null;
  correspondentTypeId?: number | null;
  byDay?: boolean;
  metric?: DiagramMetric;
  /** The language the reconciliation act is written in; the page's own when not chosen. */
  actLanguage?: ActLanguage;
  /** Whether the counterparty's side repeats the documents (1C fills it so), else it is left for it to write. */
  actFill?: boolean;
}

const money = (value: number | null | undefined) => (value ? numberSpacing(value, undefined, true) : "");
const num = (value: number | null | undefined) => <span className="tabular-nums">{money(value)}</span>;
const bold = (value: number | null | undefined) => <span className="font-semibold tabular-nums">{money(value)}</span>;
/** An amount that opens the entries behind it; plain when there is nothing to open. */
const drillNum = (value: number | null | undefined, open?: () => void) =>
  value && open ? <DrillAmount onClick={open}>{num(value)}</DrillAmount> : num(value);
/** A running balance on the side it stands, as 1C shows «Сальдо»: the amount and Dt or Kt. */
const sided = (value: number | null | undefined, debitLabel: string, creditLabel: string) =>
  value ? (
    <span className="tabular-nums">
      {money(Math.abs(value))} <span className="text-secondary-text">{value > 0 ? debitLabel : creditLabel}</span>
    </span>
  ) : (
    "—"
  );

/** The six columns of a balance: opening, turnovers and closing, each on the debit and the credit. */
const balanceColumns = <T,>(
  t: (key: string) => string,
  get: (row: T) => AnalyticBalance,
  /** Opens the entries behind a turnover, when the row has any to open. */
  open?: (row: T, side: "debit" | "credit") => (() => void) | undefined,
): ColumnsType<T> => [
  {
    title: t("app.analyticReports.opening"),
    children: [
      { title: t("app.analyticReports.debit"), width: 140, align: "right", render: (_, row) => num(get(row).openingDebit) },
      { title: t("app.analyticReports.credit"), width: 140, align: "right", render: (_, row) => num(get(row).openingCredit) },
    ],
  },
  {
    title: t("app.analyticReports.turnover"),
    children: [
      { title: t("app.analyticReports.debit"), width: 140, align: "right", render: (_, row) => drillNum(get(row).debit, open?.(row, "debit")) },
      { title: t("app.analyticReports.credit"), width: 140, align: "right", render: (_, row) => drillNum(get(row).credit, open?.(row, "credit")) },
    ],
  },
  {
    title: t("app.analyticReports.closing"),
    children: [
      { title: t("app.analyticReports.debit"), width: 140, align: "right", render: (_, row) => num(get(row).closingDebit) },
      { title: t("app.analyticReports.credit"), width: 140, align: "right", render: (_, row) => num(get(row).closingCredit) },
    ],
  },
];

/** A month of the report, cut to its period: the first and the last month may be partial. */
const monthWithin = (year: number, month: number, from: string, to: string) => {
  const start = dayjs(new Date(year, month - 1, 1));
  const first = start.format("YYYY-MM-DD");
  const last = start.endOf("month").format("YYYY-MM-DD");
  return { dateFrom: first < from ? from : first, dateTo: last > to ? to : last };
};

const balanceCells = (b: AnalyticBalance) => [b.openingDebit, b.openingCredit, b.debit, b.credit, b.closingDebit, b.closingCredit];

function TotalRow({ label, values, offset = 1 }: { label: string; values: (number | null)[]; offset?: number }) {
  return (
    <Table.Summary.Row className="bg-primary-bg">
      <Table.Summary.Cell index={0} colSpan={offset}>
        <span className="font-semibold">{label}</span>
      </Table.Summary.Cell>
      {values.map((value, index) => (
        <Table.Summary.Cell key={index} index={index + offset} align="right">
          {bold(value)}
        </Table.Summary.Cell>
      ))}
    </Table.Summary.Row>
  );
}

/** 1C's analytic reports: by analytics, account analysis, analytics card, general ledger and chess sheet. */
export default function AnalyticReportsPage() {
  const { t, i18n } = useTranslation();
  const key = useScopedStorageKey("report-state", "analytic-reports");
  const [state, setState] = usePersistedState<State>(
    key,
    {
      report: "subkonto-balance",
      dateFrom: dayjs().startOf("month").format("YYYY-MM-DD"),
      dateTo: dayjs().format("YYYY-MM-DD"),
      accountId: null,
      subkontoTypeId: null,
      entityId: null,
      detailed: false,
    },
    { debounceMs: 0 },
  );
  const set = (patch: Partial<State>) => setState({ ...state, ...patch });
  // opened from a counterparty's card: its reconciliation act over the whole history to today
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const counterpartyId = Number(searchParams.get("counterpartyId"));
    const asked = REPORT_KINDS.find((kind) => kind === searchParams.get("report"));
    if (!asked) return;
    // a link to one of the reports: opened with what was chosen in it last
    if (asked !== "reconciliation-act") {
      setState({ ...state, report: asked });
      setSearchParams({}, { replace: true });
      return;
    }
    // from the menu: the act looked at last, or a new one from the start of the year
    if (!(counterpartyId > 0)) {
      setState({
        ...state,
        report: "reconciliation-act",
        ...(state.counterpartyId ? {} : { dateFrom: dayjs().startOf("year").format("YYYY-MM-DD"), dateTo: dayjs().format("YYYY-MM-DD") }),
      });
      setSearchParams({}, { replace: true });
      return;
    }
    setState({
      ...state,
      report: "reconciliation-act",
      counterpartyId,
      contractId: null,
      dateFrom: dayjs().startOf("year").format("YYYY-MM-DD"),
      dateTo: dayjs().format("YYYY-MM-DD"),
    });
    setSearchParams({}, { replace: true });
    // only the link that opened the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  const period = { dateFrom: state.dateFrom, dateTo: state.dateTo };
  const actLanguage: ActLanguage = state.actLanguage ?? (["ru", "en"].includes(i18n.language) ? (i18n.language as ActLanguage) : "uz");
  // the entries behind an amount of the report, on a panel beside it (1C «расшифровка»)
  const [drill, setDrill] = useState<DrillTarget | null>(null);
  /** The entries of a pair of accounts of the chess sheet. */
  const openPair = (sheet: ChessSheet | undefined, debit: string, credit: string) => {
    const from = sheet?.debitAccounts.find((x) => x.number === debit);
    const to = sheet?.creditAccounts.find((x) => x.number === credit);
    if (from && to) setDrill({ accountId: from.accountId, label: `${from.number} ${from.name}`, side: "debit", corr: { id: to.accountId, number: to.number } });
  };
  const types = useAccountSubkontoTypes(state.report === "subkonto-balance" ? state.accountId : null);

  const balance = useSubkontoBalance({ ...period, accountId: state.accountId, subkontoTypeId: state.subkontoTypeId }, state.report === "subkonto-balance");
  const analysis = useAccountAnalysis({ ...period, accountId: state.accountId }, state.report === "account-analysis");
  const card = useSubkontoCard(
    { ...period, subkontoTypeId: state.subkontoTypeId, entityId: state.entityId, accountId: state.accountId },
    state.report === "subkonto-card",
  );
  const ledger = useGeneralLedger({ ...period, detailed: state.detailed }, state.report === "general-ledger");
  const chess = useChessSheet({ ...period, detailed: state.detailed }, state.report === "chess-sheet");
  const kinds = useSubkontoKinds(state.report === "subkonto-analysis" || state.report === "subkonto-turnovers");
  const subkontoAnalysis = useSubkontoAnalysis(
    { ...period, subkontoTypeId: state.subkontoTypeId, detailed: state.detailed },
    state.report === "subkonto-analysis",
  );
  const subkontoTurnovers = useSubkontoTurnovers(
    { ...period, subkontoTypeId: state.subkontoTypeId, correspondentSubkontoTypeId: state.correspondentTypeId ?? null },
    state.report === "subkonto-turnovers",
  );
  // the pairs are always of the accounts as kept, as 1C lists them
  const summaryEntries = useChessSheet({ ...period, detailed: true }, state.report === "summary-entries");
  const byDay = state.byDay ?? false;
  const diagram = useAccountPeriods({ ...period, accountId: state.accountId ?? 0, byDay }, state.report === "diagram");
  const reconciliation = useReconciliationAct(
    { ...period, counterpartyId: state.counterpartyId ?? null, contractId: state.contractId ?? null },
    state.report === "reconciliation-act",
  );
  const active = {
    "subkonto-balance": balance,
    "account-analysis": analysis,
    "subkonto-card": card,
    "general-ledger": ledger,
    "chess-sheet": chess,
    "reconciliation-act": reconciliation,
    "subkonto-analysis": subkontoAnalysis,
    "subkonto-turnovers": subkontoTurnovers,
    "summary-entries": summaryEntries,
    diagram,
  }[state.report];
  const periodText = `${dayjs(state.dateFrom).format("DD.MM.YYYY")} — ${dayjs(state.dateTo).format("DD.MM.YYYY")}`;

  const balanceHeaders = [
    `${t("app.analyticReports.opening")}: ${t("app.analyticReports.debit")}`,
    `${t("app.analyticReports.opening")}: ${t("app.analyticReports.credit")}`,
    `${t("app.analyticReports.turnover")}: ${t("app.analyticReports.debit")}`,
    `${t("app.analyticReports.turnover")}: ${t("app.analyticReports.credit")}`,
    `${t("app.analyticReports.closing")}: ${t("app.analyticReports.debit")}`,
    `${t("app.analyticReports.closing")}: ${t("app.analyticReports.credit")}`,
  ];

  const handleExport = () => {
    const file = `${state.report}-${state.dateFrom}-${state.dateTo}.xlsx`;
    const title = t(`app.analyticReports.kinds.${state.report}`);
    if (state.report === "subkonto-balance" && balance.data) {
      const d = balance.data;
      exportForm(file, [title, `${d.accountNumber} ${d.accountName} · ${d.subkontoTypeName}`, periodText], [d.subkontoTypeName, ...balanceHeaders], [
        ...d.rows.map((x) => [x.name, ...balanceCells(x.balance)]),
        [t("app.analyticReports.total"), ...balanceCells(d.total)],
      ]);
    } else if (state.report === "account-analysis" && analysis.data) {
      const d = analysis.data;
      exportForm(file, [title, `${d.accountNumber} ${d.accountName}`, periodText], [t("app.analyticReports.correspondent"), t("app.analyticReports.debit"), t("app.analyticReports.credit")], [
        [t("app.analyticReports.opening"), d.total.openingDebit, d.total.openingCredit],
        ...d.rows.map((x) => [`${x.accountNumber} ${x.accountName}`, x.debit, x.credit]),
        [t("app.analyticReports.turnover"), d.total.debit, d.total.credit],
        [t("app.analyticReports.closing"), d.total.closingDebit, d.total.closingCredit],
      ]);
    } else if (state.report === "subkonto-card" && card.data) {
      const d = card.data;
      exportForm(
        file,
        [title, `${d.subkontoTypeName}: ${d.name}`, periodText],
        [
          t("app.analyticReports.date"),
          t("app.analyticReports.document"),
          t("app.analyticReports.content"),
          t("app.analyticReports.debitAccount"),
          t("app.analyticReports.creditAccount"),
          t("app.analyticReports.debit"),
          t("app.analyticReports.credit"),
          t("app.analyticReports.balance"),
        ],
        [
          [t("app.analyticReports.opening"), "", "", "", "", null, null, d.openingBalance],
          ...d.rows.map((x) => [dayjs(x.date).format("DD.MM.YYYY"), `${x.documentType ?? ""} ${x.number ?? ""}`, x.content, x.debitAccount, x.creditAccount, x.debit, x.credit, x.balance]),
          [t("app.analyticReports.closing"), "", "", "", "", d.totalDebit, d.totalCredit, d.closingBalance],
        ],
      );
    } else if (state.report === "general-ledger" && ledger.data) {
      const d = ledger.data;
      exportForm(file, [title, periodText], [t("app.analyticReports.account"), t("app.analyticReports.period"), ...balanceHeaders], [
        ...d.accounts.flatMap((a) => [
          [`${a.accountNumber} ${a.accountName}`, t("app.analyticReports.total"), ...balanceCells(a.total)],
          ...a.months.map((m) => ["", dayjs(new Date(m.year, m.month - 1, 1)).format("MMMM YYYY"), ...balanceCells(m.balance)]),
        ]),
        [t("app.analyticReports.total"), "", ...balanceCells(d.total)],
      ]);
    } else if (state.report === "reconciliation-act" && reconciliation.data) {
      exportActSheet(reconciliation.data, actLanguage, state.actFill ?? true, i18n.getFixedT(actLanguage) as never, file);
    } else if (state.report === "subkonto-analysis" && subkontoAnalysis.data) {
      const d = subkontoAnalysis.data;
      exportForm(file, [title, d.subkontoTypeName, periodText], [d.subkontoTypeName, t("app.analyticReports.account"), ...balanceHeaders], [
        ...d.rows.flatMap((x) => [
          [x.name, "", ...balanceCells(x.balance)],
          ...x.accounts.map((a) => ["", `${a.accountNumber} ${a.accountName}`, ...balanceCells(a.balance)]),
        ]),
        [t("app.analyticReports.total"), "", ...balanceCells(d.total)],
      ]);
    } else if (state.report === "subkonto-turnovers" && subkontoTurnovers.data) {
      const d = subkontoTurnovers.data;
      exportForm(
        file,
        [title, `${d.subkontoTypeName} / ${d.correspondentSubkontoTypeName}`, periodText],
        [d.subkontoTypeName, d.correspondentSubkontoTypeName, t("app.analyticReports.account"), t("app.analyticReports.correspondent"), t("app.analyticReports.debit"), t("app.analyticReports.credit")],
        [
          ...d.rows.flatMap((x) => [
            [x.name, "", "", "", x.debit || null, x.credit || null],
            ...x.correspondents.flatMap((c) => c.accounts.map((a) => ["", c.name, a.accountNumber, a.correspondentNumber, a.debit || null, a.credit || null])),
          ]),
          [t("app.analyticReports.total"), "", "", "", d.debit, d.credit],
        ],
      );
    } else if (state.report === "summary-entries" && summaryEntries.data) {
      const d = summaryEntries.data;
      const debitNames = new Map(d.debitAccounts.map((x) => [x.number, x.name]));
      const creditNames = new Map(d.creditAccounts.map((x) => [x.number, x.name]));
      exportForm(
        file,
        [title, periodText],
        [t("app.analyticReports.debitAccount"), t("app.analyticReports.accountName"), t("app.analyticReports.creditAccount"), t("app.analyticReports.accountName"), t("app.analyticReports.amount")],
        [
          ...d.cells.map((x) => [x.debit, debitNames.get(x.debit) ?? "", x.credit, creditNames.get(x.credit) ?? "", x.amount]),
          [t("app.analyticReports.total"), "", "", "", d.total],
        ],
      );
    } else if (state.report === "diagram" && diagram.data) {
      const d = diagram.data;
      exportForm(file, [title, `${d.accountNumber} ${d.accountName}`, periodText], [t("app.analyticReports.period"), ...balanceHeaders], [
        ...diagramPoints(d, byDay).map((x) => [x.label, ...balanceCells(x.balance)]),
        [t("app.analyticReports.total"), ...balanceCells(d.total)],
      ]);
    } else if (state.report === "chess-sheet" && chess.data) {
      const d = chess.data;
      const cell = new Map(d.cells.map((c) => [`${c.debit}|${c.credit}`, c.amount]));
      exportForm(file, [title, periodText], [`${t("app.analyticReports.debit")} \\ ${t("app.analyticReports.credit")}`, ...d.creditAccounts.map((c) => c.number), t("app.analyticReports.total")], [
        ...d.debitAccounts.map((r) => [
          r.number,
          ...d.creditAccounts.map((c) => cell.get(`${r.number}|${c.number}`) ?? null),
          d.cells.filter((c) => c.debit === r.number).reduce((s, c) => s + c.amount, 0),
        ]),
        [t("app.analyticReports.total"), ...d.creditAccounts.map((c) => d.cells.filter((x) => x.credit === c.number).reduce((s, x) => s + x.amount, 0)), d.total],
      ]);
    }
  };

  const accountSelect = (optional: boolean) => (
    <div className="w-72">
      <SelectCustom
        placeholder={optional ? "app.analyticReports.anyAccount" : "app.reports.fields.account"}
        value={state.accountId ?? undefined}
        path={selectListEndpoints.chartAccountsSelectList}
        clearable
        search
        marginBottom="mb-0!"
        height="30px"
        optionLabel={chartAccountOptionLabel}
        selectedLabel={chartAccountSelectedLabel}
        onChange={(value) => set({ accountId: typeof value === "number" ? value : null, ...(state.report === "subkonto-balance" ? { subkontoTypeId: null } : {}) })}
      />
    </div>
  );

  const kindSelect = (value: number | null | undefined, placeholder: string, onChange: (id: number) => void) => (
    <Select<number>
      className="w-64"
      showSearch
      filterOption={filterByLabel}
      placeholder={t(placeholder)}
      value={value ?? undefined}
      loading={kinds.isFetching}
      options={(kinds.data ?? []).map((x) => ({ value: x.id, label: x.name }))}
      onChange={onChange}
    />
  );

  const renderReport = () => {
    if (state.report === "subkonto-analysis") {
      if (!state.subkontoTypeId) return <Empty description={t("app.analyticReports.pickKind")} />;
      return (
        <SubkontoAnalysisTable
          data={subkontoAnalysis.data}
          balanceColumns={(get) => balanceColumns(t, get)}
          onOpenCard={(entityId, accountId) => set({ report: "subkonto-card", entityId, accountId })}
        />
      );
    }
    if (state.report === "subkonto-turnovers") {
      if (!state.subkontoTypeId || !state.correspondentTypeId) return <Empty description={t("app.analyticReports.pickTwoKinds")} />;
      return <SubkontoTurnoversTable data={subkontoTurnovers.data} />;
    }
    if (state.report === "summary-entries") return <SummaryEntriesTable data={summaryEntries.data} onOpen={(debit, credit) => openPair(summaryEntries.data, debit, credit)} />;
    if (state.report === "diagram") {
      if (!state.accountId) return <Empty description={t("app.analyticReports.pickAccount")} />;
      return <AccountDiagram data={diagram.data} byDay={byDay} metric={state.metric ?? "turnover"} onMetric={(metric) => set({ metric })} />;
    }
    if (state.report === "reconciliation-act") {
      if (!state.counterpartyId) return <Empty description={t("app.analyticReports.reconciliation.pickCounterparty")} />;
      if (!reconciliation.data) return null;
      return <ReconciliationActSheet act={reconciliation.data} language={actLanguage} fillCounterparty={state.actFill ?? true} />;
    }
    if (state.report === "subkonto-balance") {
      const d = balance.data;
      if (!state.accountId || !state.subkontoTypeId) return <Empty description={t("app.analyticReports.pickAccountAndKind")} />;
      const columns: ColumnsType<SubkontoBalanceRow> = [
        { title: d?.subkontoTypeName ?? "", dataIndex: "name", fixed: "left", width: 280 },
        ...balanceColumns<SubkontoBalanceRow>(t, (x) => x.balance, (x, side) =>
          x.entityId && state.accountId && state.subkontoTypeId
            ? () =>
                setDrill({
                  accountId: state.accountId!,
                  label: `${d?.accountNumber} ${d?.accountName}`,
                  side,
                  subkonto: { typeId: state.subkontoTypeId!, entityId: x.entityId, label: x.name },
                })
            : undefined,
        ),
      ];
      return (
        <Table<SubkontoBalanceRow>
          size="small"
          bordered
          pagination={false}
          rowKey={(row) => String(row.entityId)}
          columns={columns}
          dataSource={d?.rows ?? []}
          scroll={{ x: "max-content" }}
          summary={() => d && <TotalRow label={t("app.analyticReports.total")} values={balanceCells(d.total)} />}
        />
      );
    }
    if (state.report === "account-analysis") {
      const d = analysis.data;
      if (!state.accountId) return <Empty description={t("app.analyticReports.pickAccount")} />;
      const openCorr = (row: AccountAnalysisRow, side: "debit" | "credit") =>
        row.accountId && d
          ? () => setDrill({ accountId: state.accountId!, label: `${d.accountNumber} ${d.accountName}`, side, corr: { id: row.accountId!, number: row.accountNumber } })
          : undefined;
      const columns: ColumnsType<AccountAnalysisRow> = [
        { title: t("app.analyticReports.correspondent"), dataIndex: "accountNumber", width: 110 },
        { title: t("app.analyticReports.accountName"), dataIndex: "accountName" },
        { title: t("app.analyticReports.debit"), width: 160, align: "right", render: (_, row) => drillNum(row.debit, openCorr(row, "debit")) },
        { title: t("app.analyticReports.credit"), width: 160, align: "right", render: (_, row) => drillNum(row.credit, openCorr(row, "credit")) },
      ];
      return (
        <Table<AccountAnalysisRow>
          size="small"
          bordered
          pagination={false}
          rowKey="accountNumber"
          columns={columns}
          dataSource={d?.rows ?? []}
          summary={() =>
            d && (
              <>
                <TotalRow label={t("app.analyticReports.opening")} values={[d.total.openingDebit, d.total.openingCredit]} offset={2} />
                <TotalRow label={t("app.analyticReports.turnover")} values={[d.total.debit, d.total.credit]} offset={2} />
                <TotalRow label={t("app.analyticReports.closing")} values={[d.total.closingDebit, d.total.closingCredit]} offset={2} />
              </>
            )
          }
        />
      );
    }
    if (state.report === "subkonto-card") {
      const d = card.data;
      if (!state.subkontoTypeId || !state.entityId) return <Empty description={t("app.analyticReports.pickValue")} />;
      const columns: ColumnsType<SubkontoCardRow> = [
        { title: t("app.analyticReports.date"), width: 105, render: (_, row) => dayjs(row.date).format("DD.MM.YYYY") },
        {
          title: t("app.analyticReports.document"),
          width: 220,
          render: (_, row) => {
            const label = `${row.documentType ?? ""} №${row.number ?? row.documentId}`;
            const path = documentRoute(row.documentTypeId, row.documentId);
            return path ? <Link to={path}>{label}</Link> : label;
          },
        },
        { title: t("app.analyticReports.content"), dataIndex: "content", width: 200 },
        { title: t("app.analyticReports.debitAccount"), dataIndex: "debitAccount", width: 90, align: "center" },
        { title: t("app.analyticReports.creditAccount"), dataIndex: "creditAccount", width: 90, align: "center" },
        { title: t("app.analyticReports.debit"), width: 140, align: "right", render: (_, row) => num(row.debit) },
        { title: t("app.analyticReports.credit"), width: 140, align: "right", render: (_, row) => num(row.credit) },
        { title: t("app.analyticReports.balance"), width: 170, align: "right", render: (_, row) => sided(row.balance, "Dt", "Kt") },
      ];
      return (
        <div className="space-y-3">
          {d?.truncated && <Alert type="warning" showIcon message={t("app.analyticReports.truncated")} />}
          <Table<SubkontoCardRow>
            size="small"
            bordered
            pagination={{ pageSize: 100, showSizeChanger: false }}
            rowKey="entryId"
            columns={columns}
            dataSource={d?.rows ?? []}
            scroll={{ x: "max-content" }}
            summary={() =>
              d && (
                <>
                  <Table.Summary.Row className="bg-primary-bg">
                    <Table.Summary.Cell index={0} colSpan={7}>
                      <span className="font-semibold">{t("app.analyticReports.opening")}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={7} align="right">
                      {sided(d.openingBalance, "Dt", "Kt")}
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                  <Table.Summary.Row className="bg-primary-bg">
                    <Table.Summary.Cell index={0} colSpan={5}>
                      <span className="font-semibold">{t("app.analyticReports.closing")}</span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">{bold(d.totalDebit)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={6} align="right">{bold(d.totalCredit)}</Table.Summary.Cell>
                    <Table.Summary.Cell index={7} align="right">
                      {sided(d.closingBalance, "Dt", "Kt")}
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </>
              )
            }
          />
        </div>
      );
    }
    if (state.report === "general-ledger") {
      const d = ledger.data;
      type Row = { key: string; label: string; balance: AnalyticBalance; muted?: boolean; target: DrillTarget; children?: Row[] };
      const rows: Row[] = (d?.accounts ?? []).map((a: GeneralLedgerAccount) => ({
        key: a.accountNumber,
        label: `${a.accountNumber} ${a.accountName}${a.isOffBalance ? ` (${t("app.analyticReports.offBalance")})` : ""}`,
        balance: a.total,
        muted: a.isOffBalance,
        target: { accountId: a.accountId, label: `${a.accountNumber} ${a.accountName}` },
        children: a.months.map((m) => ({
          key: `${a.accountNumber}-${m.year}-${m.month}`,
          label: dayjs(new Date(m.year, m.month - 1, 1)).format("MMMM YYYY"),
          balance: m.balance,
          target: { accountId: a.accountId, label: `${a.accountNumber} ${a.accountName}`, ...monthWithin(m.year, m.month, state.dateFrom, state.dateTo) },
        })),
      }));
      return (
        <Table<Row>
          size="small"
          bordered
          pagination={false}
          columns={[
            { title: t("app.analyticReports.account"), dataIndex: "label", fixed: "left", width: 320, render: (v: string, row) => <span className={row.muted ? "text-secondary-text" : ""}>{v}</span> },
            ...balanceColumns<Row>(t, (x) => x.balance, (x, side) => () => setDrill({ ...x.target, side })),
          ]}
          dataSource={rows}
          scroll={{ x: "max-content" }}
          summary={() => d && <TotalRow label={t("app.analyticReports.total")} values={balanceCells(d.total)} />}
        />
      );
    }
    const d = chess.data;
    if (!d) return null;
    const cell = new Map(d.cells.map((c) => [`${c.debit}|${c.credit}`, c.amount]));
    type ChessRow = { number: string; name: string };
    const columns: ColumnsType<ChessRow> = [
      { title: `${t("app.analyticReports.debit")} \\ ${t("app.analyticReports.credit")}`, dataIndex: "number", fixed: "left", width: 110, render: (v: string, row) => <span title={row.name} className="font-medium">{v}</span> },
      ...d.creditAccounts.map((c) => ({
        title: <span title={c.name}>{c.number}</span>,
        key: c.number,
        width: 130,
        align: "right" as const,
        render: (_: unknown, row: ChessRow) => drillNum(cell.get(`${row.number}|${c.number}`), () => openPair(d, row.number, c.number)),
      })),
      {
        title: t("app.analyticReports.total"),
        key: "total",
        width: 150,
        align: "right" as const,
        fixed: "right" as const,
        render: (_: unknown, row: ChessRow) => bold(d.cells.filter((x) => x.debit === row.number).reduce((s, x) => s + x.amount, 0)),
      },
    ];
    return (
      <Table<ChessRow>
        size="small"
        bordered
        pagination={false}
        rowKey="number"
        columns={columns}
        dataSource={d.debitAccounts}
        scroll={{ x: "max-content" }}
        summary={() => (
          <TotalRow
            label={t("app.analyticReports.total")}
            values={[...d.creditAccounts.map((c) => d.cells.filter((x) => x.credit === c.number).reduce((s, x) => s + x.amount, 0)), d.total]}
          />
        )}
      />
    );
  };

  return (
    <AccountingReportPageShell>
      <div className="space-y-3 rounded-xl border border-border bg-card p-3">
        <Tabs
          size="small"
          activeKey={state.report}
          onChange={(report) => set({ report: report as ReportKind })}
          items={REPORT_KINDS.map((value) => ({ key: value, label: t(`app.analyticReports.kinds.${value}`) }))}
        />
        <div className="flex flex-wrap items-start gap-3">
          <DatePicker.RangePicker
            allowClear={false}
            format="DD.MM.YYYY"
            value={[dayjs(state.dateFrom), dayjs(state.dateTo)]}
            onChange={(range) => {
              const [from, to] = (range ?? []) as [Dayjs | null, Dayjs | null];
              if (from && to) set({ dateFrom: from.format("YYYY-MM-DD"), dateTo: to.format("YYYY-MM-DD") });
            }}
          />
          {state.report === "subkonto-balance" && (
            <>
              {accountSelect(false)}
              <Select
                className="w-64"
                placeholder={t("app.analyticReports.subkontoKind")}
                value={state.subkontoTypeId ?? undefined}
                loading={types.isFetching}
                options={(types.data ?? []).map((x) => ({ value: x.id, label: x.name }))}
                onChange={(subkontoTypeId: number) => set({ subkontoTypeId })}
                notFoundContent={t("app.analyticReports.noKinds")}
              />
            </>
          )}
          {(state.report === "account-analysis" || state.report === "diagram") && accountSelect(false)}
          {state.report === "diagram" && (
            <Segmented
              value={byDay ? "day" : "month"}
              onChange={(value) => set({ byDay: value === "day" })}
              options={[
                { value: "month", label: t("app.accountDrill.byMonths") },
                { value: "day", label: t("app.accountDrill.byDays") },
              ]}
            />
          )}
          {(state.report === "subkonto-analysis" || state.report === "subkonto-turnovers") &&
            kindSelect(state.subkontoTypeId, "app.analyticReports.subkontoKind", (subkontoTypeId) => set({ subkontoTypeId, entityId: null }))}
          {state.report === "subkonto-turnovers" &&
            kindSelect(state.correspondentTypeId, "app.analyticReports.correspondentKind", (correspondentTypeId) => set({ correspondentTypeId }))}
          {state.report === "subkonto-card" && (
            <>
              <div className="w-60">
                <SelectCustom
                  placeholder="app.analyticReports.subkontoKind"
                  value={state.subkontoTypeId ?? undefined}
                  path={selectListEndpoints.subkontoTypes}
                  search
                  marginBottom="mb-0!"
                  height="30px"
                  onChange={(value) => set({ subkontoTypeId: typeof value === "number" ? value : null, entityId: null })}
                />
              </div>
              {state.subkontoTypeId && (
                <div className="w-72">
                  <SelectCustom
                    key={state.subkontoTypeId}
                    placeholder="app.analyticReports.value"
                    value={state.entityId ?? undefined}
                    path={`subkonto-values/${state.subkontoTypeId}`}
                    search
                    clearable
                    marginBottom="mb-0!"
                    height="30px"
                    onChange={(value) => set({ entityId: typeof value === "number" ? value : null })}
                  />
                </div>
              )}
              {accountSelect(true)}
            </>
          )}
          {state.report === "reconciliation-act" && (
            <>
              <div className="w-72">
                <SelectCustom
                  placeholder="app.analyticReports.reconciliation.counterparty"
                  value={state.counterpartyId ?? undefined}
                  path={selectListEndpoints.counterpartiesSelectList}
                  displayConfig={counterpartySelectDisplayConfig}
                  search
                  clearable
                  marginBottom="mb-0!"
                  height="30px"
                  onChange={(value) => set({ counterpartyId: typeof value === "number" ? value : null, contractId: null })}
                />
              </div>
              <div className="w-60">
                <ContractSelect
                  placeholder="app.analyticReports.reconciliation.allContracts"
                  counterpartyId={state.counterpartyId}
                  date={null}
                  allowCreate={false}
                  value={state.contractId ?? undefined}
                  clearable
                  marginBottom="mb-0!"
                  height="30px"
                  onChange={(value) => set({ contractId: typeof value === "number" ? value : null })}
                />
              </div>
              <Segmented
                value={actLanguage}
                onChange={(value) => set({ actLanguage: value as ActLanguage })}
                options={[
                  { value: "uz", label: "Özbekça" },
                  { value: "ru", label: "Русский" },
                ]}
              />
              <label className="flex items-center gap-2 py-1 text-sm">
                <Switch size="small" checked={state.actFill ?? true} onChange={(actFill) => set({ actFill })} />
                {t("app.analyticReports.reconciliation.fillCounterparty")}
              </label>
            </>
          )}
          {(state.report === "general-ledger" || state.report === "chess-sheet" || state.report === "subkonto-analysis") && (
            <label className="flex items-center gap-2 text-sm">
              <Switch size="small" checked={state.detailed} onChange={(detailed) => set({ detailed })} />
              {t("app.analyticReports.detailed")}
            </label>
          )}
          <div className="ml-auto flex gap-2">
            <Button icon={<RefreshCw className="size-4" />} onClick={() => void active.refetch()} loading={active.isFetching} />
            {state.report === "reconciliation-act" && (
              <Button icon={<Printer className="size-4" />} disabled={!reconciliation.data} onClick={() => printActSheet(t("app.analyticReports.kinds.reconciliation-act"))}>
                {t("app.analyticReports.print")}
              </Button>
            )}
            <Button icon={<FileSpreadsheet className="size-4" />} onClick={handleExport} disabled={!active.data}>
              Excel
            </Button>
          </div>
        </div>
      </div>
      <Spin spinning={active.isFetching}>
        <div className="rounded-xl border border-border bg-card p-3">
          {/* the act carries its own heading */}
          {!(state.report === "reconciliation-act" && reconciliation.data) && (
            <div className="mb-2 text-center">
              <div className="text-base font-semibold">{t(`app.analyticReports.kinds.${state.report}`)}</div>
              <div className="text-sm text-secondary-text">{periodText}</div>
            </div>
          )}
          {renderReport()}
        </div>
      </Spin>
      <AccountDrillPanel target={drill} dateFrom={state.dateFrom} dateTo={state.dateTo} onClose={() => setDrill(null)} />
    </AccountingReportPageShell>
  );
}
