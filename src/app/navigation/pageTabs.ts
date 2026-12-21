import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { accountingReportPermissions as p } from "@/modules/accountings/pages/accounting-report/constants/permissions";

/**
 * The tabs of the pages, in one place: a page draws its tabs from here, and the assistant's map of the
 * program (pageMap) reads the same lists — a tab added or renamed here is known to both at once.
 */
export interface PageTab {
  key: string;
  labelKey: string;
  permission?: string;
  /** The tabs inside this one. */
  children?: PageTab[];
}

/** In the order of 1C's «Отчеты» menu. */
export const REPORT_KINDS = [
  "chess-sheet",
  "subkonto-balance",
  "account-analysis",
  "subkonto-analysis",
  "subkonto-turnovers",
  "subkonto-card",
  "summary-entries",
  "general-ledger",
  "diagram",
  "reconciliation-act",
] as const;

// each report with the permission its route asks for: a tab the user may not open is not shown
export const accountingReportTabs: (PageTab & { permission: string })[] = [
  { key: "form-1", labelKey: "app.regulatedForms.form1", permission: p.balanceSheet },
  { key: "form-2", labelKey: "app.regulatedForms.form2", permission: p.incomeStatement },
  { key: "form-4", labelKey: "app.regulatedForms.form4", permission: p.cashFlow },
  { key: "express-check", labelKey: "app.regulatedForms.expressCheck", permission: p.balanceSheet },
  { key: "balance-sheet", labelKey: "app.reports.balance.title", permission: p.balanceSheet },
  { key: "income-statement", labelKey: "app.reports.income.title", permission: p.incomeStatement },
  { key: "cash-flow", labelKey: "app.reports.cashFlow.title", permission: p.cashFlow },
  { key: "account-turnover", labelKey: "app.reports.turnover.title", permission: p.accountTurnover },
  { key: "journal", labelKey: "app.reports.journal.title", permission: p.journal },
  { key: "account-card", labelKey: "app.reports.card.title", permission: p.accountCard },
  {
    key: "analysis",
    labelKey: "app.analyticReports.title",
    permission: p.accountTurnover,
    children: REPORT_KINDS.map((key) => ({ key, labelKey: `app.analyticReports.kinds.${key}` })),
  },
];

export const taxReportTabs: PageTab[] = [
  { key: "vat-return", labelKey: "app.taxReports.vatReturn" },
  { key: "vat-register", labelKey: "app.taxReports.vatRegister" },
  { key: "turnover-tax", labelKey: "app.taxReports.turnoverTax" },
  { key: "profit-tax", labelKey: "app.taxReports.profitTax" },
  { key: "payroll-tax", labelKey: "app.taxReports.payrollTax" },
  { key: "property-tax", labelKey: "app.taxReports.propertyTax" },
];

export const MANAGER_TABS = [
  "operational", "sales", "results", "capital", "cash", "moneyIn", "moneyOut", "customerDebt", "supplierDebt",
] as const;

export const FA_REPORT_TABS = ["statement", "book"] as const;

export const PAYROLL_SUMMARY_TABS = ["summary", "postings", "costs", "writs"] as const;

export const payrollTaxTabs = [
  { key: "tax", labelKey: "payroll.taxReports.calculationTitle" },
  { key: "statement", labelKey: "payroll.taxReports.statementTitle" },
  { key: "quarterly", labelKey: "payroll.stats.quarterlyTitle" },
  { key: "annual", labelKey: "payroll.stats.annualTitle" },
  { key: "stats", labelKey: "payroll.stats.title" },
] as const;

export const policyTabs = [
  { key: "current", labelKey: "accountingPolicy.view.currentTab" },
  { key: "history", labelKey: "accountingPolicy.view.historyTab" },
] as const;

/** The kinds of analytics kept by hand: the subkonto type's id and its name. */
export const analyticItemTabs = [
  { key: "10", labelKey: "analyticItems.costItems" },
  { key: "46", labelKey: "analyticItems.otherIncomeExpenses" },
] as const;

/** Which tabs a menu page has, and how a link opens one: by its own address, or by a parameter of the page's. */
export const tabsOfPage: Record<string, { tabs: readonly PageTab[]; href: (key: string) => string }> = {
  "/main/accountings/reports": { tabs: accountingReportTabs, href: (key) => `/main/accountings/reports/${key}` },
  "/main/accountings/reports/analysis": {
    tabs: accountingReportTabs.find((tab) => tab.key === "analysis")!.children!,
    href: (key) => `/main/accountings/reports/analysis?report=${key}`,
  },
  "/main/accountings/tax-reports/vat-return": { tabs: taxReportTabs, href: (key) => `/main/accountings/tax-reports/${key}` },
  "/main/reports/manager": {
    tabs: MANAGER_TABS.map((key) => ({ key, labelKey: `reports.manager.tabs.${key}` })),
    href: (key) => `/main/reports/manager?tab=${key}`,
  },
  "/main/fa/reports": {
    tabs: FA_REPORT_TABS.map((key) => ({ key, labelKey: `faReports.${key}` })),
    href: (key) => `/main/fa/reports?tab=${key}`,
  },
  "/main/payroll/reports/summary": {
    tabs: PAYROLL_SUMMARY_TABS.map((key) => ({ key, labelKey: `payroll.summary.tabs.${key}` })),
    href: (key) => `/main/payroll/reports/summary?tab=${key}`,
  },
  "/main/payroll/reports/tax": { tabs: payrollTaxTabs, href: (key) => `/main/payroll/reports/tax?tab=${key}` },
  "/main/settings/integrations": {
    tabs: [
      { key: "onec", labelKey: "settings.integrations.onec.title" },
      { key: "asl-belgi", labelKey: "settings.integrations.items.aslBelgi.name" },
      { key: "edo", labelKey: "settings.integrations.edo.title" },
    ],
    href: (key) => `/main/settings/integrations/${key}`,
  },
  "/main/settings/accounting-policy": { tabs: policyTabs, href: (key) => `/main/settings/accounting-policy?tab=${key}` },
  "/main/settings/analytic-items": { tabs: analyticItemTabs, href: (key) => `/main/settings/analytic-items?tab=${key}` },
};

/** Opens the tab a link names («?tab=…») once, then leaves the address clean: the page keeps its own state. */
export function useTabParam(keys: readonly string[], select: (key: string) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const asked = searchParams.get("tab");
  useEffect(() => {
    if (asked === null) return;
    if (keys.includes(asked)) select(asked);
    setSearchParams((prev) => { prev.delete("tab"); return prev; }, { replace: true });
    // only when a link asks for a tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
}
