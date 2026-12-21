import { Link, useSearchParams } from "react-router";
import { Button, Space, Table, Tooltip } from "antd";
import type { TableColumnType, TableColumnsType } from "antd";
import { Plus, ReceiptText, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import { useAppSelector } from "@/store/hooks";
import { customDate, generateKeyTable } from "@/utils/utils";
import { warehouseTransferEndpoints } from "../constants/endpoints";
import { warehouseTransferPermissions } from "../constants/permissions";
import { useGetWarehouseTransfers } from "../hooks";
import type { WarehouseTransferDocument } from "../types/type";
import { stateStatus } from "@/utils/helpers/statusHelper";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import UrlPagination from "@/components/ui/table/UrlPagination";

export default function WarehouseTransferListPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const permissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const { data, isLoading, isFetching, refetch } =
    useGetWarehouseTransfers(searchParams);

  const tableColumns: TableColumnsType<WarehouseTransferDocument> = [
    { dataIndex: "indexId", title: t("common.rowNumber"), align: "center" },
    {
      dataIndex: "docNumber",
      title: t("purchase.fields.docNumber"),
      render: (value, record) => (
        <Link to={`${record.id}`}>{value ?? record.id}</Link>
      ),
    },
    {
      dataIndex: "accountingEntriesReport",
      title: t("app.routes.accountingEntries"),
      align: "center",
      render: (_, record) => (
        <AccountingEntriesButton withStructure={false}
          documentTypeId={18}
          documentId={record.id}
          statusId={record.statusId}
          icon={<ReceiptText className="size-4" />}
        />
      ),
    },
    {
      dataIndex: "docDate",
      title: t("bank.fields.date"),
      render: (value) => customDate(value),
    },
    {
      dataIndex: "sourceWarehouseName",
      title: t("warehouse.fields.sourceWarehouse"),
      render: (_, record) =>
        record.sourceWarehouseName ?? record.sourceWarehouseId,
    },
    {
      dataIndex: "destinationWarehouseName",
      title: t("warehouse.fields.destinationWarehouse"),
      render: (_, record) =>
        record.destinationWarehouseName ?? record.destinationWarehouseId,
    },
    {
      dataIndex: "comment",
      title: t("bank.fields.comment"),
      render: (value) => (
        <Tooltip title={value}>
          <span className="line-clamp-2">{value}</span>
        </Tooltip>
      ),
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
    {
      dataIndex: "stateId",
      title: t("warehouse.transfer.state"),
      align: "center",
      render: (_, record) =>
        stateStatus(record.stateId, record.stateName),
    },
  ];

  const hasActions = permissions.includes(warehouseTransferPermissions.delete);
  const columns: TableColumnType<WarehouseTransferDocument>[] = hasActions
    ? [
        ...tableColumns,
        {
          dataIndex: "actions",
          title: t("common.actions"),
          align: "center",
          fixed: "right",
          render: (_, record) => (
            <ActionColumn
              deletePath={warehouseTransferEndpoints.list}
              record={record}
              permissions={permissions}
              permissionsCode={{
                // only a draft is deleted; a posted transfer is cancelled instead
                deleteCode:
                  record.statusId === 1
                    ? warehouseTransferPermissions.delete
                    : "",
                editCode:
                  record.statusId === 1
                    ? warehouseTransferPermissions.update
                    : "",
              }}
              refetch={() => refetch()}
              customPath={`/main/warehouses/transfers/${record.id}`}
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
          <PermissionCard permission={warehouseTransferPermissions.create}>
            <Link to="add">
              <Button type="primary" icon={<Plus className="size-4" />}>
                {t("common.add")}
              </Button>
            </Link>
          </PermissionCard>
          <Button
            icon={<RefreshCw className="size-4" />}
            onClick={() => void refetch()}
          />
        </Space>
      </div>
      <Card className="overflow-hidden border border-border">
        <Table<WarehouseTransferDocument>
          loading={isLoading || isFetching}
          columns={columns}
          dataSource={generateKeyTable(data?.items ?? [], "id", data)}
          pagination={false}
          scroll={{ x: "max-content", y: "calc(100vh - 250px)" }}
        />
        <UrlPagination data={data} />
      </Card>
    </div>
  );
}
