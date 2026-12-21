export interface CeoFigure {
  current: number;
  previous: number;
  /** the same period a year ago */
  yearAgo: number;
}

export interface CeoProfitAndLoss {
  revenue: number;
  costOfSales: number;
  grossProfit: number;
  operatingExpenses: number;
  taxesAndOther: number;
  netProfit: number;
  totalExpenses: number;
}

export interface CeoMonth {
  month: string;
  revenue: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
}

export interface CeoDebtor {
  counterpartyId: number;
  name: string;
  amount: number;
  share: number;
}

export interface CeoDebt {
  total: number;
  overdue: number | null;
  buckets: Array<{ bucket: string; count: number; amount: number }>;
  top: CeoDebtor[];
}

export interface CeoDashboard {
  dateFrom: string;
  dateTo: string;
  previousFrom: string;
  previousTo: string;
  netProfit: CeoFigure;
  cash: CeoFigure;
  revenue: CeoFigure;
  expenses: CeoFigure;
  receivables: CeoFigure;
  payables: CeoFigure;
  /** money + short-term investments + customers' debt + inventories */
  workingCapital: CeoFigure;
  /** the money at the end of each of the last seven days */
  cashDays: Array<{ date: string; balance: number }>;
  profitAndLoss: CeoProfitAndLoss;
  months: CeoMonth[];
  cashFlow: { opening: number; inflow: number; outflow: number; closing: number };
  receivablesDetail: CeoDebt;
  payablesDetail: CeoDebt;
  vat: { isVatPayer: boolean | null; output: number; input: number; difference: number };
  balance: {
    assets: number;
    liabilities: number;
    equity: number;
    inventory: number;
    fixedAssets: number;
    currentLiabilities: number;
    longTermLiabilities: number;
  };
  operations: { inventoryValue: number; employees: number; payrollFund: number; productionReports: number };
}

export type HealthArea = "TAX" | "VAT" | "EDO" | "ACCOUNTING" | "DATA" | "POLICY";
export type HealthSeverity = "INFO" | "WARNING" | "ERROR";

export interface HealthFinding {
  id: number;
  ruleCode: string;
  category: HealthArea;
  severity: HealthSeverity;
  title: string;
  body: string | null;
  link: string | null;
  amount: number | null;
}

export interface HealthResult {
  checkedAt: string;
  created: number;
  resolved: number;
  findings: HealthFinding[];
}

export interface HealthOverview {
  checkedAt: string | null;
  taxRegimeName: string | null;
  vatPayer: boolean;
  areas: Array<{ code: HealthArea; status: "OK" | HealthSeverity; count: number }>;
}

/** How the books are kept (GET /dashboard/accounting-work). */
export interface AccountingWork {
  enteredThrough: string | null;
  daysBehind: number | null;
  drafts: number;
  oldestDraft: string | null;
  openMonths: number;
  firstOpenMonth: string | null;
  lastClosedMonth: string | null;
  entered: number;
  enteredLate: number;
  averageDelayDays: number | null;
  lateAfterDays: number;
  issuesOpen: number;
  issuesFound: number;
  issuesResolved: number;
  oldestIssue: string | null;
  keptInOneC: boolean;
  oneCLastReadAt: string | null;
  oneCDocuments: number;
}

export interface AccountingWorker {
  userId: number;
  name: string;
  roleName: string | null;
  lastSeenAt: string | null;
  workedMinutes: number;
  entered: number;
  enteredLate: number;
  posted: number;
  edited: number;
  cancelled: number;
}

export interface AccountingWorkers {
  users: AccountingWorker[];
  /** the period's documents by 1C «Ответственный»; null — 1C names nobody */
  oneC: Array<{ name: string | null; documents: number; lastDocument: string | null }>;
}
