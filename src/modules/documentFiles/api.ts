import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";

export type DocumentFilesSource = "sale" | "purchase";

export interface DocumentFile {
  id: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  isCertificate: boolean;
  createdDate: string;
}

const base = (source: DocumentFilesSource, documentId: number) =>
  `${source === "sale" ? "sale-docs" : "purchase-docs"}/${documentId}/attachments`;
const key = (source: DocumentFilesSource, documentId: number) => ["document-files", source, documentId];

export const useDocumentFiles = (source: DocumentFilesSource, documentId: number) =>
  useQuery({
    queryKey: key(source, documentId),
    queryFn: async () => (await $axiosPrivate.get<DocumentFile[]>(base(source, documentId))).data,
    enabled: documentId > 0,
  });

export const useAddDocumentFiles = (source: DocumentFilesSource, documentId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ files, isCertificate }: { files: File[]; isCertificate: boolean }) => {
      const form = new FormData();
      files.forEach((file) => form.append("files", file));
      form.append("isCertificate", String(isCertificate));
      await $axiosPrivate.post(base(source, documentId), form);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(source, documentId) }),
  });
};

export const useDeleteDocumentFile = (source: DocumentFilesSource, documentId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await $axiosPrivate.delete(`${base(source, documentId)}/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key(source, documentId) }),
  });
};

export const downloadDocumentFile = async (source: DocumentFilesSource, documentId: number, id: number) =>
  (await $axiosPrivate.get<Blob>(`${base(source, documentId)}/${id}`, { responseType: "blob" })).data;
