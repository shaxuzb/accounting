import { Alert, Button, Modal, Skeleton } from "antd";
import { Download } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useEdoFilePreview } from "../hooks";
import type { EdoFileSource } from "../types/type";
import { saveDownloadedEdoFile } from "../utils/fileDownload";

/** The address is made and revoked in one effect: a file from the cache must get a live one each time it is opened. */
function PdfFrame({ blob }: { blob: Blob }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (frame.current) frame.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <iframe ref={frame} title="PDF" className="h-full w-full border-0 bg-white" />;
}

/** The document itself, as the operator prints it; the actions depend on the list it is opened from. */
export default function EdoDocumentModal({
  source,
  title,
  subtitle,
  actions,
  onClose,
}: {
  source: EdoFileSource;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const file = useEdoFilePreview(source);

  return (
    <Modal
      open
      centered
      width={1040}
      title={
        <div className="pr-8">
          <div>{title}</div>
          {subtitle && <div className="text-sm font-normal text-secondary-text">{subtitle}</div>}
        </div>
      }
      onCancel={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            className="mr-auto"
            icon={<Download className="size-4" />}
            disabled={!file.data}
            onClick={() => file.data && saveDownloadedEdoFile(file.data)}
          >
            {t("settings.integrations.edo.actions.download")}
          </Button>
          {actions}
          <Button onClick={onClose}>{t("common.close")}</Button>
        </div>
      }
    >
      <div className="h-[72vh] overflow-hidden rounded-lg border border-border">
        {file.isLoading ? (
          <div className="p-5">
            <Skeleton active paragraph={{ rows: 10 }} />
          </div>
        ) : file.data?.isPdf ? (
          <PdfFrame blob={file.data.blob} />
        ) : (
          <Alert
            className="m-4"
            type={file.isError ? "error" : "info"}
            showIcon
            message={t(file.isError ? "settings.integrations.edo.errors.fileLoad" : "settings.integrations.edo.previewUnavailable")}
            action={
              file.isError && (
                <Button size="small" onClick={() => void file.refetch()}>
                  {t("common.reload")}
                </Button>
              )
            }
          />
        )}
      </div>
    </Modal>
  );
}
