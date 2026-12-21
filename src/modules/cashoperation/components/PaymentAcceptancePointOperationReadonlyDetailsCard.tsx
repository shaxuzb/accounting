import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import { useTranslation } from "react-i18next";
import CashReadonlyLayout from "./CashReadonlyLayout";
import type { PaymentAcceptancePointOperation } from "../pages/payment-acceptance-point-operation/types/type";

interface Props {
  record: PaymentAcceptancePointOperation;
}

export default function PaymentAcceptancePointOperationReadonlyDetailsCard({
  record,
}: Props) {
  const { t } = useTranslation();
  const direction =
    record.directionName ??
    (record.directionId === 1
      ? t("cash.fields.income")
      : t("cash.fields.expense"));

  return (
    <CashReadonlyLayout
      record={record}
      items={[
        {
          label: t("app.menu.paymentAcceptancePoints"),
          value:
            record.paymentAcceptancePointName ??
            record.paymentAcceptancePointId,
        },
        { label: t("cash.fields.operationType"), value: direction },
        {
          label: t(
            "cash.paymentAcceptancePointOperation.externalTransactionNumber",
          ),
          value: record.externalTransactionNumber,
        },
        {
          label: t("cash.fields.exchangeRate"),
          value: record.exchangeRate,
        },
        {
          label: t("bank.fields.counterparty"),
          value: record.counterpartyName ? (
            <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={record.counterpartyId}>
              {record.counterpartyName}
            </OpenRecordLink>
          ) : null,
        },
        {
          label: t("bank.fields.contract"),
          value: record.contractNumber ? (
            <OpenRecordLink path={selectListEndpoints.contractsSelectList} id={record.contractId}>
              {record.contractNumber}
            </OpenRecordLink>
          ) : null,
        },
        {
          label: t("cash.paymentAcceptancePointOperation.commission"),
          value: record.commissionAmount ? record.commissionAmount : null,
        },
        {
          label: t("documents.relatedDocument"),
          value: record.relatedDocumentNumber ?? record.relatedDocumentId,
        },
      ]}
    />
  );
}
