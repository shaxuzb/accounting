import { $axiosPrivate } from "@/services/AxiosService";
import { edoEndpoints } from "./constants/endpoints";
import type {
  EdoActiveProviderRequestDto,
  EdoAuthChallengeDto,
  EdoAuthChallengeQuery,
  EdoAuthCompleteDto,
  EdoAuthCompleteRequestDto,
  EdoFakturaAuthCompleteRequestDto,
  EdoAllDocumentsQueryDto,
  EdoCapabilitiesResponseDto,
  EdoDocumentStatusDto,
  EdoDocumentDto,
  EdoDownloadedFile,
  EdoInboxListDto,
  EdoInboxQueryDto,
  EdoInboxRejectDto,
  EdoInboxRejectRequestDto,
  EdoOutboxQueryDto,
  EdoOutboxCreateDto,
  EdoOutboxFacturaCreateRequestDto,
  EdoOutboxSignDto,
  EdoOutboxSignRequestDto,
  EdoProviderDocumentStatusResponseDto,
  EdoPublicInboxSummaryDto,
  EdoProviderCode,
  EdoProviderDto,
} from "./types/type";

const getFileName = (disposition?: string) => {
  if (!disposition) return "edo-document";
  const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) return decodeURIComponent(utfMatch[1]);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1] ?? "edo-document";
};

const hasPdfSignature = async (blob: Blob) => {
  if (blob.size < 5) return false;
  const signature = new TextDecoder().decode(
    await blob.slice(0, 5).arrayBuffer(),
  );
  return signature === "%PDF-";
};

export const edoService = {
  activeProvider: () =>
    $axiosPrivate
      .get<EdoProviderDto | "">(edoEndpoints.activeProvider)
      // 204: the organization has not chosen a provider yet
      .then((response) => response.data || null),

  capabilities: () =>
    $axiosPrivate
      .get<EdoCapabilitiesResponseDto>(edoEndpoints.capabilities)
      .then((response) => response.data),

  setActiveProvider: (payload: EdoActiveProviderRequestDto) =>
    $axiosPrivate
      .put<EdoProviderDto>(edoEndpoints.activeProvider, payload)
      .then((response) => response.data),

  authChallenge: (params: EdoAuthChallengeQuery) =>
    $axiosPrivate
      .get<EdoAuthChallengeDto>(edoEndpoints.authChallenge, { params })
      .then((response) => response.data),

  authComplete: (
    providerCode: EdoProviderCode,
    payload: EdoAuthCompleteRequestDto | EdoFakturaAuthCompleteRequestDto,
  ) =>
    $axiosPrivate
      .post<EdoAuthCompleteDto>(
        providerCode === "FAKTURA"
          ? edoEndpoints.fakturaAuthComplete
          : edoEndpoints.authComplete,
        payload,
      )
      .then((response) => response.data),

  createOutboxFactura: (payload: EdoOutboxFacturaCreateRequestDto) =>
    $axiosPrivate
      .post<EdoOutboxCreateDto>(edoEndpoints.outboxFacturas, payload)
      .then((response) => response.data),

  signOutbox: (
    id: string | number,
    payload: EdoOutboxSignRequestDto,
  ) =>
    $axiosPrivate
      .post<EdoOutboxSignDto>(edoEndpoints.outboxSign(id), payload)
      .then((response) => response.data),

  inbox: (params: EdoInboxQueryDto) =>
    $axiosPrivate
      .get<EdoInboxListDto>(edoEndpoints.inbox, { params })
      .then((response) => response.data),

  outbox: (params: EdoOutboxQueryDto) =>
    $axiosPrivate
      .get<EdoInboxListDto>(edoEndpoints.outbox, { params })
      .then((response) => response.data),

  allDocuments: (params: EdoAllDocumentsQueryDto) =>
    $axiosPrivate
      .get<EdoInboxListDto>(edoEndpoints.allDocuments, { params })
      .then((response) => response.data),

  document: (id: string | number) =>
    $axiosPrivate
      .get<EdoDocumentDto>(edoEndpoints.document(id))
      .then((response) => response.data),

  inboxSummary: () =>
    $axiosPrivate
      .get<EdoPublicInboxSummaryDto>(edoEndpoints.inboxSummary)
      .then((response) => response.data),

  rejectInbox: (
    id: string | number,
    payload: EdoInboxRejectRequestDto,
  ) =>
    $axiosPrivate
      .post<EdoInboxRejectDto>(edoEndpoints.inboxReject(id), payload)
      .then((response) => response.data),

  /** By our record's id, or — for a listed document not stored here — by its id at the operator. */
  downloadFile: async (
    id: string | number | { providerDocumentId: string; documentType?: string },
  ): Promise<EdoDownloadedFile> => {
    try {
      const byProvider = typeof id === "object";
      const response = await $axiosPrivate.get<Blob>(
        byProvider ? edoEndpoints.providerFile(id.providerDocumentId) : edoEndpoints.file(id),
        {
        params: byProvider ? { documentType: id.documentType } : undefined,
        responseType: "blob",
        headers: { Accept: "application/pdf, application/octet-stream" },
        },
      );
      const fileName = getFileName(response.headers["content-disposition"]);
      const contentType = String(
        response.headers["content-type"] || response.data.type || "application/octet-stream",
      );
      const isPdf =
        contentType.toLocaleLowerCase().includes("application/pdf") ||
        fileName.toLocaleLowerCase().endsWith(".pdf") ||
        (await hasPdfSignature(response.data));
      const resolvedFileName =
        isPdf && !fileName.toLocaleLowerCase().endsWith(".pdf")
          ? `${fileName}.pdf`
          : fileName;
      const blob = isPdf && response.data.type !== "application/pdf"
        ? new Blob([response.data], { type: "application/pdf" })
        : response.data;

      return {
        blob,
        fileName: resolvedFileName,
        contentType,
        isPdf,
      };
    } catch (error) {
      if (
        typeof error === "object" &&
        error &&
        "response" in error &&
        (error as { response?: { data?: unknown } }).response?.data instanceof Blob
      ) {
        const blob = (error as { response: { data: Blob } }).response.data;
        if (blob.type.includes("json")) {
          const problem = JSON.parse(await blob.text()) as { detail?: string };
          throw new Error(problem.detail ?? "EDO file download failed", {
            cause: error,
          });
        }
      }
      throw error;
    }
  },

  outboxStatus: (id: string | number) =>
    $axiosPrivate
      .get<EdoDocumentStatusDto>(edoEndpoints.outboxStatus(id))
      .then((response) => response.data),

  remoteOutboxStatus: (providerDocumentId?: string) =>
    $axiosPrivate
      .get<EdoProviderDocumentStatusResponseDto>(
        edoEndpoints.remoteOutboxStatus,
        { params: providerDocumentId ? { providerDocumentId } : undefined },
      )
      .then((response) => response.data),

  inboxStatus: (id: string | number) =>
    $axiosPrivate
      .get<EdoDocumentStatusDto>(edoEndpoints.inboxStatus(id))
      .then((response) => response.data),
};
