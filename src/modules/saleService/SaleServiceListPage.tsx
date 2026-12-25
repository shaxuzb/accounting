import { useState } from "react";
import { Button, DatePicker, Input, Space, Table } from "antd";
import type { TableColumnsType } from "antd";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { salePermissions } from "@/modules/sale/pages/sale/constants/permissions";
import { numberSpacing } from "@/utils/utils";
import { saleServicePath, useSaleServices, type SaleServiceListItem } from "./api";
import SaleServiceStateTags from "./SaleServiceStateTags";

/** 1C «Оказание услуг»: the journal of services rendered to many counterparties at once. */
export default function SaleServiceListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [search, setSearch] = useState("");
  const { data = [], isFetching } = useSaleServices({
    dateFrom: range?.[0].format("YYYY-MM-DD"),
    dateTo: range?.[1].format("YYYY-MM-DD"),
    search: search.trim() || undefined,
  });

  const columns: TableColumnsType<SaleServiceListItem> = [
    { dataIndex: "docNumber", title: "№", width: 130, render: (value: string) => <b>{value}</b> },
    { dataIndex: "docDate", title: t("saleService.date"), width: 110, render: (value: string) => dayjs(value).format("DD.MM.YYYY") },
    { dataIndex: "serviceName", title: t("saleService.service") },
    { dataIndex: "comment", title: t("saleService.comment"), render: (value) => value || "—" },
    { dataIndex: "counterparties", title: t("saleService.counterparties"), width: 130, align: "right" },
    {
      dataIndex: "totalAmount",
      title: t("saleService.total"),
      width: 170,
      align: "right",
      render: (value: number, row) => `${numberSpacing(value, undefined, true)} ${row.currencyCode ?? ""}`,
    },
    { key: "state", title: t("saleService.stateTitle"), width: 220, render: (_, row) => <SaleServiceStateTags {...row} /> },
  ];

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-wrap items-center justify-between gap-3 border border-border p-3">
        <Space wrap>
          <Input.Search allowClear placeholder={t("saleService.search")} onSearch={setSearch} className="w-64" />
          <DatePicker.RangePicker format="DD.MM.YYYY" value={range} onChange={(value) => setRange(value as [Dayjs, Dayjs] | null)} />
        </Space>
        <PermissionCard permission={salePermissions.create}>
          <Button type="primary" icon={<Plus className="size-4" />} onClick={() => navigate(`${saleServicePath}/new`)}>
            {t("saleService.new")}
          </Button>
        </PermissionCard>
      </Card>
      <Card className="overflow-hidden border border-border">
        <Table<SaleServiceListItem>
          rowKey="id"
          size="small"
          loading={isFetching}
          columns={columns}
          dataSource={data}
          locale={{ emptyText: t("saleService.empty") }}
          scroll={{ x: 1000 }}
          onRow={(row) => ({ className: "cursor-pointer", onClick: () => navigate(`${saleServicePath}/${row.id}`) })}
        />
      </Card>
    </div>
  );
}
