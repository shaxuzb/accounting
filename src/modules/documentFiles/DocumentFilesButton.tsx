import { Badge, Button } from "antd";
import { Paperclip } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import DocumentFilesModal from "./DocumentFilesModal";
import { useDocumentFiles, type DocumentFilesSource } from "./api";

interface Props {
  source: DocumentFilesSource;
  documentId: number;
  /** Who may change the document may add and delete its files. */
  canEdit: boolean;
}

/** «Fayllar» of a document (1C «Присоединенные файлы», «Сертификаты»), with how many it has. */
export default function DocumentFilesButton({ source, documentId, canEdit }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { data: files = [] } = useDocumentFiles(source, documentId);
  return (
    <>
      <Badge count={files.length} size="small" color="blue">
        <Button icon={<Paperclip className="size-4" />} onClick={() => setOpen(true)}>
          {t("documentFiles.button")}
        </Button>
      </Badge>
      {open && (
        <DocumentFilesModal source={source} documentId={documentId} canEdit={canEdit} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
