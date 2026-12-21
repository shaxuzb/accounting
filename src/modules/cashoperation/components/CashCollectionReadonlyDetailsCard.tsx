import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import { useTranslation } from "react-i18next";
import CashReadonlyLayout from "./CashReadonlyLayout";
import useCashChartAccountLabel from "./useCashChartAccountLabel";
import type { CashCollectionDocument } from "../pages/cash-collection/types/type";

interface Props {
  record: CashCollectionDocument;
}

export default function CashCollectionReadonlyDetailsCard({ record }: Props) {
  const { t } = useTranslation();
  const chartAccountLabel = useCashChartAccountLabel();

  return (
    <CashReadonlyLayout
      record={record}
      items={[
        {
          label: t("cash.fields.cashBox"),
          value: (
            <OpenRecordLink path={selectListEndpoints.cashBoxesSelectList} id={record.cashBoxId}>
              {record.cashBoxName ?? record.cashBoxId}
            </OpenRecordLink>
          ),
        },
        {
          label: t("bank.fields.bankAccount"),
          value: (
            <OpenRecordLink path={selectListEndpoints.orgBankAccountsSelectList} id={record.bankAccountId}>
              {record.bankAccountNumber ?? record.bankAccountId}
            </OpenRecordLink>
          ),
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
          label: t("cash.collection.cashInTransitAccount"),
          value: chartAccountLabel(record.cashInTransitAccountId),
        },
        {
          label: t("cash.collection.bankChartAccount"),
          value: chartAccountLabel(record.bankChartAccountId),
        },
      ]}
    />
  );
}
