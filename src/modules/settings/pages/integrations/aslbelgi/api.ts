import { $axiosPrivate } from "@/services/AxiosService";

export interface AslBelgiConnection {
  status: "NOT_CONNECTED" | "ACTIVE" | "EXPIRING" | "EXPIRED" | "REJECTED";
  organizationTin: string | null;
  keyHint: string | null;
  expiresOn: string | null;
  daysLeft: number | null;
}

export interface MarkingCount {
  key: string;
  count: number;
}

export interface MarkingRun {
  startedAt: string;
  finishedAt: string;
  total: number;
  ok: number;
  warning: number;
  error: number;
  newProblems: number;
  problem: "KEY_REJECTED" | "ROLE_DENIED" | "SERVICE_UNAVAILABLE" | null;
}

export interface MarkingDashboard {
  connection: AslBelgiConnection;
  lastRun: MarkingRun | null;
  total: number;
  ok: number;
  warning: number;
  error: number;
  unchecked: number;
  overrides: number;
  overridesLast30Days: number;
  byStock: MarkingCount[];
  byAslStatus: MarkingCount[];
  byOwner: MarkingCount[];
  byReason: MarkingCount[];
  products: { productId: number; productName: string; total: number; ok: number; warning: number; error: number }[];
  history: MarkingRun[];
}

export interface MarkingProblem {
  id: number;
  code: string;
  productId: number;
  productName: string;
  aslProductName: string | null;
  result: "WARNING" | "ERROR";
  reasons: string[];
  aslStatus: string | null;
  owner: string;
  stockStatusId: number | null;
  problemSince: string | null;
  checkedAt: string;
}

export interface MarkingProblemQuery {
  page: number;
  pageSize: number;
  result?: string;
  reason?: string;
  search?: string;
}

export const markingMonitorKey = ["asl-belgi", "monitor"];
export const fetchMarkingMonitor = () =>
  $axiosPrivate.get<MarkingDashboard>("/integrations/asl-belgi/monitor").then((res) => res.data);
export const runMarkingMonitor = () =>
  $axiosPrivate.post<MarkingDashboard>("/integrations/asl-belgi/monitor/run", null, { timeout: 0 }).then((res) => res.data);
export const fetchMarkingProblems = (params: MarkingProblemQuery) =>
  $axiosPrivate
    .get<{ total: number; items: MarkingProblem[] }>("/integrations/asl-belgi/monitor/problems", { params })
    .then((res) => res.data);

export const aslBelgiConnectionEndpoint = "/integrations/asl-belgi/connection";
export const aslBelgiConnectionKey = ["asl-belgi", "connection"];
export const fetchAslBelgiConnection = () =>
  $axiosPrivate.get<AslBelgiConnection>(aslBelgiConnectionEndpoint).then((res) => res.data);
