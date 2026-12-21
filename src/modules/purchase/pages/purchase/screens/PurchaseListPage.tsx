import { Link, useNavigate, useSearchParams } from "react-router";
import SectionDesktop from "@/components/section-desktop/SectionDesktop";
import { Alert, Button, Empty, Table } from "antd";
import type { TableColumnType, TableColumnsType } from "antd";
import { FileUp, ReceiptText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { useAppSelector } from "@/store/hooks";
import { formatDate, numberSpacing } from "@/utils/utils";
import type { PurchaseData } from "@/modules/purchase/pages/purchase/types/type";
import { purchasePermissions } from "@/modules/purchase/pages/purchase/constants/permissions";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import { useGetListPurchase } from "../hooks/useGetListPurchase";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import {
  purchaseAccountingEntriesReportDocumentTypeId,
  purchaseEndpoints,
} from "../constants/endpoints";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import SelectFilter from "@/components/ui/filters/SelectFilter";
import DateRangeFilter from "@/components/ui/filters/DateRangeFilter";
import ListToolbar from "@/components/ui/filters/ListToolbar";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import ListPagination from "@/components/ui/table/ListPagination";
import PurchaseDocLinesRow from "../components/PurchaseDocLinesRow";
import DocumentContractButton from "@/modules/settings/pages/contractTemplates/components/DocumentContractButton";

const purchaseStatusOptions = [
  { value: 1, label: "processStatuses.draft" },
  { value: 2, label: "processStatuses.posted" },
  { value: 3, label: "processStatuses.cancelled" },
  { value: 4, label: "processStatuses.pending" },
] as const;

const toPositiveInteger = (value: string | null, fallback: number) => {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0
    ? numberValue
    : fallback;
};

export default function PurchaseListPage() {
  const { t } = useTranslation();
  const { user } = useAppSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const userPermissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const { data, isError, isLoading, isFetching, refetch } =
    useGetListPurchase(searchParams);
  const currentPage = toPositiveInteger(
    searchParams.get("page"),
    data?.page ?? 1,
  );
  const pageSize = toPositiveInteger(
    searchParams.get("pageSize"),
    data?.pageSize ?? 20,
  );
  const total = data?.total ?? 0;
  const tableData = (data?.items ?? []).map((item, index) => ({
    ...item,
    indexId: (currentPage - 1) * pageSize + index + 1,
  }));
  const getDocumentPath = (id: number, docNumber?: string) => {
    const documentKey = encodeURIComponent(docNumber || String(id));
    return `${id}?docNumber=${documentKey}`;
  };

  // Document rows open onto their products. While searching, the documents found open
  // by themselves and show only the matching products; with no search they start closed.
  // A row opened or closed by hand stays so until the search changes.
  const search = searchParams.get("search")?.trim() || undefined;
  const [manualExpand, setManualExpand] = useState<{
    search?: string;
    keys: React.Key[];
  } | null>(null);
  const expandedKeys =
    manualExpand && manualExpand.search === search
      ? manualExpand.keys
      : search
        ? tableData.map((item) => item.id)
        : [];

  const handlePaginationChange = (page: number, nextPageSize: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPageSize === pageSize ? page : 1));
    nextParams.set("pageSize", String(nextPageSize));
    setSearchParams(nextParams, { replace: true });
  };

  const tableColumns: TableColumnsType<PurchaseData> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
    },
    {
      dataIndex: "docNumber",
      title: t("purchase.fields.docNumber"),
      // Faqat raqam emas, butun katak bosiladi. Raqamning o'zi havola bo'lib
      // qoladi (Ctrl+bosish yangi oynada ochadi) — uni bosganda ikki marta
      // yo'naltirilmasligi uchun havola ichidagi bosishlar o'tkazib yuboriladi.
      onCell: (record) => ({
        className: "cursor-pointer",
        onClick: (event) => {
          if ((event.target as HTMLElement).closest("a")) return;
          navigate(getDocumentPath(record.id, record.docNumber || undefined));
        },
      }),
      render: (value, record) => (
        <Link to={getDocumentPath(record.id, record.docNumber || undefined)}>
          {value || record.id}
        </Link>
      ),
    },
    {
      dataIndex: "externalDocNumber",
      title: t("purchase.fields.externalDocNumber"),
      render: (value) => value || "—",
    },
    {
      dataIndex: "accountingEntriesReport",
      title: t("common.accountingEntries"),
      align: "center",
      render: (_, record) => (
        <AccountingEntriesButton withStructure={false}
          documentTypeId={purchaseAccountingEntriesReportDocumentTypeId}
          documentId={record.id}
          statusId={record.statusId}
          icon={<ReceiptText className="size-4" />}
        />
      ),
    },
    {
      // the purchase's contract from a template: counterparty, contract, goods and sums
      // all come from the document
      dataIndex: "contractDocument",
      title: t("contractTemplates.document.button"),
      align: "center",
      render: (_, record) => (
        <DocumentContractButton
          kind="purchase"
          documentId={record.id}
          documentNumber={record.externalDocNumber || record.docNumber || undefined}
          iconOnly
        />
      ),
    },
    {
      dataIndex: "docDate",
      title: t("purchase.fields.docDate"),
      render: (value) => formatDate(value),
    },
    {
      dataIndex: "counterpartyName",
      title: t("purchase.fields.supplier"),
      align: "center",
    },
    // 1C's journal shows the contract beside the counterparty
    {
      dataIndex: "contractNumber",
      title: t("contract.fields.contractNumber"),
      align: "center",
      render: (value?: string | null) => value || "-",
    },
    // 1C's journal shows the document's comment
    {
      title: t("purchase.fields.comment"),
      dataIndex: "comment",
      width: 220,
      ellipsis: { showTitle: true },
      render: (value?: string | null) => value || "",
    },
    // 1C «Ответственный»: who 1C names as responsible for the document
    {
      title: t("contract.fields.responsiblePerson"),
      dataIndex: "responsibleName",
      align: "center",
      render: (value?: string | null) => value || "",
    },
    {
      dataIndex: "warehouseName",
      title: t("purchase.fields.warehouse"),
      align: "center",
    },
    {
      dataIndex: "finalAmount",
      title: t("purchase.fields.amount"),
      align: "right",
      render: (_, record) => {
        const amount = record.finalAmount ?? record.totalAmount ?? 0;
        const currency = record.currencyCode || record.currencyName || "";

        return (
          <span className="whitespace-nowrap tabular-nums">
            {numberSpacing(amount, undefined, true)} {currency}
          </span>
        );
      },
    },
    {
      dataIndex: "statusName",
      title: t("settings.fields.status"),
      align: "center",
      render: (_, record) => (
        <ProcessStatusBadge
          statusId={record.statusId}
          statusName={record.statusName}
        />
      ),
    },
  ];

  const hasActions =
    userPermissions.includes(purchasePermissions.detail) ||
    userPermissions.includes(purchasePermissions.update) ||
    userPermissions.includes(purchasePermissions.delete);

  const columns: TableColumnType<PurchaseData>[] = hasActions
    ? [
        ...tableColumns,
        {
          dataIndex: "actions",
          title: t("common.actions"),
          align: "center",
          width: 90,
          fixed: "right",
          render: (_, record) => (
            <div>
              <ActionColumn
                deletePath={purchaseEndpoints.purchase.list}
                customPath={
                  record.statusId === 1
                    ? `/main/purchases/purchase/edit/${record.id}?docNumber=${encodeURIComponent(
                        record.docNumber || String(record.id),
                      )}`
                    : `/main/purchases/purchase/${record.id}?docNumber=${encodeURIComponent(
                        record.docNumber || String(record.id),
                      )}`
                }
                record={record}
                permissions={user?.user.permissions}
                permissionsCode={{
                  editCode:
                    record.statusId === 1
                      ? purchasePermissions.update
                      : purchasePermissions.detail,
                  deleteCode: purchasePermissions.delete,
                }}
                refetch={refetch}
              />
            </div>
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
              paramKey="statusId"
              placeholder="settings.fields.status"
              options={purchaseStatusOptions}
              width={180}
            />
            <DateRangeFilter
              placeholderKeys={[
                "purchase.fields.dateFrom",
                "purchase.fields.dateTo",
              ]}
            />
          </>
        }
        actions={
          <PermissionCard permission={purchasePermissions.create}>
            <Link to="import">
              <Button type="primary" icon={<FileUp className="size-4" />}>
                {t("purchase.importTitle")}
              </Button>
            </Link>
          </PermissionCard>
        }
        refreshing={isFetching}
        onRefresh={() => void refetch()}
      />
      <Card className="overflow-hidden border border-border">
        {isError && (
          <Alert
            showIcon
            type="error"
            className="m-3"
            message={t("purchase.messages.listLoadError")}
            action={
              <Button size="small" onClick={() => refetch()}>
                {t("purchase.actions.retry")}
              </Button>
            }
          />
        )}
        <>
          <Table
            loading={isLoading || isFetching}
            columns={columns}
            dataSource={tableData}
            rowKey="id"
            expandable={{
              expandedRowKeys: expandedKeys,
              onExpandedRowsChange: (keys) =>
                setManualExpand({ search, keys: [...keys] }),
              expandedRowRender: (record) => (
                <PurchaseDocLinesRow docId={record.id} search={search} />
              ),
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={t("purchase.messages.listEmpty")}
                />
              ),
            }}
            pagination={false}
            scroll={{ x: "max-content", y: "calc(100vh - 280px)" }}
          />
          <ListPagination
            current={currentPage}
            pageSize={pageSize}
            total={total}
            onChange={handlePaginationChange}
          />
        </>
      </Card>
      <SectionDesktop section="purchase" />
    </div>
  );
}
