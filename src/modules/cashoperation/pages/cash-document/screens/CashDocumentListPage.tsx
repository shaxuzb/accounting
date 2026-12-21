import { Button, Space, Table } from "antd";
import SectionDesktop from "@/components/section-desktop/SectionDesktop";
import type { TableColumnType, TableColumnsType } from "antd";
import { Plus, ReceiptText, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router";
import PermissionCard from "@/components/ui/card/PermissionCard";
import Card from "@/components/ui/card/Card";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import { useAppSelector } from "@/store/hooks";
import { customDate, generateKeyTable, numberSpacing } from "@/utils/utils";
import { cashDocumentPermissions } from "../constants/permissions";
import { useGetCashDocuments } from "../hooks";
import type { CashDocument } from "../types/type";
import { getCashDocumentLabels, resolveCashDocumentKind } from "../utils/kind";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import UrlPagination from "@/components/ui/table/UrlPagination";

export default function CashDocumentListPage() {
  const { t } = useTranslation();
  const { kind: rawKind } = useParams();
  const kind = resolveCashDocumentKind(rawKind);
  const labels = getCashDocumentLabels(kind);
  const [searchParams] = useSearchParams();
  const permissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const { data, isLoading, isFetching, refetch } = useGetCashDocuments(
    kind,
    searchParams,
  );

  const columns: TableColumnsType<CashDocument> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      align: "center",
    },
    {
      dataIndex: "docNumber",
      title: t("purchase.fields.docNumber"),
      render: (value, record) => (
        <Link
          to={`/main/cash-operationses/cash-documents/${kind}/${record.id}`}
        >
          {value ?? record.id}
        </Link>
      ),
    },
    {
      dataIndex: "accountingEntriesReport",
      title: t("app.routes.accountingEntries"),
      align: "center",
      render: (_, record) => (
        <AccountingEntriesButton withStructure={false}
          documentTypeId={4}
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
      dataIndex: "cashBoxName",
      title: t("settings.entities.cashBox"),
      render: (_, record) => record.cashBoxName ?? record.cashBoxId,
    },
    {
      dataIndex: "counterpartyName",
      title: t("bank.fields.counterparty"),
      render: (_, record) =>
        record.counterpartyName ?? record.counterpartyId ?? "-",
    },

    {
      dataIndex: "amount",
      title: t("bank.fields.amount"),
      align: "center",
      render: (value) => `${numberSpacing(value)} UZS`,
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
    permissions.includes(cashDocumentPermissions.update) ||
    permissions.includes(cashDocumentPermissions.delete);

  const tableColumns: TableColumnType<CashDocument>[] = hasActions
    ? [
        ...columns,
        {
          dataIndex: "actions",
          title: t("common.actions"),
          align: "center",
          fixed: "right",
          render: (_, record) => (
            <ActionColumn
              deletePath={`cash-documents/${kind}`}
              record={record}
              permissions={permissions}
              permissionsCode={{
                deleteCode: cashDocumentPermissions.delete,
                editCode:
                  record.statusId === 1 ? cashDocumentPermissions.update : "",
              }}
              refetch={() => refetch()}
              customPath={`/main/cash-operationses/cash-documents/${kind}/${record.id}`}
            />
          ),
        },
      ]
    : columns;

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-3">
        <SearchFilter />
        <Space>
          <PermissionCard permission={cashDocumentPermissions.create}>
            <Link to={`/main/cash-operationses/cash-documents/${kind}/add`}>
              <Button type="primary" icon={<Plus className="size-4" />}>
              {t(labels.addTitle)}
              </Button>
            </Link>
          </PermissionCard>
          <Button
            icon={<RefreshCw className="size-4" />}
            onClick={() => refetch()}
          />
        </Space>
      </div>

      <Card className="overflow-hidden border border-border">
        <Table<CashDocument>
          loading={isLoading || isFetching}
          columns={tableColumns}
          dataSource={generateKeyTable(data?.items ?? [], "id", data)}
          pagination={false}
          scroll={{ x: "max-content", y: "calc(100vh - 250px)" }}
        />
        <UrlPagination data={data} />
      </Card>
      <SectionDesktop section="cash" />
    </div>
  );
}
