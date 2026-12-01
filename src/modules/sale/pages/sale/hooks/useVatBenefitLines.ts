import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { $axiosPrivate } from "@/services/AxiosService";

/** The VAT benefit a product's sale line falls under (the organization's applied benefits on the date). */
export interface VatBenefitLine {
  productId: number;
  taxBenefitId: number;
  effectKind: "EXEMPT" | "ZERO_RATE" | "REDUCED_RATE";
  vatRateId: number;
  rate: number;
  soliqCode: string | null;
  title: string;
  legalBasis: string | null;
}

/**
 * The benefits by product: their lines take the benefit's rate (the save applies them again — an
 * exemption or export is by law, not a choice). Nothing is asked for a non-payer.
 */
export const useVatBenefitLines = (
  date: string | null | undefined,
  counterpartyId: number | null | undefined,
  productIds: number[],
  enabled = true,
) => {
  const ids = useMemo(() => [...new Set(productIds.filter((id) => id > 0))].sort((a, b) => a - b), [productIds]);
  const query = useQuery({
    queryKey: ["tax-benefits", "vat-lines", date ?? null, counterpartyId ?? null, ids],
    queryFn: async () =>
      (
        await $axiosPrivate.post<VatBenefitLine[]>("/tax-benefits/vat-lines", {
          date: date || null,
          counterpartyId: counterpartyId || null,
          productIds: ids,
        })
      ).data,
    enabled: enabled && ids.length > 0,
    staleTime: 60 * 1000,
  });
  return useMemo(
    () => new Map((query.data ?? []).map((line) => [line.productId, line])),
    [query.data],
  );
};
