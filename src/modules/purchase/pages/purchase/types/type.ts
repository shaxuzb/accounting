export interface PurchaseCurrencyTotal {
  currencyCode: string;
  currencyId: number;
  currencyName: string;
  totalDiscount: number;
  totalPrice: number;
  totalPriceWithDiscount: number;
}
export interface SelectBoxOptions {
  label: string;
  code: string;
  disabled: boolean;
  new?: boolean;
}

export type PurchaseMode = "goods" | "services";

export interface SelectOption {
  id: number;
  name: string;
  code?: string;
}

export interface ProductSelectOption {
  id: number;
  code?: string;
  barcode?: string;
  name: string;
  mxik?: string;
  unitId?: number | null;
  unitCode?: string | null;
  unitName?: string | null;
  unit?: string | null;
  price?: number | null;
  purchasePrice?: number | null;
  pricePerUom?: number | null;
  isPieceTracked?: boolean;
  isService?: boolean;
  /** VAT rate from the item card; a new line starts with it, as in 1C. */
  defaultVatRateId?: number | null;
}

export interface ProductListResponse {
  items?: ProductSelectOption[];
  results?: ProductSelectOption[];
  data?: ProductSelectOption[];
}
/** A purchased product line, from /purchase-docs/lines. */
export interface PurchaseLineData {
  id: number;
  docId: number;
  docNumber: string;
  externalDocNumber?: string | null;
  docDate: string;
  statusId: number;
  statusName: string;
  counterpartyName: string;
  warehouseName: string;
  productId: number;
  productName: string;
  productMxik?: string | null;
  productGroupName?: string | null;
  unitName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  currencyCode: string;
}

export interface PurchaseData {
  counterpartyId: number;
  counterpartyName: string;
  contractId?: number | null;
  contractNumber?: string | null;
  comment?: string | null;
  responsibleName?: string | null;
  createdDate: string;
  currencyId: number;
  currencyCode?: string | null;
  currencyName: string;
  docDate: string;
  docNumber: string;
  externalDocNumber?: string | null;
  finalAmount: number;
  id: number;
  organizationId: number;
  stateId: number;
  stateName: string;
  statusId: number;
  statusName: string;
  totalAmount: number;
  warehouseId: number;
  warehouseName: string;
  supplierAccountId?: number | null;
}

export interface PurchaseQuery {
  results: PurchaseData[];
  count: number;
}

export interface PurchaseDetailProductData {
  key: number;
  indexId: number;
  id: number;
  product: string;
  productId: number;
  productName: string;
  name?: string;
  mxik: string;
  /** Eski local draftlarni o'qish uchun. Yangi oqim bu maydonga yozmaydi. */
  sapCode?: string;
  qty: number;
  quantity?: number;
  counterpartyId: number | null;
  price: number;
  serialNumber: string;
  markingNumber: string;
  currencyId: number;
  currency?: string;
  isSerial?: boolean;
  vatRateId: number | null;
  vatRates: number | null;
}
export interface PurchaseImportRow {
  key: number;
  id: number;
  indexId: number;
  name?: string;
  counterpartyId: number | null;
  product: string;
  productId: number | null;
  productName: string;
  /** Eski local draftlarni o'qish uchun. Yangi oqim bu maydonga yozmaydi. */
  sapCode?: string;
  qty: number | null;
  amount?: number | null;
  serialNumber: string;
  currencyId: number;
  currency?: string;
  markingNumber: string;
  markingNumbers?: string[];
  price: number | null;
  pricePerUom?: number | null;
  unitId?: number | null;
  unitCode?: string | null;
  unitName?: string | null;
  mxik: string;
  vatRateId: number | null;
  vatAmount?: number | null;
  totalAmount?: number | null;
  vatRates: number | null;
  debitAccountId?: number | null;
  vatAccountId?: number | null;
  debitAccountName?: string;
  vatAccountName?: string;
  /** A service posted to 31xx: the deferred expense it is kept by. */
  deferredExpenseItemId?: number | null;
  deferredExpenseName?: string | null;
  /** Tax Code art. 268 «separate» method: what the line's input VAT serves (TAXABLE, EXEMPT; empty — mixed). */
  inputVatUse?: string | null;
  isSerial?: boolean;
  isPieceTracked?: boolean;
  markingCount?: number;
  [key: string]: unknown;
}
export interface PurchasePayment {
  id: number;
  amount: number;
  paymentDate: string;
  currencyId: number;
  currency: string;
  currencyCode?: string;
}

export interface PurchaseDetailLine {
  amount: number;
  id: number;
  items?: PurchaseDetailLineItem[];
  ownerId: number;
  price: number;
  productId?: number;
  productMxik?: string | null;
  productName: string;
  productTableId: number;
  quantity: number;
  totalAmount: number;
  vatAmount: number;
  vatRateId: number;
  vatRateName: string;
  unitId?: number | null;
  unitCode?: string | null;
  unitName?: string | null;
  unitPrice: number;
  debitAccountId?: number | null;
  vatAccountId?: number | null;
  debitAccountName?: string;
  vatAccountName?: string;
  deferredExpenseItemId?: number | null;
  deferredExpenseName?: string | null;
  /** Tax Code art. 268 «separate» method: what the line's input VAT serves (TAXABLE, EXEMPT; empty — mixed). */
  inputVatUse?: string | null;
}

export interface PurchaseDetailLineItem {
  id?: number;
  productId?: number;
  hasMarking?: boolean;
  markingCount?: number | null;
  serialNumber?: string | null;
  markingNumber?: string | null;
}

export interface PurchaseDetailServiceLine {
  id?: number;
  ownerId?: number;
  name: string;
  price: number;
  accountId: number;
  accountName?: string;
}

export interface PurchaseDetailData extends PurchaseData {
  comment: string;
  isService?: boolean;
  lines: PurchaseDetailLine[];
  purchaseMode?: PurchaseMode;
  serviceLines?: PurchaseDetailServiceLine[];
  organizationName: string;
  vatAmount: number;
  supplierAccountId?: number | null;
  externalDocNumber?: string | null;
  externalId?: string | null;
  priceIncludesVat?: boolean;
  exchangeRate?: number;
  contractId?: number | null;
  contractNumber?: string | null;
  contractDate?: string | null;
}

export interface PurchaseForm {
  docDate: string;
  counterpartyId: number | null;
  warehouseId: number | null;
  currencyId: number | null;
  comment: string;
  externalDocNumber?: string | null;
  externalId?: string | null;
}
