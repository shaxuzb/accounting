import { useRef } from "react";
import { InputNumber, Switch } from "antd";
import { Handshake } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { accountingPolicyPermissions } from "../constants/permissions";
import {
  type SettlementPolicy,
  useGetSettlementPolicy,
  useUpdateSettlementPolicy,
} from "../hooks/useSettlementPolicy";

/**
 * How settlements with counterparties are kept: per counterparty, or per contract as 1C
 * keeps them ("Договор" analytics of 60/62), and per settlement document (1C «Учет расчетов
 * по документам»). It decides which debt a payment settles and which advances a sale or a
 * purchase offsets.
 */
export default function SettlementPolicyCard() {
  const { t } = useTranslation();
  const permissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const canUpdate = permissions.includes(accountingPolicyPermissions.update);
  const policy = useGetSettlementPolicy();
  const update = useUpdateSettlementPolicy();
  const byContract = policy.data?.settlementsByContract ?? false;
  const byDocument = policy.data?.settlementsByDocument ?? false;

  // the whole policy is sent at once: what is changed while another save is under way goes
  // with it, and the saves go one after another so that the older one never lands last
  const pending = useRef<Partial<SettlementPolicy>>({});
  const queue = useRef<{ last: Promise<void>; count: number }>({ last: Promise.resolve(), count: 0 });

  const change = (next: Partial<SettlementPolicy>) => {
    pending.current = { ...pending.current, ...next };
    queue.current.count += 1;
    const payload: SettlementPolicy = {
      settlementsByContract: byContract,
      settlementsByDocument: byDocument,
      customerPaymentTermDays: policy.data?.customerPaymentTermDays ?? null,
      supplierPaymentTermDays: policy.data?.supplierPaymentTermDays ?? null,
      ...pending.current,
    };
    queue.current.last = queue.current.last.then(async () => {
      try {
        await update.mutateAsync(payload);
        toast.success(t("settings.settlementPolicy.saved"));
      } catch (error) {
        errorHandlers(error);
      } finally {
        queue.current.count -= 1;
        if (queue.current.count === 0) pending.current = {};
      }
    });
    return queue.current.last;
  };

  const busy = policy.isLoading || update.isPending;

  return (
    <Card className="border border-border p-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-3xl gap-3">
            <Handshake className="mt-0.5 size-6 shrink-0 text-primary" />
            <div>
              <h3 className="text-base font-semibold text-heading">
                {t("settings.settlementPolicy.title")}
              </h3>
              <p className="mt-1 text-sm text-secondary-text">
                {t(
                  byContract
                    ? "settings.settlementPolicy.byContractHint"
                    : "settings.settlementPolicy.byCounterpartyHint",
                )}
              </p>
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm font-medium text-text">
            {t("settings.settlementPolicy.byContract")}
            <Switch
              checked={byContract}
              loading={busy}
              disabled={!canUpdate}
              onChange={(checked) => void change({ settlementsByContract: checked })}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 border-t border-border pt-4">
          <p className="max-w-3xl pl-9 text-sm text-secondary-text">
            {t(
              byDocument
                ? "settings.settlementPolicy.byDocumentHint"
                : "settings.settlementPolicy.withoutDocumentHint",
            )}
          </p>
          <label className="flex items-center gap-3 text-sm font-medium text-text">
            {t("settings.settlementPolicy.byDocument")}
            <Switch
              checked={byDocument}
              loading={busy}
              disabled={!canUpdate}
              onChange={(checked) => void change({ settlementsByDocument: checked })}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 border-t border-border pt-4">
          <p className="max-w-3xl pl-9 text-sm text-secondary-text">{t("settings.settlementPolicy.paymentTermHint")}</p>
          <div className="flex flex-col gap-2">
            {(["customerPaymentTermDays", "supplierPaymentTermDays"] as const).map((field) => (
              <label key={field} className="flex items-center justify-end gap-3 text-sm font-medium text-text">
                {t(`settings.settlementPolicy.${field}`)}
                <InputNumber
                  key={`${field}-${policy.data?.[field] ?? ""}`}
                  className="w-24!"
                  min={0}
                  max={3650}
                  precision={0}
                  defaultValue={policy.data?.[field] ?? undefined}
                  disabled={!canUpdate || policy.isLoading}
                  onPressEnter={(event) => (event.target as HTMLInputElement).blur()}
                  onBlur={(event) => {
                    const text = event.target.value.trim();
                    const next = text === "" ? null : Number(text);
                    if (next !== null && !Number.isInteger(next)) return;
                    if (next !== (policy.data?.[field] ?? null)) void change({ [field]: next });
                  }}
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
