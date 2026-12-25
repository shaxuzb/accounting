import { filterByLabel } from "@/shared/utils/foldUz";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { Button, Modal, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ChevronDown, ChevronRight, Info, Trash2 } from "lucide-react";
import clsx from "clsx";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { $axiosPrivate } from "@/services/AxiosService";
import type { SelectData } from "@/shared/types";
import Card from "@/components/ui/card/Card";
import type {
  BankChartAccountOption,
  BankStatementCardData,
  BankStatementTransaction,
} from "../types/type";
import {
  chartAccountOptionLabel,
  chartAccountSelectedLabel,
  selectListEndpoints,
  selectListKeys,
} from "@/shared/constants/selectLists";
import { customDate, customDate2, numberSpacing } from "@/utils/utils";
import BankTransactionContractSelect from "./BankTransactionContractSelect";
import BankTransactionCounterpartyAccountSelect from "./BankTransactionCounterpartyAccountSelect";
import BankTransactionOffsetAccountSelect from "./BankTransactionOffsetAccountSelect";
import BankTransactionRelatedDocumentSelect from "./BankTransactionRelatedDocumentSelect";
import {
  canMapBankCounterparty,
  isExistingBankOperation,
} from "../utils/bankImportRules";

const stringifyValue = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const VIRTUAL_ROW_THRESHOLD = 30;

/** A column title that says where its value comes from: the hint opens on the ⓘ. */
const ColumnTitle = ({ title, hint }: { title: string; hint: string }) => (
  <Tooltip title={hint}>
    <span className="inline-flex cursor-help items-center gap-1">
      {title}
      <Info className="size-3.5 shrink-0 text-secondary-text" />
    </span>
  </Tooltip>
);
const TABLE_SCROLL_X = 2200;
const TABLE_SCROLL_Y = 560;

interface BankStatementCardProps {
  item: BankStatementCardData;
  transactionIndices?: number[];
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onDeleteTransaction: (transactionIndex: number) => void;
  chartAccountLoading: boolean;
  bankAccountOptionsByDocumentType: Record<number, BankChartAccountOption[]>;
  offsetAccountOptionsByDocumentType: Record<number, BankChartAccountOption[]>;
  onBankChartAccountChange: (bankChartAccountId: number | null) => void;
  onOffsetAccountChange: (
    transactionIndex: number,
    offsetAccountId: number | null,
  ) => void;
  onContractChange: (
    transactionIndex: number,
    contractId: number | null,
  ) => void;
  onAddContract: (
    transactionIndex: number,
    transaction: BankStatementTransaction,
  ) => void;
  onCounterpartyBankAccountChange: (
    transactionIndex: number,
    accountId: number | null,
  ) => void;
  onAddCounterpartyBankAccount: (
    transactionIndex: number,
    transaction: BankStatementTransaction,
  ) => void;
  onClassificationChange: (
    transactionIndex: number,
    categoryId: number | null,
  ) => void;
  onRelatedDocumentChange: (
    transactionIndex: number,
    documentId: number | null,
  ) => void;
  classificationOptions: { id: number; code?: string; name?: string }[];
}

function BankStatementCard({
  item,
  transactionIndices,
  expanded,
  onToggle,
  onDelete,
  onDeleteTransaction,
  chartAccountLoading,
  bankAccountOptionsByDocumentType,
  offsetAccountOptionsByDocumentType,
  onBankChartAccountChange,
  onOffsetAccountChange,
  onContractChange,
  onAddContract,
  onCounterpartyBankAccountChange,
  onAddCounterpartyBankAccount,
  onClassificationChange,
  onRelatedDocumentChange,
  classificationOptions,
}: BankStatementCardProps) {
  const { t } = useTranslation();
  const totalDebit =
    item.totalDebit ??
    item.transactions.reduce(
      (sum, transaction) => sum + (transaction.debit ?? 0),
      0,
    );
  const totalCredit =
    item.totalCredit ??
    item.transactions.reduce(
      (sum, transaction) => sum + (transaction.credit ?? 0),
      0,
    );
  const hasBankAccount = Boolean(item.bankAccountId);
  const { data: currencies } = useQuery({
    queryKey: [selectListKeys.currency],
    queryFn: async () =>
      (
        await $axiosPrivate.get<SelectData[]>(
          selectListEndpoints.currenciesSelectList,
        )
      ).data,
    staleTime: 10 * 60 * 1000,
  });
  // the statement names the currency by id only: show its code (UZS, USD) from the list
  const currency = currencies?.find(
    (option) => option.id === Number(item.currencyId),
  );
  const currencyName =
    item.currencyName ??
    item.transactions.find((transaction) => transaction.currencyName)
      ?.currencyName ??
    currency?.code ??
    currency?.name;
  const newOperationCount = item.transactions.filter(
    (transaction) => !isExistingBankOperation(transaction),
  ).length;
  const hasBankChartAccount = Boolean(item.bankChartAccountId);
  const hasReviewRows = item.transactions.some(
    (transaction) =>
      !isExistingBankOperation(transaction) && transaction.requiresReview,
  );
  const getDocumentTypeId = (
    directionId: unknown,
    operationTypeId?: unknown,
  ) => (Number(directionId) === -1 || Number(operationTypeId) === 2 ? 6 : 5);
  const itemOperationTypeId =
    item.operationTypeId ||
    item.transactions.find((transaction) => transaction.operationTypeId)
      ?.operationTypeId;
  const itemDocumentTypeId = getDocumentTypeId(
    item.transactions.find((transaction) => transaction.directionId)
      ?.directionId,
    itemOperationTypeId,
  );
  const bankAccountOptions =
    bankAccountOptionsByDocumentType[itemDocumentTypeId] ?? [];
  const getTransactionDocumentTypeId = (
    transaction: BankStatementTransaction,
  ) =>
    getDocumentTypeId(
      transaction.directionId,
      transaction.operationTypeId || item.operationTypeId,
    );
  const getSelectedLabel = (
    value: unknown,
    options: BankChartAccountOption[],
  ) => {
    const option = options.find((item) => item.id === Number(value));
    return option ? chartAccountSelectedLabel(option) : undefined;
  };
  const dateFrom =
    item.dateFrom ??
    item.transactions.map((transaction) => transaction.date).find(Boolean);
  const dateTo =
    item.dateTo ??
    [...item.transactions]
      .reverse()
      .map((transaction) => transaction.date)
      .find(Boolean);

  const columnTitle = (key: string) => (
    <ColumnTitle
      title={t(`bank.importColumns.${key}.title`)}
      hint={t(`bank.importColumns.${key}.hint`)}
    />
  );

  const columns: ColumnsType<BankStatementTransaction> = [
    // {
    //   title: t("bank.fields.operationType"),
    //   dataIndex: "directionId",
    //   width: 110,
    //   render: (_, record) =>
    //     record.directionId === 1
    //       ? t("bank.operation.income")
    //       : record.directionId === -1
    //         ? t("bank.operation.expense")
    //         : stringifyValue(record.direction),
    // },
    {
      title: columnTitle("date"),
      dataIndex: "date",
      width: 100,
      align: "center",
      render: (_, record) => customDate2(record.date),
    },
    {
      title: columnTitle("documentNumber"),
      dataIndex: "bankDocumentNumber",
      width: 160,
      render: (value) => stringifyValue(value),
    },
    {
      title: columnTitle("statementAccount"),
      dataIndex: "counterpartyAccount",
      width: 200,
      render: (value) => stringifyValue(value),
    },
    {
      title: columnTitle("statementCounterparty"),
      dataIndex: "counterpartyName",
      width: 200,
      render: (value, record) =>
        record.counterpartyId && value ? (
          <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={record.counterpartyId}>
            {stringifyValue(value)}
          </OpenRecordLink>
        ) : (
          stringifyValue(value)
        ),
    },
    {
      title: columnTitle("counterpartyAccount"),
      dataIndex: "counterpartyBankAccountId",
      width: 240,
      render: (_, record, index) => {
        const sourceIndex = transactionIndices?.[index] ?? index;

        return canMapBankCounterparty(record.classificationCode) ? (
          <BankTransactionCounterpartyAccountSelect
            counterpartyId={record.counterpartyId}
            importedAccountNumber={record.counterpartyAccount}
            value={record.counterpartyBankAccountId}
            disabled={isExistingBankOperation(record)}
            onChange={(accountId) =>
              onCounterpartyBankAccountChange(sourceIndex, accountId)
            }
            onAdd={() => onAddCounterpartyBankAccount(sourceIndex, record)}
          />
        ) : (
          "-"
        );
      },
    },

    {
      title: columnTitle("classification"),
      dataIndex: "classificationCategoryId",
      width: 240,
      align: "center",
      render: (_, record, index) => (
        <Select
          value={record.classificationCategoryId}
          options={classificationOptions.map((option) => ({
            value: option.id,
            label: option.name,
          }))}
          onChange={(value) =>
            onClassificationChange(
              transactionIndices?.[index] ?? index,
              value ? Number(value) : null,
            )
          }
          allowClear
          showSearch
          filterOption={filterByLabel}
          placeholder={t("bank.placeholders.selectClassification")}
          className="w-full"
          disabled={isExistingBankOperation(record)}
        />
      ),
    },
    {
      title: columnTitle("relatedDocument"),
      dataIndex: "relatedDocumentId",
      width: 260,
      render: (_, record, index) => (
        <BankTransactionRelatedDocumentSelect
          classificationCode={record.classificationCode}
          directionId={record.directionId}
          debit={record.debit}
          credit={record.credit}
          value={record.relatedDocumentId}
          disabled={isExistingBankOperation(record)}
          onChange={(documentId) =>
            onRelatedDocumentChange(
              transactionIndices?.[index] ?? index,
              documentId,
            )
          }
        />
      ),
    },
    {
      title: columnTitle("purpose"),
      dataIndex: "purpose",
      width: 300,
      align: "center",
      render: (_, record) => {
        const text = stringifyValue(record.purpose);
        return (
          <Tooltip title={text}>
            <span className="line-clamp-2">{text}</span>
          </Tooltip>
        );
      },
    },

    // {
    //   title: t("bank.fields.counterpartyId"),
    //   dataIndex: "counterpartyId",
    //   align: "center",
    //   width: 140,
    //   render: (value) => (
    //     <Tooltip title={!value ? t("bank.messages.counterpartyMissing") : undefined}>
    //       <span className={!value ? "font-semibold text-red-600" : ""}>
    //         {stringifyValue(value)}
    //       </span>
    //     </Tooltip>
    //   ),
    // },
    {
      title: columnTitle("contract"),
      dataIndex: "contractId",
      width: 220,
      render: (_, record, index) => {
        const sourceIndex = transactionIndices?.[index] ?? index;

        return canMapBankCounterparty(record.classificationCode) ? (
          <BankTransactionContractSelect
            counterpartyId={record.counterpartyId}
            transactionDate={record.date}
            value={record.contractId}
            disabled={isExistingBankOperation(record)}
            onChange={(contractId) => onContractChange(sourceIndex, contractId)}
            onAdd={() => onAddContract(sourceIndex, record)}
          />
        ) : (
          "-"
        );
      },
    },
    {
      title: columnTitle("inflow"),
      dataIndex: "debit",
      align: "center",
      width: 120,
      render: (value) => numberSpacing(value),
    },
    {
      title: columnTitle("outflow"),
      dataIndex: "credit",
      width: 120,
      align: "center",
      render: (value) => numberSpacing(value),
    },
    {
      title: columnTitle("offsetAccount"),
      dataIndex: "offsetAccountId",
      width: 220,
      render: (_, record, index) => (
        <BankTransactionOffsetAccountSelect
          options={
            offsetAccountOptionsByDocumentType[
              getTransactionDocumentTypeId(record)
            ] ?? []
          }
          value={record.offsetAccountId}
          loading={chartAccountLoading}
          disabled={isExistingBankOperation(record)}
          onChange={(accountId) =>
            onOffsetAccountChange(
              transactionIndices?.[index] ?? index,
              accountId,
            )
          }
        />
      ),
    },
    // {
    //   title: t("bank.fields.amount"),
    //   dataIndex: "amount",
    //         width: 120,
    //   align: "right",
    //   render: (value) => numberSpacing(value),
    // },
    {
      title: t("common.actions"),
      dataIndex: "actions",
      align: "center",
      width: 120,
      fixed: "right",
      render: (_, __, index) => (
        <Button
          type="text"
          danger
          icon={<Trash2 className="size-4" />}
          disabled={isExistingBankOperation(item.transactions[index])}
          onClick={() => {
            Modal.confirm({
              title: t("actions.deleteConfirmTitle"),
              content: t("actions.deleteConfirmContent"),
              okText: t("actions.confirm"),
              cancelText: t("actions.cancel"),
              okButtonProps: { danger: true },
              onOk: () =>
                onDeleteTransaction(transactionIndices?.[index] ?? index),
            });
          }}
        />
      ),
    },
  ];

  return (
    <Card
      className={clsx(
        "overflow-hidden border",
        newOperationCount === 0 ||
          (hasBankAccount && hasBankChartAccount && !hasReviewRows)
          ? "border-border"
          : "border-danger/40 bg-danger-soft/40!",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
          onClick={onToggle}
        >
          <span className="mt-1 text-secondary-text">
            {expanded ? (
              <ChevronDown className="size-5" />
            ) : (
              <ChevronRight className="size-5" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-semibold text-text">
              {item.title}
            </span>
            <span className="mt-1 flex flex-wrap gap-2 text-sm text-secondary-text">
              {item.fileName && <span>{item.fileName}</span>}
                  <Tag color="blue">
                    {item.transactions.length} {t("bank.import.transactions")}
                  </Tag>
                  {item.accountNumber && <Tag>{item.accountNumber}</Tag>}
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg bg-surface-muted px-3 py-2">
            <div className="text-xs text-secondary-text">
              {t("bank.importCard.period")}
            </div>
            <div className="font-semibold">
              {customDate(dateFrom)}
              {dateTo && dateTo !== dateFrom ? ` - ${customDate(dateTo)}` : ""}
            </div>
          </div>
            <div className="rounded-lg bg-surface-muted px-3 py-2 text-right">
              <div className="text-xs text-secondary-text">
                {t("settings.fields.currency")}
              </div>
              <div className="font-semibold">
                {currencyName ?? "-"}
              </div>
          </div>
          <div className="rounded-lg bg-surface-muted px-3 py-2 text-right">
            <div className="text-xs text-secondary-text">
              {t("bank.importCard.openingBalance")}
            </div>
            <div className="font-semibold">
              {numberSpacing(item.openingBalance ?? 0, undefined, true)}
            </div>
            {/* 1C: «Остаток по выписке не совпадает с остатком в учете» */}
            {item.ledgerOpeningBalance != null &&
              Math.abs((item.openingBalance ?? 0) - item.ledgerOpeningBalance) >= 0.01 && (
                <div className="text-xs text-danger">
                  {t("bank.import.ledgerOpeningMismatch", {
                    amount: numberSpacing(item.ledgerOpeningBalance, undefined, true),
                  })}
                </div>
              )}
          </div>
          <div className="rounded-lg bg-surface-muted px-3 py-2 text-right">
            <div className="text-xs text-secondary-text">
              {t("bank.importCard.closingBalance")}
            </div>
            <div className="font-semibold">
              {numberSpacing(item.closingBalance ?? 0)}
            </div>
          </div>
          <div className="rounded-lg bg-surface-muted px-3 py-2 text-right">
            <div className="text-xs text-secondary-text">
              {t("bank.importCard.totalInflow")}
            </div>
            <div className="font-semibold">{numberSpacing(totalDebit)}</div>
          </div>
          <div className="rounded-lg bg-surface-muted px-3 py-2 text-right">
            <div className="text-xs text-secondary-text">
              {t("bank.importCard.totalOutflow")}
            </div>
            <div className="font-semibold">{numberSpacing(totalCredit)}</div>
          </div>
          <div className="rounded-lg bg-surface-muted px-3 py-2">
            <div className="mb-1 text-xs text-secondary-text">
              <ColumnTitle
                title={t("bank.importCard.bankChartAccount")}
                hint={t("bank.importCard.bankChartAccountHint")}
              />
            </div>
          <Select
            className="w-60"
            value={item.bankChartAccountId ?? undefined}
            placeholder={t("bank.placeholders.selectBankChartAccount")}
            loading={chartAccountLoading}
            options={bankAccountOptions.map((option) => ({
              value: option.id,
              label: chartAccountOptionLabel(option),
            }))}
            labelRender={(props) =>
              getSelectedLabel(props.value, bankAccountOptions) ?? props.label
            }
            showSearch
            filterOption={filterByLabel}
            allowClear
            onChange={(value) =>
              onBankChartAccountChange(value ? Number(value) : null)
            }
            onClear={() => onBankChartAccountChange(null)}
            disabled={chartAccountLoading || newOperationCount === 0}
          />
          </div>
          <Button
            danger
            icon={<Trash2 className="size-4" />}
            onClick={onDelete}
          >
            {t("common.delete")}
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border p-4">
          <Table<BankStatementTransaction>
            rowKey={(_, index) =>
              `${item.id}-${transactionIndices?.[index ?? 0] ?? index ?? 0}`
            }
            columns={columns}
            dataSource={item.transactions}
            pagination={false}
            virtual={item.transactions.length > VIRTUAL_ROW_THRESHOLD}
            scroll={{ x: TABLE_SCROLL_X, y: TABLE_SCROLL_Y }}
            rowClassName={(record) =>
              isExistingBankOperation(record)
                ? "opacity-60"
                : record.requiresReview
                  ? "[&_.ant-table-cell]:!bg-danger-soft [&_.ant-table-cell]:!text-text hover:[&_.ant-table-cell]:!bg-danger-soft"
                  : ""
            }
            locale={{ emptyText: t("bank.messages.noTransactions") }}
          />
        </div>
      )}
    </Card>
  );
}

export default memo(
  BankStatementCard,
  (previous, next) =>
    previous.item === next.item &&
    previous.expanded === next.expanded &&
    previous.chartAccountLoading === next.chartAccountLoading &&
    previous.bankAccountOptionsByDocumentType ===
      next.bankAccountOptionsByDocumentType &&
    previous.offsetAccountOptionsByDocumentType ===
      next.offsetAccountOptionsByDocumentType,
);
