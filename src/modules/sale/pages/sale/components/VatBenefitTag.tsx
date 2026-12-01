import { Tag, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import type { VatBenefitLine } from "../hooks/useVatBenefitLines";

type Benefit = Pick<VatBenefitLine, "title" | "legalBasis" | "soliqCode"> & { effectKind?: VatBenefitLine["effectKind"] };

/** The tax benefit a line's VAT rate comes from: its legal basis and soliq.uz code on hover. */
export default function VatBenefitTag({ benefit }: { benefit: Benefit }) {
  const { t } = useTranslation();
  return (
    <Tooltip
      title={
        <div className="space-y-1">
          <div className="font-semibold">{benefit.title}</div>
          {benefit.legalBasis && <div>{benefit.legalBasis}</div>}
          {benefit.soliqCode && <div>{t("vatBenefit.code", { code: benefit.soliqCode })}</div>}
          {benefit.effectKind && <div className="opacity-80">{t(`vatBenefit.hint.${benefit.effectKind}`)}</div>}
        </div>
      }
    >
      <Tag color="green" className="m-0 cursor-help">
        {t(`vatBenefit.kind.${benefit.effectKind ?? "GENERIC"}`)}
      </Tag>
    </Tooltip>
  );
}
