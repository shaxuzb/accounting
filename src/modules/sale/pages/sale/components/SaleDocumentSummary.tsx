import {
  Building2,
  CalendarDays,
  CircleDollarSign,
  FileSignature,
  FileText,
  UserRound,
  WalletCards,
  Warehouse,
} from "lucide-react";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import {
  DocumentSummary,
  DocumentSummaryItem,
} from "@/components/ui/card/DocumentSummary";
import { contractLabel, customDate, customDate2, numberSpacing } from "@/utils/utils";
import type { SaleDoc } from "../types/type";
import { useTranslation } from "react-i18next";

interface Props {
  document?: SaleDoc;
  organizationName: string;
  totalAmount: number;
}

export default function SaleDocumentSummary({
  document,
  organizationName,
  totalAmount,
}: Props) {
  const { t, i18n } = useTranslation();
  const currency = document?.currencyCode || "UZS";

  return (
    <DocumentSummary>
      <DocumentSummaryItem
        icon={<Building2 size={24} strokeWidth={1.8} />}
        label={t("app.fields.organization")}
        value={organizationName || "-"}
      />
      <DocumentSummaryItem
        icon={<FileText size={24} strokeWidth={1.8} />}
        label={t("app.fields.document")}
        value={document?.docNumber || `#${document?.id ?? "-"}`}
      />
      <DocumentSummaryItem
        icon={<CalendarDays size={24} strokeWidth={1.8} />}
        label={t("sale.fields.documentDate")}
        value={document?.docDate ? customDate(document.docDate) : "-"}
      />
      {/* the sides of the sale, each opened in place (1C: the posted document's fields open their cards) */}
      <DocumentSummaryItem
        icon={<UserRound size={24} strokeWidth={1.8} />}
        label={t("counterpartyCard.customer")}
        value={
          <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={document?.counterpartyId}>
            {document?.counterpartyName || "-"}
          </OpenRecordLink>
        }
      />
      <DocumentSummaryItem
        icon={<FileSignature size={24} strokeWidth={1.8} />}
        label={t("counterpartyCard.contract")}
        value={
          <OpenRecordLink path={selectListEndpoints.contractsSelectList} id={document?.contractId}>
            {contractLabel(document?.contractNumber, document?.contractDate, i18n.language) || document?.contractName || "-"}
          </OpenRecordLink>
        }
      />
      <DocumentSummaryItem
        icon={<Warehouse size={24} strokeWidth={1.8} />}
        label={t("counterpartyCard.warehouse")}
        value={
          <OpenRecordLink path={selectListEndpoints.warehousesSelectList} id={document?.warehouseId}>
            {document?.warehouseName || "-"}
          </OpenRecordLink>
        }
      />
      <DocumentSummaryItem
        icon={<CircleDollarSign size={24} strokeWidth={1.8} />}
        label={t("app.fields.currency")}
        value={currency}
      />
      <DocumentSummaryItem
        icon={<WalletCards size={24} strokeWidth={1.8} />}
        label={t("sale.fields.documentAmount")}
        value={`${numberSpacing(totalAmount, undefined, true)} ${currency}`}
        emphasized
      />
      {document?.facturaNumber && (
        <DocumentSummaryItem
          icon={<FileText size={24} strokeWidth={1.8} />}
          label={t("sale.factura.number")}
          value={`${document.facturaNumber}${document.facturaDate ? `, ${customDate2(document.facturaDate)}` : ""}`}
        />
      )}
      {(
        [
          ["consignor", document?.consignorName],
          ["consignee", document?.consigneeName],
          ["deliveryAddress", document?.deliveryAddress],
          ["orgBankAccount", document?.orgBankAccountNumber],
          ["lotNumber", document?.lotNumber],
          ["responsible", document?.responsibleName],
        ] as const
      ).map(
        ([key, value]) =>
          value && (
            <DocumentSummaryItem
              key={key}
              icon={<FileText size={24} strokeWidth={1.8} />}
              label={t(`sale.extra.${key}`)}
              value={value}
            />
          ),
      )}
    </DocumentSummary>
  );
}
