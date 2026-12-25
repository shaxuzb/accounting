import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import { getJson } from "@/modules/accountings/services/request";

export const saleServicePath = "/main/sales/services";

export interface SaleServiceListItem {
  id: number;
  docNumber: string;
  docDate: string;
  serviceName: string;
  currencyCode?: string | null;
  comment?: string | null;
  counterparties: number;
  totalAmount: number;
  posted: number;
  unposted: number;
  cancelled: number;
}

export interface SaleServiceRow {
  saleId: number;
  saleNumber: string;
  statusId: number;
  counterpartyId: number;
  counterpartyName: string;
  contractId?: number | null;
  contractNumber?: string | null;
  quantity: number;
  unitPrice: number;
  description?: string | null;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  facturaNumber?: string | null;
}

export interface SaleServiceDocument {
  id: number;
  docNumber: string;
  docDate: string;
  productId: number;
  serviceName: string;
  currencyId: number;
  vatRateId?: number | null;
  priceIncludesVat: boolean;
  incomeAccountId?: number | null;
  comment?: string | null;
  rows: SaleServiceRow[];
}

export interface SaleServiceSave {
  docDate: string;
  productId: number;
  currencyId: number;
  /** 0 — the server takes the day's rate. */
  exchangeRate: number;
  vatRateId: number | null;
  priceIncludesVat: boolean;
  incomeAccountId: number | null;
  customerAccountId: number | null;
  vatAccountId: number | null;
  comment: string | null;
  rows: { counterpartyId: number; contractId: number | null; quantity: number; unitPrice: number; description: string | null }[];
}

const base = "/sale-services";
const listKey = ["sale-services"] as const;

export const useSaleServices = (params: Record<string, unknown>, enabled = true) =>
  useQuery({
    queryKey: [...listKey, "list", params],
    queryFn: () => getJson<SaleServiceListItem[]>(base, params),
    enabled,
  });

export const useSaleService = (id: number | null) =>
  useQuery({
    queryKey: [...listKey, id],
    queryFn: () => getJson<SaleServiceDocument>(`${base}/${id}`),
    enabled: Boolean(id),
  });

/** The sales a batch makes, posts or cancels show in the other lists too. */
const useBatchMutation = <TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) => {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => void client.invalidateQueries() });
};

export const useCreateSaleService = () =>
  useBatchMutation(async ({ body, post }: { body: SaleServiceSave; post: boolean }) => {
    const { data } = await $axiosPrivate.post<number>(post ? `${base}/posted` : base, body);
    return data;
  });

export const usePostSaleService = () => useBatchMutation((id: number) => $axiosPrivate.put(`${base}/${id}/post`));

export const useCancelSaleService = () => useBatchMutation((id: number) => $axiosPrivate.put(`${base}/${id}/cancel`));
