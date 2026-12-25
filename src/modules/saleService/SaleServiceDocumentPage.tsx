import { Button, ConfigProvider, Popconfirm, Space, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { Ban, Check, Copy } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import { salePermissions } from "@/modules/sale/pages/sale/constants/permissions";
import { compactTable } from "@/modules/sale/pages/sale/utils/compactTable";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { numberSpacing } from "@/utils/utils";
import { saleServicePath, useCancelSaleService, usePostSaleService, useSaleService, type SaleServiceRow } from "./api";

const status = { posted: 2, cancelled: 3 } as const;
const money = (value: number) => numberSpacing(value, undefined, true);
const stateOf = (statusId: number) =>
  statusId === status.posted ? "posted" : statusId === status.cancelled ? "cancelled" : "unposted";
const stateColor = { posted: "green", unposted: "gold", cancelled: "red" } as const;

/** A saved «Xizmat körsatiş»: its sales, each opened and changed as any other sale. */
export default function SaleServiceDocumentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = Number(useParams().id);
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const { data, isLoading } = useSaleService(id);
  const post = usePostSaleService();
  const cancel = useCancelSaleService();
  const rows = data?.rows ?? [];
  const inForce = rows.filter((row) => row.statusId !== status.cancelled);
  const unposted = inForce.some((row) => row.statusId !== status.posted);
  const sum = (field: "amount" | "vatAmount" | "totalAmount") => inForce.reduce((total, row) => total + row[field], 0);

  const columns: TableColumnsType<SaleServiceRow> = [
    { key: "n", title: "№", width: 45, render: (_, __, index) => index + 1 },
    {
      dataIndex: "counterpartyName",
      title: t("saleService.counterparty"),
      width: 260,
      render: (value: string, row) => (
        <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={row.counterpartyId}>
          {value}
        </OpenRecordLink>
      ),
    },
    { dataIndex: "contractNumber", title: t("saleService.contract"), width: 120, render: (value) => value || "—" },
    { dataIndex: "description", title: t("saleService.content"), width: 200, render: (value) => value || "—" },
    { dataIndex: "quantity", title: t("saleService.quantity"), width: 80, align: "right" },
    { dataIndex: "unitPrice", title: t("saleService.price"), width: 120, align: "right", render: money },
    { dataIndex: "amount", title: t("saleService.amount"), width: 125, align: "right", render: money },
    { dataIndex: "vatAmount", title: t("saleService.vat"), width: 115, align: "right", render: money },
    { dataIndex: "totalAmount", title: t("saleService.total"), width: 130, align: "right", render: (value: number) => <b>{money(value)}</b> },
    {
      key: "sale",
      title: t("saleService.sale"),
      width: 130,
      render: (_, row) => (
        <Button type="link" size="small" className="px-0!" onClick={() => navigate(`/main/sales/sale/${row.saleId}`)}>
          №{row.saleNumber}
        </Button>
      ),
    },
    {
      dataIndex: "statusId",
      title: t("saleService.stateTitle"),
      width: 120,
      render: (value: number) => <Tag color={stateColor[stateOf(value)]}>{t(`saleService.state.${stateOf(value)}`)}</Tag>,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-wrap items-center justify-between gap-3 border border-border p-3">
        <div className="min-w-0">
          <div className="font-semibold">
            №{data?.docNumber} · {data ? dayjs(data.docDate).format("DD.MM.YYYY") : ""} · {data?.serviceName}
          </div>
          {data?.comment && <div className="text-xs text-secondary-text">{data.comment}</div>}
        </div>
        <Space wrap>
          {permissions.includes(salePermissions.create) && (
            <Button icon={<Copy className="size-4" />} onClick={() => navigate(`${saleServicePath}/new?copy=${id}`)}>
              {t("saleService.copy")}
            </Button>
          )}
          {unposted && permissions.includes(salePermissions.confirm) && (
            <Button
              type="primary"
              icon={<Check className="size-4" />}
              loading={post.isPending}
              onClick={() => post.mutate(id, { onSuccess: () => toast.success(t("saleService.posted")), onError: errorHandlers })}
            >
              {t("saleService.post")}
            </Button>
          )}
          {inForce.length > 0 && permissions.includes(salePermissions.cancel) && (
            <Popconfirm
              title={t("saleService.cancelConfirm", { count: inForce.length })}
              okText={t("saleService.cancelYes")}
              cancelText={t("saleService.cancelNo")}
              okButtonProps={{ danger: true }}
              onConfirm={() =>
                cancel.mutate(id, { onSuccess: () => toast.success(t("saleService.cancelled")), onError: errorHandlers })
              }
            >
              <Button danger icon={<Ban className="size-4" />} loading={cancel.isPending}>
                {t("saleService.cancel")}
              </Button>
            </Popconfirm>
          )}
        </Space>
      </Card>
      <Card className="overflow-hidden border border-border">
        <ConfigProvider theme={compactTable}>
          <Table<SaleServiceRow>
            rowKey="saleId"
            loading={isLoading}
            columns={columns}
            dataSource={rows}
            pagination={false}
            tableLayout="fixed"
            scroll={{ x: 1440 }}
            footer={() => (
              <div className="text-right">
                {t("saleService.amount")}: <b>{money(sum("amount"))}</b> · {t("saleService.vat")}: <b>{money(sum("vatAmount"))}</b> ·{" "}
                {t("saleService.total")}: <b>{money(sum("totalAmount"))}</b>
              </div>
            )}
          />
        </ConfigProvider>
      </Card>
    </div>
  );
}
