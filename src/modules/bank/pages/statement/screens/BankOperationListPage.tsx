import { Link } from "react-router";
import SectionDesktop from "@/components/section-desktop/SectionDesktop";
import { Button, Tooltip } from "antd";
import type { TableColumnType, TableColumnsType } from "antd";
import { FileDown, FileUp, Plus, ReceiptText } from "lucide-react";
import { useMemo, useState } from "react";
import { useMoneyOperationKinds } from "@/shared/moneyOperationKinds";
import toast from "react-hot-toast";
import { exportPaymentOrders } from "../../payment-order/api";
import { useTranslation } from "react-i18next";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import RestorableTable from "@/components/ui/table/RestorableTable";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { useAppSelector } from "@/store/hooks";
import { customDate, numberSpacing } from "@/utils/utils";
import { bankStatementEndpoints } from "../constants/endpoints";
import { bankPermissions } from "../constants/permissions";
import BankSummaryBar from "../components/BankSummaryBar";
import { useGetBankOperations } from "../hooks";
import type { BankOperationData } from "../types/type";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import { usePaginationParams } from "@/shared/hooks/usePaginationParams";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import SelectFilter from "@/components/ui/filters/SelectFilter";
import DateRangeFilter from "@/components/ui/filters/DateRangeFilter";
import ListToolbar from "@/components/ui/filters/ListToolbar";
import ListPagination from "@/components/ui/table/ListPagination";

export default function BankOperationListPage() {
  const { t } = useTranslation();
  const { queryParams, withRowNumbers, paginationProps } =
    usePaginationParams();
  const permissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const { data, isLoading, isFetching, refetch } =
    useGetBankOperations(queryParams);
  // payments chosen to go to the bank client as 1C payment orders (1C «Выгрузка в банк»)
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [exporting, setExporting] = useState(false);
  const exportSelected = async () => {
    setExporting(true);
    try {
      await exportPaymentOrders(selectedIds);
      toast.success(t("paymentOrder.exported", { count: selectedIds.length }));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setExporting(false);
    }
  };

  // 1C «Вид операции» names, both directions, so a row shows what it is and not only in or out
  const { data: incomeKinds } = useMoneyOperationKinds("bank", 1);
  const { data: expenseKinds } = useMoneyOperationKinds("bank", 2);
  const kindName = useMemo(() => {
    const names = new Map<number, string>();
    [...(incomeKinds ?? []), ...(expenseKinds ?? [])].forEach((kind) => names.set(kind.id, kind.name));
    return names;
  }, [incomeKinds, expenseKinds]);
  const hasClassification = (data?.items ?? []).some((row: BankOperationData) => row.classificationName || row.classificationCode);

  const money = (value: number, record: BankOperationData) =>
    `${numberSpacing(value)}${record.currencyId && record.currencyId !== 1 ? ` ${record.currencyName ?? ""}` : ""}`;
  const clamp = (value?: string | null, lines = 1) =>
    value ? (
      <Tooltip title={value}>
        <span className={lines === 1 ? "block truncate" : "line-clamp-2"}>{value}</span>
      </Tooltip>
    ) : (
      "-"
    );

  // the columns of 1C «Банковские выписки»: date, number, account, in, out, currency, counterparty, kind
  const tableColumns: TableColumnsType<BankOperationData> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      align: "center",
      width: 48,
    },
    {
      dataIndex: "docDate",
      title: t("bank.fields.date"),
      width: 132,
      render: (value) => customDate(value),
    },
    {
      dataIndex: "docNumber",
      title: t("purchase.fields.docNumber"),
      width: 125,
      render: (value, record) => (
        <Link className="whitespace-nowrap" to={record.statusId === 1 ? `edit/${record.id}` : `${record.id}`}>
          {value ?? record.id}
        </Link>
      ),
    },
    {
      dataIndex: "bankDocumentNumber",
      title: t("bank.fields.bankDocumentNumber"),
      width: 115,
      render: (value) => <span className="whitespace-nowrap">{value ?? "-"}</span>,
    },
    {
      dataIndex: "bankAccountNumber",
      title: t("bank.fields.bankAccount"),
      width: 170,
      render: (value, record) => clamp(record.bankName ? `${value ?? ""} · ${record.bankName}` : value),
    },
    {
      dataIndex: "income",
      title: t("bank.operation.income"),
      align: "right",
      width: 130,
      render: (_, record) => (record.directionId === 1 ? <span className="text-green-700">{money(record.amount, record)}</span> : ""),
    },
    {
      dataIndex: "expense",
      title: t("bank.operation.expense"),
      align: "right",
      width: 130,
      render: (_, record) => (record.directionId === -1 ? <span className="text-red-600">{money(record.amount, record)}</span> : ""),
    },
    {
      dataIndex: "counterpartyName",
      title: t("bank.fields.counterparty"),
      width: 220,
      render: (value, record) => clamp(value ?? record.payeeName ?? record.offsetAccountName, 2),
    },
    {
      dataIndex: "operationKindId",
      title: t("bank.fields.operationType"),
      width: 190,
      render: (_, record) =>
        clamp(
          (record.operationKindId ? kindName.get(record.operationKindId) : undefined) ??
            (record.directionId === 1 ? t("bank.operation.income") : t("bank.operation.expense")),
        ),
    },
    ...(hasClassification
      ? [
          {
            dataIndex: "classificationName",
            title: t("bank.fields.classification"),
            width: 160,
            render: (_: unknown, record: BankOperationData) => clamp(record.classificationName ?? record.classificationCode),
          },
        ]
      : []),
    {
      dataIndex: "comment",
      title: t("bank.fields.comment"),
      width: 260,
      render: (value) => clamp(value),
    },
    {
      dataIndex: "accountingEntriesReport",
      title: t("bank.fields.accountingEntries"),
      align: "center",
      width: 70,
      render: (_, record) => (
        <AccountingEntriesButton withStructure={false}
          documentTypeId={3}
          documentId={record.id}
          statusId={record.statusId}
          icon={<ReceiptText className="size-4" />}
        />
      ),
    },
    {
      dataIndex: "statusName",
      title: t("settings.fields.status"),
      align: "center",
      width: 120,
      render: (_, record) => (
        <ProcessStatusBadge
          statusId={record.statusId}
          statusName={record.statusName}
        />
      ),
    },
  ];

  const hasActions =
    permissions.includes(bankPermissions.update) ||
    permissions.includes(bankPermissions.delete);
  const columns: TableColumnType<BankOperationData>[] = hasActions
    ? [
        ...tableColumns,
        {
          dataIndex: "actions",
          title: t("common.actions"),
          align: "center",
          fixed: "right",
          width: 70,
          render: (_, record) => (
            <ActionColumn
              deletePath={bankStatementEndpoints.operations.list}
              record={record}
              permissions={permissions}
              permissionsCode={{
                deleteCode: bankPermissions.delete,
                editCode: record.statusId === 1 ? bankPermissions.update : "",
              }}
              refetch={refetch}
              customPath={`/main/bank/edit/${record.id}`}
            />
          ),
        },
      ]
    : tableColumns;

  return (
    <div className="w-full">
      <ListToolbar
        filters={
          <>
            <SearchFilter />
            <SelectFilter
              paramKey="bankAccountId"
              placeholder="bank.fields.bankAccount"
              path={selectListEndpoints.orgBankAccountsSelectList}
              width={220}
              search
            />
            <SelectFilter
              paramKey="directionId"
              placeholder="bank.fields.operationType"
              options={[
                { value: 1, label: "bank.operation.income" },
                { value: -1, label: "bank.operation.expense" },
              ]}
              width={150}
            />
            <DateRangeFilter
              paramKeys={["dateFrom", "dateTo"]}
              placeholderKeys={["bank.fields.dateFrom", "bank.fields.dateTo"]}
              width={260}
            />
          </>
        }
        actions={
          <>
            <Button
              icon={<FileDown className="size-4" />}
              disabled={!selectedIds.length}
              loading={exporting}
              onClick={() => void exportSelected()}
            >
              {t("paymentOrder.export1c")}
              {selectedIds.length ? ` (${selectedIds.length})` : ""}
            </Button>
            <PermissionCard permission={[bankPermissions.create, "ROLE_VIEW"]}>
              <Link to="add">
                <Button type="primary" icon={<Plus className="size-4" />}>
                  {t("common.add")}
                </Button>
              </Link>
            </PermissionCard>
            <PermissionCard permission={[bankPermissions.create, "ROLE_VIEW"]}>
              <Link to="import">
                <Button type="primary" icon={<FileUp className="size-4" />}>
                  {t("common.import")}
                </Button>
              </Link>
            </PermissionCard>
          </>
        }
        refreshing={isFetching}
        onRefresh={() => void refetch()}
      />
      <BankSummaryBar />
      <Card className="overflow-hidden border border-border">
        <RestorableTable<BankOperationData>
          scrollStorageKey="bank-operation-list-scroll"
          restoreEnabled={false}
          restoreReady={!isLoading && Boolean(data)}
          loading={isLoading || isFetching}
          columns={columns}
          dataSource={withRowNumbers(data?.items)}
          rowKey="id"
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: (keys) => setSelectedIds(keys.map(Number)),
            // only a payment (money out) is a payment order
            getCheckboxProps: (record) => ({ disabled: record.directionId !== -1 }),
          }}
          pagination={false}
          scroll={{ x: 1500, y: "calc(100vh - 300px)" }}
          tableLayout="fixed"
          size="small"
        />
        <ListPagination {...paginationProps(data?.total ?? data?.totalCount)} />
      </Card>
      <SectionDesktop section="bank" />
    </div>
  );
}
