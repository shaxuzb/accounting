export interface CeoFigure {
  current: number;
  previous: number;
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
