import { App, Button, Empty, Modal, Spin, Tag, Tooltip, Upload } from "antd";
import { Award, Download, Eye, FileImage, FileText, Trash2, Upload as UploadIcon } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import {
  downloadDocumentFile,
  useAddDocumentFiles,
  useDeleteDocumentFile,
  useDocumentFiles,
  type DocumentFile,
  type DocumentFilesSource,
} from "./api";

interface Props {
  source: DocumentFilesSource;
  documentId: number;
  canEdit: boolean;
  onClose: () => void;
}

const accept = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx";
const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const isImage = (file: DocumentFile) => file.contentType.startsWith("image/");
const canPreview = (file: DocumentFile) => isImage(file) || file.contentType === "application/pdf";

/** The files kept with a document: added, looked at in place, downloaded, deleted. */
export default function DocumentFilesModal({ source, documentId, canEdit, onClose }: Props) {
  const { t } = useTranslation();
  const { modal } = App.useApp();
  const { data: files = [], isLoading } = useDocumentFiles(source, documentId);
  const add = useAddDocumentFiles(source, documentId);
  const remove = useDeleteDocumentFile(source, documentId);
  const [preview, setPreview] = useState<{ file: DocumentFile; url: string } | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const previewUrl = preview?.url;
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const fetchUrl = async (file: DocumentFile) => {
    setLoadingId(file.id);
    try {
      return URL.createObjectURL(await downloadDocumentFile(source, documentId, file.id));
    } catch (error) {
      errorHandlers(error);
      return null;
    } finally {
      setLoadingId(null);
    }
  };

  const show = async (file: DocumentFile) => {
    const url = await fetchUrl(file);
    if (url) setPreview({ file, url });
  };

  const download = async (file: DocumentFile) => {
    const url = await fetchUrl(file);
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = file.fileName;
    link.click();
    // the browser takes the address a moment after the click
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const upload = async (picked: File[], isCertificate: boolean) => {
    try {
      await add.mutateAsync({ files: picked, isCertificate });
      toast.success(t("documentFiles.added"));
    } catch (error) {
      errorHandlers(error);
    }
  };

  const picker = (isCertificate: boolean, label: string, icon: React.ReactNode) => (
    <Upload
      multiple
      accept={accept}
      showUploadList={false}
      disabled={add.isPending}
      beforeUpload={(file, list) => {
        // called once per file: the whole choice goes in one request, with the last of them
        if (file === list[list.length - 1]) void upload(list, isCertificate);
        return false;
      }}
    >
      <Button icon={icon} loading={add.isPending}>
        {label}
      </Button>
    </Upload>
  );

  return (
    <>
      <Modal open maskClosable={false} footer={null} width={720} title={t("documentFiles.title")} onCancel={onClose}>
        {canEdit && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {picker(false, t("documentFiles.add"), <UploadIcon className="size-4" />)}
            {picker(true, t("documentFiles.addCertificate"), <Award className="size-4" />)}
            <span className="text-xs text-secondary-text">{t("documentFiles.hint")}</span>
          </div>
        )}
        <Spin spinning={isLoading}>
          {files.length === 0 ? (
            <Empty description={t("documentFiles.empty")} />
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {files.map((file) => (
                <div key={file.id} className="flex items-center gap-2 px-3 py-2">
                  {isImage(file) ? <FileImage className="size-4 shrink-0" /> : <FileText className="size-4 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate" title={file.fileName}>
                      {file.fileName}
                    </div>
                    <div className="text-xs text-secondary-text">
                      {size(file.fileSize)} · {dayjs(file.createdDate).format("DD.MM.YYYY HH:mm")}
                    </div>
                  </div>
                  {file.isCertificate && <Tag color="gold">{t("documentFiles.certificate")}</Tag>}
                  {canPreview(file) && (
                    <Tooltip title={t("documentFiles.view")}>
                      <Button
                        type="text"
                        aria-label={t("documentFiles.view")}
                        icon={<Eye className="size-4" />}
                        loading={loadingId === file.id}
                        onClick={() => void show(file)}
                      />
                    </Tooltip>
                  )}
                  <Tooltip title={t("documentFiles.download")}>
                    <Button
                      type="text"
                      aria-label={t("documentFiles.download")}
                      icon={<Download className="size-4" />}
                      onClick={() => void download(file)}
                    />
                  </Tooltip>
                  {canEdit && (
                    <Tooltip title={t("common.delete")}>
                      <Button
                        type="text"
                        danger
                        aria-label={t("common.delete")}
                        icon={<Trash2 className="size-4" />}
                        onClick={() =>
                          modal.confirm({
                            title: t("documentFiles.deleteTitle"),
                            content: file.fileName,
                            okText: t("common.delete"),
                            cancelText: t("common.cancel"),
                            okButtonProps: { danger: true },
                            onOk: () => remove.mutateAsync(file.id).catch(errorHandlers),
                          })
                        }
                      />
                    </Tooltip>
                  )}
                </div>
              ))}
            </div>
          )}
        </Spin>
      </Modal>
      {preview && (
        <Modal open footer={null} width={960} title={preview.file.fileName} onCancel={() => setPreview(null)}>
          {isImage(preview.file) ? (
            <img src={preview.url} alt={preview.file.fileName} className="mx-auto max-h-[70vh] object-contain" />
          ) : (
            <iframe title={preview.file.fileName} src={preview.url} className="h-[70vh] w-full border-0" />
          )}
        </Modal>
      )}
    </>
  );
}
