import { Alert, Button, Empty, Skeleton, Tag } from "antd";
import dayjs from "dayjs";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import { useVatPayer } from "@/shared/hooks/useVatPayer";
import type { AccountingPolicyCurrentDto } from "../types/type";
import { PayrollTaxRegimeRates } from "./PayrollTaxRegimeField";
import { useLinkHighlight } from "@/shared/hooks/useLinkHighlight";

const formatDay = (value?: string | null) =>
  value ? dayjs(value).format("DD.MM.YYYY") : null;

/**
 * The rules the documents are posted by today (1C «Учетная политика»): only what the server
 * applies is shown — the VAT payer as the posting engine resolves it, and the fixed rules.
 */
export default function CurrentPolicyTab({
  data,
  isLoading,
  isError,
  onEdit,
}: {
  data?: AccountingPolicyCurrentDto;
  isLoading: boolean;
  isError: boolean;
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const vatPayer = useVatPayer();
  // ?highlight=corporateTaxRegime (a dashboard finding): that line flashed
  const { flashing } = useLinkHighlight(Boolean(data));

  if (isLoading) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (isError)
    return <Alert type="error" showIcon message={t("accountingPolicy.view.loadError")} />;
  if (!data) return <Empty description={t("accountingPolicy.view.loadError")} />;

  const from = formatDay(data.effectiveFrom);
  const to = formatDay(data.effectiveTo);
  const rows: { key?: string; label: string; value: React.ReactNode }[] = [
    {
      key: "vatPayer",
      label: t("accountingPolicy.form.vatPayer"),
      value: (
        <Tag color={vatPayer.isVatPayer ? "green" : "orange"}>
          {vatPayer.isVatPayer ? t("accountingPolicy.view.yes") : t("accountingPolicy.view.no")}
        </Tag>
      ),
    },
    {
      label: t("accountingPolicy.view.period"),
      value: from
        ? `${from} — ${to ?? t("accountingPolicy.view.openEnded")}`
        : t("accountingPolicy.view.defaultVersion"),
    },
    {
      label: t("accountingPolicy.view.accountingStart"),
      value: formatDay(data.accountingStartDate) ?? "—",
    },
    {
      label: t("accountingPolicy.view.valuation"),
      value:
        data.inventoryValuationMethod === "average"
          ? t("accountingPolicy.form.valuationAverage")
          : t("accountingPolicy.form.valuationFifo"),
    },
    { label: t("accountingPolicy.view.baseCurrency"), value: data.baseCurrencyCode ?? "UZS" },
    { label: t("accountingPolicy.view.vatPeriod"), value: t("accountingPolicy.view.vatPeriodMonth") },
    { label: t("accountingPolicy.view.vatBase"), value: t("accountingPolicy.view.vatBaseShipment") },
    { label: t("accountingPolicy.view.closedPeriods"), value: t("accountingPolicy.view.closedProtected") },
    {
      key: "corporateTaxRegime",
      label: t("taxRegime.corporateField"),
      value: data.corporateTaxRegime ? (
        <span className="flex flex-wrap items-center justify-end gap-1">
          <Tag color="purple">{data.corporateTaxRegime.name}</Tag>
          {data.corporateTaxRegime.taxKind && data.corporateTaxRegime.rate != null && (
            <span className="font-normal">
              {t(`taxRegime.kinds.${data.corporateTaxRegime.taxKind}`)} {data.corporateTaxRegime.rate} %
            </span>
          )}
          {data.corporateTaxRegime.isDefault && (
            <span className="text-xs font-normal text-secondary-text">{t("taxRegime.corporateDefault")}</span>
          )}
        </span>
      ) : (
        <span className="font-normal text-secondary-text">{t("taxRegime.corporateNone")}</span>
      ),
    },
    {
      key: "payrollTaxRegime",
      label: t("taxRegime.field"),
      value: data.payrollTaxRegime ? (
        <Tag color="blue">{data.payrollTaxRegime.name}</Tag>
      ) : (
        <span className="font-normal text-secondary-text">{t("taxRegime.none")}</span>
      ),
    },
  ];

  return (
    <Card className="border border-border p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-base font-semibold text-primary-text">
          {t("accountingPolicy.view.title")}
        </div>
        <Button type="primary" icon={<Pencil className="size-4" />} onClick={onEdit}>
          {t("accountingPolicy.view.newVersion")}
        </Button>
      </div>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.label}
            data-flash={row.key}
            className={`flex items-center justify-between gap-3 border-b border-border pb-2 ${flashing(row.key) ? "flash-block" : ""}`}
          >
            <dt className="text-sm text-secondary-text">{row.label}</dt>
            <dd className="m-0 text-sm font-semibold text-primary-text">{row.value}</dd>
          </div>
        ))}
      </dl>
      {data.payrollTaxRegime && data.payrollTaxRegime.rates.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-sm font-semibold">{t("taxRegime.ratesNow")}</div>
          <PayrollTaxRegimeRates rates={data.payrollTaxRegime.rates} />
        </div>
      )}
    </Card>
  );
}
