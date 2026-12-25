import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useReconciliationAct } from "@/modules/accountings/pages/analytic-reports/api";
import { numberSpacing } from "@/utils/utils";

/** 1C «По договору с покупателем долг…»: how the chosen contract stands on the sale's date, before the sale is saved. */
export default function SaleContractDebt({
  counterpartyId,
  contractId,
  docDate,
}: {
  counterpartyId: number | null;
  contractId: number | null;
  docDate: string | null;
}) {
  const { t } = useTranslation();
  const act = useReconciliationAct(
    { counterpartyId, contractId, dateFrom: "2000-01-01", dateTo: dayjs(docDate ?? undefined).format("YYYY-MM-DD") },
    Boolean(counterpartyId && contractId),
  );
  // without the right to the report nothing is said rather than an error over the sale
  if (!counterpartyId || !contractId || act.isError || !act.data || act.isPlaceholderData) return null;
  const receivable = act.data.receivable ?? Math.max(act.data.closingBalance ?? 0, 0);
  const payable = act.data.payable ?? Math.max(-(act.data.closingBalance ?? 0), 0);
  return (
    <div className="mb-2 flex flex-wrap gap-x-4 text-sm">
      {receivable > 0 && <span className="font-medium text-red-600">{t("sale.contractDebt.owes", { amount: numberSpacing(receivable) })}</span>}
      {payable > 0 && <span className="font-medium text-green-700">{t("sale.contractDebt.advance", { amount: numberSpacing(payable) })}</span>}
      {receivable === 0 && payable === 0 && <span className="text-secondary-text">{t("sale.contractDebt.none")}</span>}
    </div>
  );
}
