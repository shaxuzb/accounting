import { Button, Modal, Skeleton, Table, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { Info, ListTree } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { formatDate, numberSpacing } from "@/utils/utils";
import { useGetBankSummary } from "../hooks";
import type { BankSummaryRow } from "../types/type";

const sum = (value: number) => numberSpacing(value, undefined, true);
const balanceColor = (value: number) => (value < 0 ? "text-red-600 dark:text-red-400" : "");

/** Bank ro'yxati tepasida: davr boshidagi qoldiq, kirim, chiqim va oxirgi qoldiq (buxgalteriya provodkalaridan). */
export default function BankSummaryBar() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const dateFrom = searchParams.get("dateFrom") ?? undefined;
  const dateTo = searchParams.get("dateTo") ?? undefined;
  const { data, isLoading, isError } = useGetBankSummary({
    bankAccountId: searchParams.get("bankAccountId") ?? undefined,
    dateFrom,
    dateTo,
  });

  if (isError) return null;
  const totals = data?.totals ?? [];
  if (!isLoading && totals.length === 0) return null;

  const period =
    dateFrom && dateTo
      ? `${formatDate(dateFrom, "DD.MM.YYYY")} – ${formatDate(dateTo, "DD.MM.YYYY")}`
      : t("bank.summary.allTime");

  const columns: TableColumnsType<BankSummaryRow> = [
    {
      dataIndex: "accountNumber",
      title: t("bank.fields.bankAccount"),
      width: 220,
      render: (value, row) => (
        <div>
          <div className={row.bankAccountId ? "whitespace-nowrap tabular-nums" : "text-amber-600 dark:text-amber-400"}>
            {row.bankAccountId ? value : t("bank.summary.withoutAccount")}
          </div>
          <div className="text-xs text-secondary-text">{row.bankName}</div>
        </div>
      ),
    },
    { dataIndex: "currencyCode", title: t("settings.fields.currency"), width: 80, align: "center" },
    {
      dataIndex: "openingBalance",
      title: t("bank.summary.opening"),
      align: "right",
      render: (value) => <span className={`whitespace-nowrap tabular-nums ${balanceColor(value)}`}>{sum(value)}</span>,
    },
    {
      dataIndex: "income",
      title: t("bank.operation.income"),
      align: "right",
      render: (value) => <span className="whitespace-nowrap tabular-nums text-green-700 dark:text-green-400">{sum(value)}</span>,
    },
    {
      dataIndex: "expense",
      title: t("bank.operation.expense"),
      align: "right",
      render: (value) => <span className="whitespace-nowrap tabular-nums text-red-600 dark:text-red-400">{sum(value)}</span>,
    },
    {
      dataIndex: "closingBalance",
      title: t("bank.summary.closing"),
      align: "right",
      render: (value) => (
        <span className={`whitespace-nowrap font-semibold tabular-nums ${balanceColor(value)}`}>{sum(value)}</span>
      ),
    },
  ];

  return (
    <div className="mb-2 flex items-center gap-4 rounded-lg border border-border bg-card px-4 py-2">
      {isLoading ? (
        <Skeleton active title={false} paragraph={{ rows: 1 }} />
      ) : (
        <>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {totals.map((row) => (
              <div key={row.currencyId} className="grid grid-cols-2 gap-x-6 gap-y-1 lg:grid-cols-4">
                {[
                  { label: t("bank.summary.opening"), value: row.openingBalance, color: balanceColor(row.openingBalance) },
                  { label: t("bank.operation.income"), value: row.income, color: "text-green-700 dark:text-green-400" },
                  { label: t("bank.operation.expense"), value: row.expense, color: "text-red-600 dark:text-red-400" },
                  { label: t("bank.summary.closing"), value: row.closingBalance, color: balanceColor(row.closingBalance) },
                ].map((item) => (
                  <div key={item.label} className="min-w-0">
                    <div className="text-xs text-secondary-text">{item.label}</div>
                    <div className={`whitespace-nowrap text-sm font-semibold tabular-nums ${item.color}`}>
                      {sum(item.value)} <span className="text-xs font-normal text-secondary-text">{row.currencyCode}</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {data?.withoutAccount && (
            <Tooltip title={t("bank.summary.withoutAccountHint")}>
              <div className="shrink-0 text-right">
                <div className="text-xs text-amber-600 dark:text-amber-400">{t("bank.summary.withoutAccount")}</div>
                <div className="whitespace-nowrap text-sm font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                  {sum(data.withoutAccount.closingBalance)}
                </div>
              </div>
            </Tooltip>
          )}
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="flex items-center gap-1 text-xs text-secondary-text">
              {period}
              <Tooltip title={t("bank.summary.hint")}>
                <Info className="size-3.5" />
              </Tooltip>
            </span>
            <Button size="small" icon={<ListTree className="size-3.5" />} onClick={() => setOpen(true)}>
              {t("bank.summary.byAccount")}
            </Button>
          </div>
        </>
      )}
      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={1000}
        title={`${t("bank.summary.byAccount")} · ${period}`}
      >
        <Table<BankSummaryRow>
          size="small"
          rowKey={(row) => row.bankAccountId ?? 0}
          columns={columns}
          dataSource={data?.withoutAccount ? [...data.accounts, data.withoutAccount] : data?.accounts}
          pagination={false}
          scroll={{ y: "60vh" }}
        />
      </Modal>
    </div>
  );
}
