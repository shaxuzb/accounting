export interface BankOperationCreatePayload {
  bankAccountId: number;
  directionId: number;
  paymentTypeId?: number | null;
  bankChartAccountId?: number | null;
  offsetAccountId?: number | null;
  /** The operation kind (1C «Вид операции»). */
  operationKindId?: number | null;
  /** 1C «Статья ДДС»; empty — picked from the correspondent account. */
  cashFlowItemId?: number | null;
  /** 1C «Вид платежа в бюджет»; empty — the tax itself. */
  budgetPaymentKindId?: number | null;
  incomeExpenseItemId?: number | null;
  counterpartyId?: number | null;
  counterpartyBankAccountId?: number | null;
  bankDocumentNumber?: string | null;
  payeeName?: string | null;
  classificationCategoryId?: number | null;
  classificationRuleId?: number | null;
  docDate: string;
  currencyId: number;
  amount: number;
  exchangeRate?: number | null;
  /** A loan in a foreign currency received or repaid in soums: the sum in the loan's currency. */
  settlementCurrencyAmount?: number | null;
  /** The rate agreed with the bank (soums per unit); the sum in the loan's currency is the soums divided by it. */
  settlementRate?: number | null;
  /** Where the bank's conversion difference goes (9690 by default). */
  conversionAccountId?: number | null;
  comment?: string | null;
  contractId?: number | null;
  /** The employee the money settles with (an accountable person, 4220 ...). */
  employeeId?: number | null;
  relatedDocumentId?: number | null;
  /** How the money settles the debt (1C «Погашение задолженности»): 1 automatic, 2 by document, 3 none. */
  debtSettlementMode?: number;
  stateId?: number | null;
}

export type BankStatementOperationCreatePayload = Omit<
  BankOperationCreatePayload,
  "paymentTypeId"
>;

export interface BankOperationsCreatePayload {
  operations: BankStatementOperationCreatePayload[];
}

export interface BankCounterpartyCreatePayload {
  isVatPayer: boolean;
  shortName: string;
  fullName: string;
  inn: string | null;
  phoneNumber: string | null;
  email: string | null;
  regionId: number | null;
  districtId: number | null;
  address: string | null;
}

export interface BankCounterpartiesCreatePayload {
  counterparties: BankCounterpartyCreatePayload[];
}
