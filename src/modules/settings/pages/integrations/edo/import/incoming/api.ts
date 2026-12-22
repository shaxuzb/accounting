import { $axiosPrivate } from "@/services/AxiosService";

const base = "purchase-docs/edo-auto-import";

export interface IncomingDocument {
  id: number;
  providerDocumentId: string;
  documentType?: string | null;
  number?: string | null;
  date?: string | null;
  sellerName?: string | null;
  sellerTin?: string | null;
  total?: number | null;
  content?: "GOODS" | "SERVICE" | "MIXED" | null;
  isCorrection: boolean;
  extraCostId?: number | null;
  extraCostNumber?: string | null;
  extraCostDate?: string | null;
  extraCostAmount?: number | null;
  state: "NEW" | "EXTRA_COST" | "QUESTION" | "DRAFT" | "DOUBLE" | "EXISTS" | "WORKING" | "SKIPPED" | "ERROR";
  question?: string | null;
  correctsNumber?: string | null;
  purchaseId?: number | null;
  purchaseNumber?: string | null;
  purchaseDate?: string | null;
  purchaseTotal?: number | null;
}

export interface PurchasePreview {
  candidateId: number;
  number?: string | null;
  date?: string | null;
  supplierName?: string | null;
  supplierTin?: string | null;
  isNewSupplier: boolean;
  contractNumber?: string | null;
  contractDate?: string | null;
  isNewContract: boolean;
  warehouseName?: string | null;
  question?: string | null;
  netAmount: number;
  vatAmount: number;
  total?: number | null;
  lines: {
    sellerName?: string | null;
    productName?: string | null;
    isNewProduct: boolean;
    isService: boolean;
    mxik?: string | null;
    packageName?: string | null;
    quantity?: number | null;
    unitPrice?: number | null;
    netAmount?: number | null;
    vatRate?: number | null;
    vatAmount?: number | null;
    total?: number | null;
    markCount: number;
  }[];
}

export interface ProductQuestion {
  name: string;
  catalogName?: string | null;
  mxik?: string | null;
  packageName?: string | null;
  isService: boolean;
  question: string;
  canCreate: boolean;
  documentCount: number;
  quantity: number;
  lineIds: number[];
  options: { id: number; name: string; unitName?: string | null }[];
}

export interface IncomingInvoices {
  provider?: string | null;
  isSupported: boolean;
  isSignedIn: boolean;
  isEnabled: boolean;
  importFrom?: string | null;
  warehouseId?: number | null;
  lastRunAt?: string | null;
  isRunning: boolean;
  errorCode?: string | null;
  warehouses: { id: number; name: string }[];
  documents: IncomingDocument[];
  products: ProductQuestion[];
}

export interface AwaitingDocument {
  id: string;
  number?: string | null;
  date?: string | null;
  documentType: string;
  sellerName?: string | null;
  sellerTin?: string | null;
  total?: number | null;
}

export interface SignRequest {
  reason?: string;
  preparedPkcs7?: string;
  signatureHex?: string;
}

const post = (path: string, body?: unknown) =>
  $axiosPrivate.post<IncomingInvoices>(`${base}/${path}`, body).then((x) => x.data);

export const incomingApi = {
  get: () => $axiosPrivate.get<IncomingInvoices>(base).then((x) => x.data),
  saveSettings: (body: { isEnabled: boolean; importFrom?: string; warehouseId?: number }) =>
    $axiosPrivate.put<IncomingInvoices>(`${base}/settings`, body).then((x) => x.data),
  run: () => post("run"),
  accept: (ids: number[]) => post("accept", { ids }),
  preview: (id: number) => $axiosPrivate.post<PurchasePreview>(`${base}/documents/${id}/preview`).then((x) => x.data),
  answerProduct: (body: { lineIds: number[]; productId?: number; createNew: boolean }) => post("products", body),
  answerDocument: (id: number, action: "SAME" | "CREATE" | "SKIP") => post(`documents/${id}`, { action }),
  awaiting: () => $axiosPrivate.get<AwaitingDocument[]>(`${base}/awaiting`).then((x) => x.data),
  sign: (id: string, action: "accept" | "reject", body: SignRequest) =>
    $axiosPrivate
      .post<{ payload?: string | null; isDone: boolean }>(`${base}/awaiting/${encodeURIComponent(id)}/${action}`, body)
      .then((x) => x.data),
};

export const incomingKeys = {
  list: ["edo-incoming", "list"] as const,
  awaiting: ["edo-incoming", "awaiting"] as const,
};
