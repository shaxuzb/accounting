import { Button, Space, Table } from "antd";
import SectionDesktop from "@/components/section-desktop/SectionDesktop";
import type { TableColumnType, TableColumnsType } from "antd";
import { Plus, ReceiptText, RefreshCw } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import { ProcessStatusBadge } from "@/components/ui/status";
import { useAppSelector } from "@/store/hooks";
import { customDate, numberSpacing } from "@/utils/utils";
import { saleEndpoints } from "../constants/endpoints";
import { salePermissions } from "../constants/permissions";
import { useGetListSale } from "../hooks";
import type { SaleDoc } from "../types/type";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import ListPagination from "@/components/ui/table/ListPagination";
import DocumentContractButton from "@/modules/settings/pages/contractTemplates/components/DocumentContractButton";

const toPositiveInteger = (value: string | null, fallback: number) => {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0
    ? numberValue
    : fallback;
};

export default function SaleListPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const permissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const { data, isLoading, isFetching, refetch } = useGetListSale(searchParams);

  const currentPage = toPositiveInteger(
    searchParams.get("page"),
    data?.page ?? 1,
  );
  const pageSize = toPositiveInteger(
    searchParams.get("pageSize"),
    data?.pageSize ?? 20,
  );
  const tableData = (data?.items ?? []).map((item, index) => ({
    ...item,
    indexId: (currentPage - 1) * pageSize + index + 1,
  }));

  const handlePaginationChange = (page: number, nextPageSize: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPageSize === pageSize ? page : 1));
    nextParams.set("pageSize", String(nextPageSize));
    setSearchParams(nextParams, { replace: true });
  };

  const tableColumns: TableColumnsType<SaleDoc> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      width: 70,
      align: "center",
    },
    {
      title: t("purchase.fields.docNumber"),
      dataIndex: "docNumber",
      minWidth: 150,
      // Faqat raqam emas, butun katak bosiladi. Raqamning o'zi havola bo'lib
      // qoladi (Ctrl+bosish yangi oynada ochadi) — uni bosganda ikki marta
      // yo'naltirilmasligi uchun havola ichidagi bosishlar o'tkazib yuboriladi.
      onCell: (record) => ({
        className: "cursor-pointer",
        onClick: (event) => {
          if ((event.target as HTMLElement).closest("a")) return;
          navigate(`${record.id}`);
        },
      }),
      render: (value, record) => (
        <Link to={`${record.id}`}>{value || record.id}</Link>
      ),
    },
    {
      dataIndex: "accountingEntriesReport",
      title: t("common.accountingEntries"),
      align: "center",
      width: 110,
      render: (_, record) => (
        <AccountingEntriesButton withStructure={false}
          documentTypeId={2}
          documentId={record.id}
          statusId={record.statusId}
          icon={<ReceiptText className="size-4" />}
        />
      ),
    },
    {
      // the document's contract from a template: counterparty, contract, goods and
      // sums all come from the document
      dataIndex: "contractDocument",
      title: t("contractTemplates.document.button"),
      align: "center",
      render: (_, record) => (
        <DocumentContractButton
          kind="sale"
          documentId={record.id}
          documentNumber={record.docNumber || undefined}
          iconOnly
        />
      ),
    },
    {
      title: t("purchase.fields.docDate"),
      dataIndex: "docDate",
      align: "center",
      render: customDate,
    },
    {
      title: t("settings.fields.counterparty"),
      dataIndex: "counterpartyName",
      align: "center",
    },
    // 1C's journal shows the contract beside the counterparty
    {
      title: t("contract.fields.contractNumber"),
      dataIndex: "contractNumber",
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
      title: t("purchase.fields.warehouse"),
      dataIndex: "warehouseName",
      align: "center",
    },
    {
      title: t("purchase.fields.amount"),
      dataIndex: "finalAmount",
      align: "right",
      render: (_, record) =>
        `${numberSpacing(record.finalAmount ?? record.totalAmount)} ${record.currencyCode ?? ""}`.trim(),
    },
    {
      title: t("settings.fields.status"),
      dataIndex: "statusName",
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
    permissions.includes(salePermissions.update) ||
    permissions.includes(salePermissions.delete);
  const columns: TableColumnType<SaleDoc>[] = hasActions
    ? [
        ...tableColumns,
        {
          dataIndex: "actions",
          title: t("common.actions"),
          align: "center",
          fixed: "right",
          render: (_, record) => (
            <ActionColumn
              deletePath={saleEndpoints.saleDoc.list}
              customPath={`/main/sales/sale/edit/${record.id}`}
              record={record}
              permissions={permissions}
              // only a draft is edited or deleted; a posted sale is cancelled instead
              permissionsCode={{
                editCode: record.statusId === 1 ? salePermissions.update : "",
                deleteCode: record.statusId === 1 ? salePermissions.delete : "",
              }}
              refetch={refetch}
            />
          ),
        },
      ]
    : tableColumns;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-3">
        <SearchFilter />
        <Space>
          <Button
            icon={<RefreshCw className="size-4" />}
            onClick={() => void refetch()}
          />
          <PermissionCard permission={salePermissions.create}>
            <Link to="add">
              <Button type="primary" icon={<Plus className="size-4" />}>
                {t("common.add")}
              </Button>
            </Link>
          </PermissionCard>
        </Space>
      </div>

      <Card className="overflow-hidden border border-border">
        <Table<SaleDoc>
          loading={isLoading || isFetching}
          columns={columns}
          dataSource={tableData}
          rowKey="id"
          pagination={false}
          scroll={{ x: "max-content", y: "calc(100vh - 180px)" }}
        />
        <ListPagination
          current={currentPage}
          pageSize={pageSize}
          total={data?.totalCount ?? data?.total ?? 0}
          onChange={handlePaginationChange}
        />
      </Card>
      <SectionDesktop section="sale" />
    </div>
  );
}
