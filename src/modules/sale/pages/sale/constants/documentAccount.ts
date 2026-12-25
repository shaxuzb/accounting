export const saleDocumentTypeId = 3;
/** A service sold has its own accounts: income on 9030, not the goods' 9020. */
export const saleServiceDocumentTypeId = 4;

export const saleDocumentAccountRoleCodes = {
  customerSettlement: "customer_settlement",
  income: "sale_income",
  vat: "sale_vat",
  cost: "sale_cost",
  inventory: "sale_inventory",
} as const;

export const saleDocumentAccountChartAccountsPath = () =>
  `document-account-settings/${saleDocumentTypeId}/chart-accounts`;
