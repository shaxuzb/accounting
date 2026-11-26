import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty, Modal, Spin, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import type { AxiosError } from "axios";
import dayjs from "dayjs";
import { Download, FileText, LogIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { $axiosPrivate } from "@/services/AxiosService";
import { edoService } from "@/modules/settings/pages/integrations/edo/api";
import EdoStatusBadge from "@/modules/settings/pages/integrations/edo/components/EdoStatusBadge";
import { useEdoActiveProvider, useEdoAuthSession } from "@/modules/settings/pages/integrations/edo/hooks";
import type { EdoDocumentStatusDto } from "@/modules/settings/pages/integrations/edo/types/type";
import {
  isEdoAuthSessionActive,
  readEdoAuthSession,
} from "@/modules/settings/pages/integrations/edo/utils/authSession";
import { saveDownloadedEdoFile } from "@/modules/settings/pages/integrations/edo/utils/fileDownload";

interface PurchaseEsfItem {
  providerDocumentId: string;
  documentType: string | null;
  number: string | null;
  date: string | null;
  partnerInn: string | null;
  partnerName: string | null;
  total: number;
  status: string;
}

interface PurchaseEsf {
  status: "FOUND" | "AMBIGUOUS" | "NOT_FOUND";
  matchedBy: "LINK" | "NUMBER" | "AMOUNT" | null;
  esf: PurchaseEsfItem | null;
  candidates: PurchaseEsfItem[];
}

const edoWorkspacePath = "/main/settings/integrations/edo";
const money = (value: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(value);
const isSessionError = (error: unknown) =>
  (error as AxiosError<{ title?: string }> | null)?.response?.data?.title === "IntegrationUnauthorized";

/** The PDF in the page; its address outlives a remount and is freed a while after it is closed. */
function PdfFrame({ blob, title }: { blob: Blob; title: string }) {
  const [url] = useState(() => URL.createObjectURL(blob));
  useEffect(() => () => void setTimeout(() => URL.revokeObjectURL(url), 60_000), [url]);
  return <iframe src={url} title={title} className="h-[70vh] w-full rounded-lg border border-border" />;
}

function PurchaseEsfContent({ purchaseId }: { purchaseId: number | string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const provider = useEdoActiveProvider();
  const providerCode = provider.data?.code;
  const session = useEdoAuthSession(providerCode);
  const signedIn = isEdoAuthSessionActive((providerCode ? readEdoAuthSession(providerCode) : null) ?? session);
  const [picked, setPicked] = useState<PurchaseEsfItem | null>(null);

  const found = useQuery({
    queryKey: ["purchase-esf", purchaseId],
    queryFn: async () => (await $axiosPrivate.get<PurchaseEsf>(`/purchase-docs/${purchaseId}/esf`)).data,
    enabled: signedIn,
    retry: false,
  });
  const esf = picked ?? found.data?.esf ?? null;
  const file = useQuery({
    queryKey: ["purchase-esf-file", esf?.providerDocumentId],
    queryFn: () =>
      edoService.downloadFile({ providerDocumentId: esf!.providerDocumentId, documentType: esf!.documentType ?? undefined }),
    enabled: Boolean(esf),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  if (provider.isLoading) return <Spin className="block py-10" />;

  if (!signedIn || isSessionError(found.error) || isSessionError(file.error))
    return (
      <Alert
        showIcon
        type="info"
        message={t("purchase.esf.signIn")}
        action={
          <Button
            type="primary"
            icon={<LogIn className="size-4" />}
            onClick={() => navigate(`${edoWorkspacePath}?returnTo=${encodeURIComponent(location.pathname + location.search)}`)}
          >
            {t("purchase.esf.signInButton")}
          </Button>
        }
      />
    );

  if (found.isLoading) return <Spin className="block py-10" tip={t("purchase.esf.searching")}><div className="h-24" /></Spin>;
  if (found.error) return <Alert showIcon type="error" message={t("purchase.esf.failed")} />;

  if (esf)
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">№ {esf.number ?? "—"}</span>
          {esf.date && <span>{dayjs(esf.date).format("DD.MM.YYYY")}</span>}
          {esf.partnerName && <span className="text-(--theme-text-secondary)">{esf.partnerName}</span>}
          <span className="font-medium">{money(esf.total)}</span>
          <EdoStatusBadge status={{ code: esf.status } as EdoDocumentStatusDto} />
          {!picked && found.data?.matchedBy === "AMOUNT" && <Tag color="orange">{t("purchase.esf.byAmount")}</Tag>}
          <div className="ml-auto flex gap-2">
            {picked && <Button onClick={() => setPicked(null)}>{t("purchase.esf.back")}</Button>}
            <Button
              icon={<Download className="size-4" />}
              disabled={!file.data}
              onClick={() => file.data && saveDownloadedEdoFile(file.data)}
            >
              {t("purchase.esf.download")}
            </Button>
          </div>
        </div>
        {file.isLoading ? (
          <Spin className="block py-10" />
        ) : file.error ? (
          <Alert showIcon type="error" message={t("purchase.esf.fileFailed")} />
        ) : file.data?.isPdf ? (
          <PdfFrame key={esf.providerDocumentId} blob={file.data.blob} title={`ESF ${esf.number ?? ""}`} />
        ) : (
          <Alert showIcon type="info" message={t("purchase.esf.notPdf")} />
        )}
      </div>
    );

  const candidates = found.data?.candidates ?? [];
  if (candidates.length === 0) return <Empty description={t("purchase.esf.notFound")} />;

  const columns: TableColumnsType<PurchaseEsfItem> = [
    { title: t("purchase.esf.number"), dataIndex: "number", render: (value: string | null) => value ?? "—" },
    { title: t("purchase.esf.date"), dataIndex: "date", render: (value: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "—") },
    { title: t("purchase.esf.supplier"), dataIndex: "partnerName", render: (value: string | null) => value ?? "—" },
    { title: t("purchase.esf.total"), dataIndex: "total", align: "right", render: money },
    { title: t("purchase.esf.state"), dataIndex: "status", render: (code: string) => <EdoStatusBadge status={{ code } as EdoDocumentStatusDto} /> },
    { width: 110, render: (_, row) => <Button size="small" onClick={() => setPicked(row)}>{t("purchase.esf.open")}</Button> },
  ];
  return (
    <div className="space-y-3">
      <Alert
        showIcon
        type="warning"
        message={t(found.data?.status === "AMBIGUOUS" ? "purchase.esf.several" : "purchase.esf.pick")}
      />
      <Table rowKey="providerDocumentId" size="small" columns={columns} dataSource={candidates} pagination={false} scroll={{ x: "max-content" }} />
    </div>
  );
}

/** The supplier's invoice (ESF) of a purchase, found at the EDO operator and shown as its PDF. */
export default function PurchaseEsfButton({ purchaseId }: { purchaseId: number | string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<FileText className="size-4" />} onClick={() => setOpen(true)}>
        {t("purchase.esf.button")}
      </Button>
      <Modal open={open} width={1040} footer={null} destroyOnHidden title={t("purchase.esf.title")} onCancel={() => setOpen(false)}>
        {open && <PurchaseEsfContent purchaseId={purchaseId} />}
      </Modal>
    </>
  );
}
