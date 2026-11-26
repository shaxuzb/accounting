import { useEffect, useMemo, useState, type ClipboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Input, Modal, Tag, Tooltip } from "antd";
import { Plus, RefreshCw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { checkMarkings, findUsedMarkings, markingResultColor } from "../markingCheck";

interface PurchaseMarkingModalProps {
  open: boolean;
  value: string;
  markings: string[];
  counterpartyId?: number | null;
  purchaseId?: number | null;
  productId?: number | null;
  onChange: (value: string) => void;
  onPaste: (event: ClipboardEvent<HTMLInputElement>) => void;
  onAdd: () => void;
  onRemove: (marking: string) => void;
  onClose: () => void;
}

// a scanner sends codes one after another: they are checked together once it pauses
const CHECK_DELAY_MS = 700;

export default function PurchaseMarkingModal({
  open,
  value,
  markings,
  counterpartyId,
  purchaseId,
  productId,
  onChange,
  onPaste,
  onAdd,
  onRemove,
  onClose,
}: PurchaseMarkingModalProps) {
  const { t } = useTranslation();
  const [settled, setSettled] = useState<string[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(markings), CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [markings]);

  const check = useQuery({
    queryKey: ["purchase-marking-check", counterpartyId ?? null, productId ?? null, settled],
    queryFn: () => checkMarkings({ counterpartyId, lines: [{ productId, codes: settled }] }),
    enabled: open && settled.length > 0,
    staleTime: 60_000,
    retry: false,
  });
  const byCode = useMemo(() => new Map((check.data?.items ?? []).map((item) => [item.code, item])), [check.data]);
  // codes that came in by Excel or EDO, or were entered earlier: needs no ASL BELGISI key
  const usage = useQuery({
    queryKey: ["purchase-marking-usage", purchaseId ?? null, settled],
    queryFn: () => findUsedMarkings(settled, purchaseId),
    enabled: open && settled.length > 0,
    retry: false,
  });
  const usedByCode = useMemo(() => new Map((usage.data ?? []).map((item) => [item.code, item])), [usage.data]);
  const notice = !check.data
    ? null
    : !check.data.connected
      ? "notConnected"
      : !check.data.available
        ? (check.data.problem ?? "SERVICE_UNAVAILABLE")
        : null;

  return (
    <Modal maskClosable={false}
      title={t("purchase.actions.enterMarkings")}
      open={open}
      onCancel={onClose}
      footer={null}
      width={720}
      destroyOnHidden
    >
      <div className="flex gap-2">
        <Input
          autoFocus
          value={value}
          placeholder={t("purchase.messages.markingInputHint")}
          onChange={(event) => onChange(event.target.value)}
          onPaste={onPaste}
          onPressEnter={onAdd}
        />
        <Button type="primary" icon={<Plus className="size-4" />} onClick={onAdd}>
          {t("common.add")}
        </Button>
        <Tooltip title={t("aslBelgi.check.recheck")}>
          <Button
            icon={<RefreshCw className="size-4" />}
            loading={check.isFetching}
            disabled={settled.length === 0}
            onClick={() => void check.refetch()}
          />
        </Tooltip>
      </div>
      {notice && <Alert className="mt-3" showIcon type="info" message={t(`aslBelgi.check.notice.${notice}`)} />}
      <div className="mt-3 flex max-h-72 flex-col gap-2 overflow-auto rounded border border-border bg-card p-2">
        {markings.length ? (
          markings.map((marking) => {
            const item = byCode.get(marking.trim());
            const used = usedByCode.get(marking.trim());
            return (
              <div
                key={marking}
                className="flex items-center justify-between gap-3 rounded bg-surface-muted px-3 py-2 text-sm text-text"
              >
                <div className="min-w-0 flex-1">
                  <div className="break-all">{marking}</div>
                  {item?.aslProductName && (
                    <div className="mt-1 text-xs font-medium text-heading">
                      {t("aslBelgi.check.aslName", { name: item.aslProductName, interpolation: { escapeValue: false } })}
                      {item.manufacturer && <span className="font-normal text-secondary-text"> · {item.manufacturer}</span>}
                    </div>
                  )}
                  {used && (
                    <div className="mt-1 text-xs text-red-600">
                      {used.docNumber
                        ? t("purchase.messages.markingUsedInPurchase", { doc: used.docNumber, product: used.productName })
                        : t("purchase.messages.markingUsedInSystem", { product: used.productName })}
                    </div>
                  )}
                  {item && item.reasons.length > 0 && (
                    <div className="mt-1 text-xs text-secondary-text">
                      {item.reasons.map((code) => t(`aslBelgi.check.reasons.${code}`)).join(" · ")}
                    </div>
                  )}
                </div>
                {item && check.data?.connected && (
                  <Tag color={markingResultColor[item.result]} className="m-0 shrink-0">
                    {t(`aslBelgi.check.results.${item.result}`)}
                  </Tag>
                )}
                <Button
                  type="text"
                  danger
                  icon={<X className="size-4" />}
                  onClick={() => onRemove(marking)}
                />
              </div>
            );
          })
        ) : (
          <div className="py-6 text-center text-sm text-secondary-text">
            {t("purchase.messages.noMarkings")}
          </div>
        )}
      </div>
    </Modal>
  );
}
