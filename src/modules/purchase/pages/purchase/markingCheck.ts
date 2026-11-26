import type { AxiosError } from "axios";
import { $axiosPrivate } from "@/services/AxiosService";

export type MarkingResult = "OK" | "WARNING" | "ERROR" | "UNCHECKED";

export interface MarkingCheckItem {
  code: string;
  productId: number | null;
  result: MarkingResult;
  reasons: string[];
  status: string | null;
  gtin: string | null;
  expirationDate: string | null;
  owner: "Unknown" | "Supplier" | "Organization" | "Other";
  /** The goods as the operator's product card names them. */
  aslProductName: string | null;
  aslCategory: string | null;
  manufacturer: string | null;
}

export interface MarkingCheckResponse {
  /** The organization has its own ASL BELGISI key. */
  connected: boolean;
  /** The operator answered. */
  available: boolean;
  problem: "KEY_REJECTED" | "ROLE_DENIED" | "SERVICE_UNAVAILABLE" | null;
  canOverride: boolean;
  items: MarkingCheckItem[];
}

export interface MarkingCheckRequest {
  counterpartyId?: number | null;
  lines: { productId?: number | null; codes: string[] }[];
}

export const checkMarkings = (request: MarkingCheckRequest) =>
  $axiosPrivate.post<MarkingCheckResponse>("purchase-docs/marking-check", request).then((res) => res.data);

export const checkPurchaseMarkings = (id: string | number) =>
  $axiosPrivate.get<MarkingCheckResponse>(`purchase-docs/${id}/marking-check`).then((res) => res.data);

export interface MarkingUsage {
  code: string;
  productId: number;
  productName: string;
  purchaseId: number | null;
  docNumber: string | null;
}

/** Codes the organization already holds on another unit; the purchase being edited does not count. */
export const findUsedMarkings = (codes: string[], purchaseId?: number | null) =>
  $axiosPrivate
    .post<MarkingUsage[]>("purchase-docs/marking-usage", { codes, purchaseId: purchaseId ?? null })
    .then((res) => res.data);

/** The server stopped the posting: a code failed the ASL BELGISI check. */
export const isMarkingBlocked = (error: unknown) =>
  (error as AxiosError<{ title?: string }> | null)?.response?.data?.title === "PurchaseMarking.Blocked";

export const markingResultColor: Record<MarkingResult, string> = {
  OK: "green",
  WARNING: "orange",
  ERROR: "red",
  UNCHECKED: "default",
};
