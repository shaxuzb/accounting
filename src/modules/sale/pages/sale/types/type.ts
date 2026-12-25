export interface SaleDoc {
  id: number;
  docNumber: string;
  docDate: string;
  counterpartyId: number;
  counterpartyName: string;
  contractId?: number | null;
  contractNumber?: string | null;
  responsibleName?: string | null;
  contractDate?: string | null;
  priceTypeId?: number | null;
  buyerEmpowermentNumber?: string | null;
  buyerEmpowermentDate?: string | null;
  buyerAgentName?: string | null;
  buyerAgentPinfl?: string | null;
  /** Export at 0%: the cargo customs declaration (BYuD) number and date. */
  exportDeclarationNumber?: string | null;
  exportDeclarationDate?: string | null;
  facturaNumber?: string | null;
  facturaDate?: string | null;
  /** 1C «Грузоотправитель» / «Грузополучатель» when not the seller / the buyer themselves. */
  consignorId?: number | null;
  consigneeId?: number | null;
  deliveryAddress?: string | null;
  /** The organization's account the buyer pays to (1C «Банковский счет организации»). */
  orgBankAccountId?: number | null;
  /** The tender lot (1C «№ лота в ТСБ»). */
  lotNumber?: string | null;
  consignorName?: string | null;
  consigneeName?: string | null;
  orgBankAccountNumber?: string | null;
  advanceOffsetMode?: number;
  advanceDocumentId?: number | null;
  contractName?: string | null;
  warehouseId: number;
  warehouseName: string;
  currencyId: number;
  exchangeRate?: number | null;
  currencyCode: string;
  /** The lines' unitPrice contains VAT (documents brought from 1C); amount never does. */
  priceIncludesVat?: boolean;
  customerAccountId?: number | null;
  vatAccountId?: number | null;
  currencyName?: string;
  comment: string;
  stateId: number;
  stateName: string;
  statusId: number;
  statusName: string;
  /** Without VAT. */
  totalAmount: number;
  vatAmount?: number;
  /** With VAT: what the customer owes. */
  finalAmount?: number;
  createdDate: string;
  products?: SaleDocProduct[];
  lines?: SaleDocTable[];
}

export interface SaleDocProduct {
  id: number;
  ownerId?: number;
  productTableId?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitName?: string;
  unitId?: number | null;
  unitPrice: number;
  costPrice?: number;
  price?: number;
  amount?: number;
  vatRateId: number | null;
  inventoryAccountId?: number | null;
  incomeAccountId?: number | null;
  costAccountId?: number | null;
  inventoryAccountName?: string;
  incomeAccountName?: string;
  costAccountName?: string;
  vatRateName?: string | null;
  vatAmount?: number;
  totalAmount?: number;
  isPieceTracked?: boolean;
  /** A service line: no stock, no cost (1C «Услуги»). */
  isService?: boolean;
  /** What the service was, in words (1C «Содержание»). */
  description?: string | null;
  batches?: SaleDocBatch[];
  tables?: SaleDocProductTable[];
}

export interface SaleDocBatch {
  batchId: number;
  quantity: number;
  batchNumber?: string | null;
  batchDate?: string | null;
}

export interface SaleAvailableProductTable {
  productTableId: number;
  markingNumber: string;
}

export interface SaleAvailableProductBatch {
  batchId: number;
  batchNumber: string;
  batchDate: string;
  isRequired: boolean;
  productTables: SaleAvailableProductTable[];
}

export interface SaleAvailableProduct {
  saleDocProductId: number;
  productId: number;
  batches: SaleAvailableProductBatch[];
}

export interface SaleDocProductTable {
  id: number;
  productTableId: number;
  markingNumber: string;
  serialNumber: string;
  costPrice: number;
  amount: number;
  vatRateId: number | null;
  vatRateName?: string | null;
  vatAmount: number;
  totalAmount: number;
}

export interface SaleDocTable {
  id: number;
  rowKey?: string;
  /** The discount given at the sale, percent; amount is then the price before it. */
  discountPercent?: number;
  /** The price before the discount, as the server keeps it. */
  listPrice?: number | null;
  ownerId: number;
  productTableId: number;
  productId: number;
  productName: string;
  productMxik?: string;
  quantity: number;
  unitPrice?: number;
  costPrice: number;
  price: number;
  amount: number;
  vatRateId: number | null;
  vatRateName: string | null;
  /** The tax benefit the line's VAT rate comes from. */
  taxBenefitId?: number | null;
  taxBenefitTitle?: string | null;
  taxBenefitLegalBasis?: string | null;
  taxBenefitSoliqCode?: string | null;
  inventoryAccountId?: number | null;
  incomeAccountId?: number | null;
  costAccountId?: number | null;
  inventoryAccountName?: string;
  incomeAccountName?: string;
  costAccountName?: string;
  vatAmount: number;
  totalAmount: number;
  isPieceTracked?: boolean;
  isService?: boolean;
  /** What the service was, in words (1C «Содержание»). */
  description?: string | null;
  batches?: SaleDocBatch[];
  markingNumber: string;
  serialNumber: string;
  unitName?: string;
  unitId?: number | null;
  purchaseDocNumber?: string;
  purchaseDate?: string;
  items?: SaleDocLineItem[];
}

export interface SaleDocLineItem {
  id: number;
  productTableId: number;
  markingNumber: string | null;
  serialNumber: string | null;
  costPrice: number;
  amount: number;
  vatRateId: number | null;
  vatRateName?: string | null;
  vatAmount: number;
  totalAmount: number;
  purchaseDocNumber?: string;
  purchaseDate?: string;
}

export interface ProductTableByMarking {
  id?: number;
  productTableId?: number;
  productId: number;
  productName: string;
  markingNumber: string;
  serialNumber: string;
  unitName?: string;
  price?: number;
  vatRateId?: number | null;
}

export interface SaleProductStock {
  id?: number;
  productId: number;
  productName?: string;
  productMxik?: string | null;
  productGroupId?: number | null;
  productGroupName?: string | null;
  name?: string;
  barcode?: string;
  sapCode?: string;
  mxik?: string;
  quantity: number;
  reservedQuantity?: number;
  blockedQuantity?: number;
  availableQuantity?: number;
  unitId?: number | null;
  unitName?: string;
  unitCode?: string;
  price?: number;
  salePrice?: number;
  costPrice?: number;
  totalAmount?: number;
  currencyCode?: string;
  isPieceTracked?: boolean;
  batches?: SaleProductStockBatch[];
}

export interface SaleProductStockBatch {
  batchId: number;
  batchNumber?: string | null;
  receivedDate?: string | null;
  documentId?: number | null;
  quantity: number;
  reservedQuantity?: number;
  blockedQuantity?: number;
  availableQuantity: number;
  unitCost: number;
}

export interface SaleProductMarking {
  markingNumber: string;
  productTableId: number;
  batchId?: number;
}

export interface SaleDocumentAccountOption {
  id: number;
  number?: string | number;
  code?: string | number;
  name?: string;
}

export interface SaleSelectedProduct {
  id?: number | null;
  rowKey?: string;
  productId: number;
  /** A service: what it was, in words (1C «Содержание»). */
  description?: string | null;
  /** UI only: the product whose nomenclature accounts the line has taken (not sent). */
  productAccountsFor?: number;
  productName: string;
  mxik?: string;
  quantity: number;
  availableQuantity: number;
  costPrice: number;
  costPriceType?: "automatic" | "manual";
  amount?: number;
  netAmount?: number;
  vatAmount?: number;
  unitId: number;
  unitPrice: number;
  /** A retail line's discount, percent (1C «% скидки»): unitPrice is the price before it. */
  discountPercent?: number;
  inventoryAccountId: number | null;
  incomeAccountId: number | null;
  costAccountId: number | null;
  inventoryAccountName?: string;
  incomeAccountName?: string;
  costAccountName?: string;
  unitName?: string;
  vatRateId?: number | null;
  vatRateName?: string | null;
  markupPercent?: number;
  priceType?: "costPlusPercent" | "manual";
  /** The margin was typed by hand: the price follows the cost (quantity, scanned codes). UI only. */
  marginTyped?: boolean;
  isPieceTracked?: boolean;
  markings?: SaleProductMarking[];
  /** Units the seller states have no code (stock bought before marking). */
  unmarkedQuantity?: number;
  priceLayers?: SaleProductPriceLayer[];
  layers?: SaleProductPriceLayer[];
  /** Stock batches kept only to preview the cost when stock is taken as a whole. */
  stockLayers?: SaleProductPriceLayer[];
}

export interface SaleProductPriceLayer {
  /** Units of the batch in stock with no marking; absent when the source does not say. */
  unmarkedQuantity?: number;
  id?: number | null;
  batchId?: number | null;
  batchNumber?: string;
  documentId?: number | null;
  purchaseId?: number | null;
  productTableId?: number | null;
  productTableIds?: number[];
  purchaseDocNumber?: string;
  purchaseDate?: string;
  warehouseName?: string;
  availableQuantity: number;
  writeOffQuantity: number;
  costPrice: number;
  unitPrice: number;
  salePrice: number;
}

export interface SaleScannedProduct {
  scanId: number;
  productTableId: number;
  productId: number;
  productName: string;
  markingNumber: string;
  serialNumber: string;
  unitName?: string;
  price?: number;
  vatRateId?: number | null;
  scanStatus: "pending" | "confirmed";
}

export interface SalePricingLine extends SaleDocTable {
  rowKey: string;
  marginPercent: number;
  /**
   * The cost in the document's currency. costPrice is the stock cost and stock is kept in
   * UZS; a sale in USD prices and marks up against costPrice / rate.
   */
  docCostPrice: number;
}

export interface SaleProductGroupData {
  key: string;
  productId: number;
  productName: string;
  markingCount: number;
  lines: SalePricingLine[];
  totalQuantity: number;
}

export interface SaleDocumentLineGroup {
  key: string;
  description?: string | null;
  productId: number;
  productName: string;
  productMxik?: string;
  quantity: number;
  unitName?: string;
  unitPrice: number;
  amount: number;
  /** The discount given at the sale, percent; the prices are net of it. */
  discountPercent?: number;
  vatRateName?: string | null;
  vatAmount: number;
  totalAmount: number;
  /** What the goods cost (UZS): on a posted document the value taken off the batches. */
  costAmount: number;
  lines: SaleDocTable[];
}
