import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Input, Modal, Spin, Tag } from "antd";
import { useTranslation } from "react-i18next";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import type { MarkingCheckResponse } from "../markingCheck";

interface Props {
  load: () => Promise<MarkingCheckResponse>;
  submit: (reason: string) => Promise<void>;
  onClose: () => void;
}

/** The codes that stopped a purchase; one who may do so posts it all the same, with a reason. */
export default function PurchaseMarkingBlockModal({ load, submit, onClose }: Props) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const check = useQuery({ queryKey: ["purchase-marking-block", load], queryFn: load, retry: false, gcTime: 0 });
  const failed = (check.data?.items ?? []).filter((item) => item.result === "ERROR");
  const canOverride = check.data?.canOverride === true;

  const confirm = async () => {
    setBusy(true);
    try {
      await submit(reason.trim());
      onClose();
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
      width={720}
      title={check.data ? t("aslBelgi.check.blockedTitle", { count: failed.length }) : undefined}
      onCancel={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{t("aslBelgi.check.backToFix")}</Button>
          {canOverride && (
            <Button danger type="primary" loading={busy} disabled={reason.trim().length < 5} onClick={() => void confirm()}>
              {t("aslBelgi.check.postAnyway")}
            </Button>
          )}
        </div>
      }
    >
      {check.isLoading ? (
        <Spin className="block py-8" />
      ) : (
        <div className="space-y-3">
          <div className="max-h-72 space-y-2 overflow-auto">
            {failed.map((item) => (
              <div key={item.code} className="rounded-lg border border-border px-3 py-2 text-sm">
                <div className="font-mono break-all">{item.code}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {item.reasons.map((code) => (
                    <Tag key={code} color="red" className="m-0">
                      {t(`aslBelgi.check.reasons.${code}`)}
                    </Tag>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {canOverride ? (
            <div>
              <label className="mb-2 block text-sm font-medium">{t("aslBelgi.check.overrideReason")}</label>
              <Input.TextArea
                rows={2}
                maxLength={500}
                value={reason}
                placeholder={t("aslBelgi.check.overrideHint")}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
          ) : (
            <Alert showIcon type="warning" message={t("aslBelgi.check.noOverride")} />
          )}
        </div>
      )}
    </Modal>
  );
}
