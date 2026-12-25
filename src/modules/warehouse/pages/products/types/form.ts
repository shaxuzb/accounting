/** cmn_vat_rate «no_vat» (1C «Без НДС»). */
export const NO_VAT_RATE_ID = 5;

// URL searchParams → server kutadigan ko'rinish (isService → IsService)
export const buildProductListParams = (
  raw?: URLSearchParams | Record<string, unknown>,
) => {
  const params: Record<string, unknown> = {};
  if (!raw) return params;
  if (raw instanceof URLSearchParams) {
    raw.forEach((value, key) => {
      params[key] = value;
    });
  } else {
    Object.assign(params, raw);
  }
  if ("isService" in params) {
    params.IsService = params.isService;
    delete params.isService;
  }
  return params;
};
