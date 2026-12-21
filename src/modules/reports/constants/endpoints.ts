/**
 * Operativ hisobotlar backendda `api/reports/<modul>` ostida turadi va har biri
 * uchta endpoint beradi: ro'yxat, bitta yozuv va eksport. Bu yerda ro'yxat va
 * eksport manzillari saqlanadi — detal sahifalari hujjat modullarining o'zida
 * ochiladi, shuning uchun `byId` bu yerda ishlatilmaydi.
 */
export const operationalReportEndpoints = {
  sales: {
    list: "/reports/sales/documents",
    export: "/reports/sales/documents/export",
  },
  purchase: {
    list: "/reports/purchase/documents",
    export: "/reports/purchase/documents/export",
  },
  warehouseTransfers: {
    list: "/reports/warehouse/transfers",
    export: "/reports/warehouse/transfers/export",
  },
  inventoryCounts: {
    list: "/reports/warehouse/counts",
    export: "/reports/warehouse/counts/export",
  },
  bank: {
    list: "/reports/bank/operations",
    export: "/reports/bank/operations/export",
  },
  cash: {
    list: "/reports/cash/operations",
    export: "/reports/cash/operations/export",
  },
  receivable: {
    list: "/reports/receivable/turnover",
    export: "/reports/receivable/turnover/export",
  },
  payable: {
    list: "/reports/payable/turnover",
    export: "/reports/payable/turnover/export",
  },
} as const;

/** Filterlardagi selectlar uchun ma'lumotnoma manzillari. */
export const reportManualEndpoints = {
  counterparties: "/manuals/counterparties",
  warehouses: "/manuals/warehouses",
  cashBoxes: "/manuals/cash-boxes",
  orgBankAccounts: "/manuals/org-bank-accounts",
} as const;
