import type { ButtonProps } from "antd";
import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import DocumentStructureButton from "./DocumentStructureButton";

export const POSTED_DOCUMENT_STATUS_ID = 2;

interface AccountingEntriesButtonProps extends ButtonProps {
  documentId: string | number;
  documentTypeId?: string | number;
  statusId?: number | null;
  /** «Связанные документы» beside it; off in a list's column, where each row has its own page. */
  withStructure?: boolean;
}

export default function AccountingEntriesButton({
  documentId,
  documentTypeId,
  statusId,
  withStructure = true,
  block,
  ...buttonProps
}: AccountingEntriesButtonProps) {
  const { t } = useTranslation();
  const isPosted = statusId === POSTED_DOCUMENT_STATUS_ID;
  const query = new URLSearchParams({ documentId: String(documentId) });

  if (documentTypeId !== undefined) {
    query.set("documentTypeId", String(documentTypeId));
  }

  const button = (
    <Button {...buttonProps} block={block} disabled={!isPosted} />
  );
  // 1C keeps «Дт/Кт» and «Структура подчиненности» side by side on every document
  const structure =
    withStructure && documentTypeId !== undefined && Number(documentId) > 0 ? (
      <DocumentStructureButton documentTypeId={Number(documentTypeId)} documentId={Number(documentId)} block={block} />
    ) : null;

  if (isPosted) {
    return (
      <>
      {structure}
      <Link
        to={`/main/accountingentriesreport?${query.toString()}`}
        className={block ? "block" : undefined}
      >
        {button}
      </Link>
      </>
    );
  }

  return (
    <>
      {structure}
      <Tooltip title={t("common.accountingEntriesPostedOnly")}>
        <span className={block ? "block" : "inline-flex"}>{button}</span>
      </Tooltip>
    </>
  );
}
