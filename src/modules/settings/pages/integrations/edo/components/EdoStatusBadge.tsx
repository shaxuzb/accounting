import { Tag } from "antd";
import { useTranslation } from "react-i18next";
import type { EdoDocumentStatusDto } from "../types/type";

const statusColors: Record<string, string> = {
  UNKNOWN: "default",
  DRAFT: "default",
  PENDING: "processing",
  PENDING_SIGNATURE: "gold",
  PARTNER_SIGNATURE_PENDING: "gold",
  AGENT_SIGNATURE_PENDING: "gold",
  DELETED: "red",
  ARCHIVED: "default",
  SIGNED: "cyan",
  SENT: "blue",
  RECEIVED: "geekblue",
  REJECTED: "error",
  COMPLETED: "success",
  CANCELLED: "default",
  FAILED: "error",
  RECONCILIATION_REQUIRED: "warning",
};

/** An EDO document's state in words, coloured (the operator's code itself is never shown). */
export default function EdoStatusBadge({
  status,
  className,
}: {
  status: EdoDocumentStatusDto | string;
  className?: string;
}) {
  const { t } = useTranslation();
  const code = typeof status === "string" ? status : status.code;
  return (
    <Tag color={statusColors[code] ?? "default"} className={className}>
      {t(`settings.integrations.edo.statuses.${code}`, {
        defaultValue: code,
      })}
    </Tag>
  );
}
