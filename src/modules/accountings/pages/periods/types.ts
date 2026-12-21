export interface AccountingPeriod {
  id: number | null;
  year: number;
  month: number;
  hasPeriod: boolean;
  isClosed: boolean;
  closedAt?: string | null;
  /** Opened again with an earlier month: has to be closed again, in order. */
  recloseRequired?: boolean;
  /** Profit (negative: loss) the closing moved to 9910. */
  result?: number | null;
}

export interface MonthCloseLine {
  accountNumber: string;
  accountName: string;
  analytics?: string | null;
  /** Positive: income, negative: expense. */
  amount: number;
  /** A cost account's closing: where it goes (9130; 2010 for overheads; 2810 / 9110 for production). */
  targetAccountNumber?: string | null;
}

export interface MonthCloseCheck {
  periodId: number;
  year: number;
  month: number;
  isClosed: boolean;
  isYearEnd: boolean;
  monthIsOver: boolean;
  previousPeriodsOpen: boolean;
  /** January: the previous year's result not yet reformed to 8710. */
  priorYearResultLeft?: number;
  /** January: the 9xxx accounts that still carry a balance (they may cancel out in the sum). */
  priorYearAccountsLeft?: string[];
  /** The month is before the accounting start: only the opening 9xxx balances are closed. */
  isOpeningMonth?: boolean;
  draftDocumentCount: number;
  /** Assets in use not yet depreciated for the month: the month closes only after the run. */
  assetsAwaitingDepreciation?: number;
  /** The stock sequence is broken from this moment (a back-dated document): restore it first. */
  sequenceBoundary?: string | null;
  entriesMissingAnalytics?: number;
  rentAwaitingAccrual?: number;
  /** The month's rent accruals still in draft: the close posts them. */
  rentDraftCount?: number;
  /** The close accrues and posts the month's rent itself. */
  rentAccruedOnClose?: boolean;
  /** The close restores the stock sequence itself (1C «Корректировка стоимости номенклатуры»). */
  sequenceRestoredOnClose?: boolean;
  revaluationLineCount: number;
  revaluationDifference: number;
  revaluationError?: string | null;
  missingAccounts: string[];
  /** 0000 at the month end: the month closes only once the opening balances agree. */
  openingOffsetBalance: number;
  /** Input VAT (4410) and output VAT (6410) at the month end, and what is offset. */
  vatInput: number;
  vatOutput: number;
  vatOffset: number;
  /** Tax Code art. 268: the exempt share of the year's turnover (%), the year's input VAT on it, taken before, taken now (to 9430). */
  exemptVatShare?: number | null;
  exemptVatYear?: number | null;
  exemptVatCharged?: number | null;
  exemptVat?: number | null;
  /** Profit tax (VAT payers): the year's profit before tax, rate, year's tax, charged before, this month's charge. */
  profitTaxBase?: number | null;
  profitTaxRate?: number | null;
  profitTaxYear?: number | null;
  profitTaxCharged?: number | null;
  profitTax?: number | null;
  taxRegimeName?: string | null;
  /** A benefit on the profit or turnover tax: the regime's own rate and the benefit taken. */
  taxRegimeRate?: number | null;
  taxBenefitTitle?: string | null;
  taxBenefitLegalBasis?: string | null;
  taxRateMissing?: boolean;
  turnoverTaxBase?: number | null;
  turnoverTaxRate?: number | null;
  turnoverTax?: number | null;
  /** Income the regime leaves out of the turnover base (dividends taxed at the source ...). */
  turnoverTaxExcluded?: number | null;
  /** Deferred expenses written off for the month (Dt expense — Kt 31xx). */
  deferredLines?: MonthCloseDeferredLine[];
  /** 31xx balances with no write-off schedule (a warning). */
  deferredWithoutSchedule?: number;
  /** Financial lease rows the close books: interest Dt 9610 Kt 6920, principal Dt 7910 Kt 6950. */
  leaseLines?: MonthCloseLeaseLine[];
  /** 20/23/25/26 balances carried to 9130 (amount: debit balance). */
  costLines: MonthCloseLine[];
  /** Taxes paid in advance set against the taxes due (account: the advance, target: the debt). */
  taxAdvanceLines?: MonthCloseLine[];
  lines: MonthCloseLine[];
  result: number;
  yearResult?: number | null;
  canClose: boolean;
}

export interface MonthCloseLeaseLine {
  /** The lessee's receipt (0 for the lessor's). */
  receiptDocId: number;
  /** The lessor's disposal: interest Dt 4830 Kt 9530, the receivable due Dt 4810 Kt 0920. */
  disposalDocId?: number | null;
  isLessor?: boolean;
  receiptNumber: string;
  lessor?: string | null;
  lineNo: number;
  paymentDate: string;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
  /** The lessor's deferred difference taken this month: + income to 9390, − expense to 9430. */
  deferred?: number;
}

export interface MonthCloseDeferredLine {
  name: string;
  deferredAccountNumber: string;
  expenseAccountNumber: string;
  expenseAccountName: string;
  expenseAnalytics?: string | null;
  /** The 31xx balance at the month end, before the write-off. */
  balance: number;
  amount: number;
}

export interface AccountingPeriodMonth {
  id: number;
  year: number;
  month: number;
}

export interface MonthCloseThroughResult {
  closed: AccountingPeriodMonth[];
  stopped?: AccountingPeriodMonth | null;
  /** MONTH_NOT_OVER, REVALUATION_REQUIRED, DEPRECIATION_REQUIRED, ACCOUNTS_MISSING, OPENING_OFFSET, PREVIOUS_OPEN, ERROR. */
  stopReasons: string[];
  stopMessage?: string | null;
  recloseRemaining: AccountingPeriodMonth[];
}
