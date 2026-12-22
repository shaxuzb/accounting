import { Alert, Button, Input, Modal, Popconfirm } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useEimzo } from "@/features/eimzo";
import { useLoadEimzoKeys } from "../../hooks/useLoadEimzoKeys";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { numberSpacing } from "@/utils/utils";
import EimzoCertificateSelect from "../../components/EimzoCertificateSelect";
import { createEimzoSignature } from "../../utils/eimzoSignature";
import { incomingApi, type AwaitingDocument } from "./api";

/** Signs or rejects an incoming document with the user's own E-IMZO key; it cannot be undone at the operator. */
export default function SignDocumentModal({
  document,
  action,
  onClose,
  onDone,
}: {
  document: AwaitingDocument;
  action: "accept" | "reject";
  onClose: () => void;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { isInstalled, keyList, prepareKey } = useEimzo();
  useLoadEimzoKeys();
  const [serial, setSerial] = useState<string>();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const certificates = useMemo(() => keyList.filter((x) => !x.expired), [keyList]);
  const certificate = certificates.find((x) => x.serialNumber === serial);
  const isReject = action === "reject";
  const ready = isInstalled && Boolean(certificate) && (!isReject || Boolean(reason.trim()));

  const submit = async () => {
    if (!certificate) return;
    setBusy(true);
    try {
      const body = isReject ? { reason: reason.trim() } : {};
      const challenge = await incomingApi.sign(document.id, action, body);
      if (challenge.payload) {
        const keyId = await prepareKey(certificate);
        const signature = await createEimzoSignature(keyId, challenge.payload);
        await incomingApi.sign(document.id, action, { ...body, ...signature });
      }
      toast.success(t(isReject ? "edoIncoming.sign.rejected" : "edoIncoming.sign.accepted"));
      onDone();
    } catch (error) {
      errorHandlers(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      maskClosable={false}
      width={560}
      title={t(isReject ? "edoIncoming.sign.rejectTitle" : "edoIncoming.sign.acceptTitle")}
      onCancel={busy ? undefined : onClose}
      footer={[
        <Button key="cancel" disabled={busy} onClick={onClose}>
          {t("common.cancel")}
        </Button>,
        <Popconfirm
          key="ok"
          title={t(isReject ? "edoIncoming.sign.rejectConfirm" : "edoIncoming.sign.acceptConfirm", { number: document.number ?? "—" })}
          description={t("edoIncoming.sign.final")}
          okText={t(isReject ? "edoIncoming.sign.reject" : "edoIncoming.sign.accept")}
          okButtonProps={{ danger: isReject }}
          cancelText={t("common.cancel")}
          disabled={busy || !ready}
          onConfirm={() => void submit()}
        >
          <Button type="primary" danger={isReject} loading={busy} disabled={!ready} className="ml-2">
            {t(isReject ? "edoIncoming.sign.reject" : "edoIncoming.sign.accept")}
          </Button>
        </Popconfirm>,
      ]}
    >
      <div className="space-y-4 pt-2">
        <div>
          <div className="font-medium">{document.sellerName ?? document.sellerTin}</div>
          <div className="text-sm text-secondary-text">
            № {document.number ?? "—"}
            {document.total != null && ` · ${numberSpacing(document.total)}`}
          </div>
        </div>
        <Alert type="warning" showIcon message={t("edoIncoming.sign.final")} />
        {!isInstalled && <Alert type="error" showIcon message={t("settings.integrations.eimzo.notInstalled")} />}
        {isReject && (
          <div>
            <label className="mb-1 block text-sm font-medium">{t("edoIncoming.sign.reason")} *</label>
            <Input.TextArea rows={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium">{t("edoIncoming.sign.key")} *</label>
          <EimzoCertificateSelect certificates={certificates} value={serial} onChange={setSerial} />
        </div>
      </div>
    </Modal>
  );
}
