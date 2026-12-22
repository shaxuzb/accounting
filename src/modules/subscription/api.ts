import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

export type SubscriptionState = "TRIAL" | "ACTIVE" | "GRACE" | "READ_ONLY" | "SUSPENDED";

export interface SubscriptionPlan {
  id: number;
  code: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  organizationLimit?: number | null;
  userLimit?: number | null;
}

/** One for all the organizations of the customer. */
export interface Subscription {
  plan: SubscriptionPlan;
  state: SubscriptionState;
  canWrite: boolean;
  /** The last day of the trial or of what was paid; none — no end. */
  until?: string | null;
  /** The day writing closes if nothing is paid. */
  readOnlyFrom?: string | null;
  isUnlimited: boolean;
  discountPercent: number;
  organizationsCount: number;
  usersCount: number;
  /** The seller's details are filled in: a document to pay by can be made. */
  canInvoice: boolean;
}

export interface SubscriptionInvoice {
  id: number;
  number: string;
  planName: string;
  months: number;
  amount: number;
  issuedDate: string;
  isPaid: boolean;
}

export interface SubscriptionPayment {
  id: number;
  planName: string;
  method: string;
  amount: number;
  paidDate: string;
  documentNumber?: string | null;
  periodFrom: string;
  periodTo: string;
}

const useSubscriptionQuery = <T,>(name: string, url: string, refetchInterval?: number) => {
  const organizationId = useAppSelector((state) => state.organization.id);
  return useQuery({
    queryKey: ["subscription", organizationId, name],
    queryFn: async () => (await $axiosPrivate.get<T>(url)).data,
    staleTime: 60 * 1000,
    refetchInterval,
    retry: false,
  });
};

export const useSubscription = () => useSubscriptionQuery<Subscription>("current", "/subscription", 10 * 60 * 1000);
export const useSubscriptionPlans = () => useSubscriptionQuery<SubscriptionPlan[]>("plans", "/subscription/plans");
export const useSubscriptionPayments = () => useSubscriptionQuery<SubscriptionPayment[]>("payments", "/subscription/payments");
export const useSubscriptionInvoices = () => useSubscriptionQuery<SubscriptionInvoice[]>("invoices", "/subscription/invoices");

/** Downloads the document to pay by; `id` — one issued before, otherwise a new one is made. */
export const useOpenInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id?: number; planId?: number; months?: number }) => {
      const id = input.id ?? (await $axiosPrivate.post<SubscriptionInvoice>("/subscription/invoices", input)).data.id;
      const { data } = await $axiosPrivate.get<Blob>(`/subscription/invoices/${id}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `OB-${String(id).padStart(6, "0")}.pdf`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: errorHandlers,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["subscription"] }),
  });
};
