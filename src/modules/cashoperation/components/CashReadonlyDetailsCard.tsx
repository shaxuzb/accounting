import { useTranslation } from "react-i18next";
import CashReadonlyLayout from "./CashReadonlyLayout";
import useCashChartAccountLabel from "./useCashChartAccountLabel";
import type { CashOperation } from "../pages/cashoperation/types/type";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";

interface CashReadonlyDetailsCardProps {
  record: CashOperation;
}

export default function CashReadonlyDetailsCard({
  record,
}: CashReadonlyDetailsCardProps) {
  const { t } = useTranslation();
  const chartAccountLabel = useCashChartAccountLabel();
  const operationType =
    record.operationTypeName ??
    (record.operationTypeId === 2
      ? t("cash.fields.expense")
      : t("cash.fields.income"));

  return (
    <CashReadonlyLayout
      record={record}
      items={[
        { label: t("cash.fields.operationType"), value: operationType },
        {
          label: t("cash.fields.cashBox"),
          value: (
            <OpenRecordLink path={selectListEndpoints.cashBoxesSelectList} id={record.cashBoxId}>
              {record.cashBoxName ?? record.cashBoxId}
            </OpenRecordLink>
          ),
        },
        {
          label: t("cash.fields.paymentType"),
          value: record.paymentTypeName ?? record.paymentTypeId,
        },
        {
          label: t("cash.fields.exchangeRate"),
          value: record.exchangeRate,
        },
        {
          label: t("cash.fields.cashChartAccount"),
          value: chartAccountLabel(record.cashChartAccountId),
        },
        {
          label: t("cash.fields.offsetAccount"),
          value: chartAccountLabel(record.offsetAccountId),
        },
        {
          label: t("cash.fields.counterparty"),
          value: (
            <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={record.counterpartyId}>
              {record.counterpartyName ?? record.counterpartyId}
            </OpenRecordLink>
          ),
        },
        {
          label: t("bank.fields.contract"),
          value: record.contractNumber ? (
            <OpenRecordLink path={selectListEndpoints.contractsSelectList} id={record.contractId}>
              {record.contractNumber}
            </OpenRecordLink>
          ) : (
            "-"
          ),
        },
      ]}
    />
  );
}
