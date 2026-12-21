import UrlPagination from "@/components/ui/table/UrlPagination";
import { Button, DatePicker, Select, Space, Switch, Table, Tooltip } from "antd";
import SectionDesktop from "@/components/section-desktop/SectionDesktop";
import dayjs from "dayjs";
import type { TableColumnsType } from "antd";
import { RefreshCw } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Card from "@/components/ui/card/Card";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import { $axiosPrivate } from "@/services/AxiosService";
import {
  filterIds,
  selectListEndpoints,
  selectListKeys,
} from "@/shared/constants/selectLists";
import type { SelectData } from "@/shared/types";
import { getLocalizedLabel } from "@/shared/utils/localizedLabel";
import { useAppSelector } from "@/store/hooks";
import { generateKeyTable, numberSpacing } from "@/utils/utils";
import { useGetListWarehouse } from "../hooks/useGetListWarehouse";
import GroupStockProductsRow from "../components/GroupStockProductsRow";
import WarehouseProductsTable from "../components/WarehouseProductsTable";
import { warehouseService } from "../api";
import type { ProductStockGroup } from "../types/type";
import { useTranslation } from "react-i18next";

const fetchWarehouses = async (): Promise<SelectData[]> => {
  const { data } = await $axiosPrivate.get<SelectData[]>(
    selectListEndpoints.warehousesSelectList,
  );
  return data;
};

export default function ProductSummaryListPage() {
  const { t } = useTranslation();
  const lang = useAppSelector((state) => state.lang.lang);
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: warehouses = [], isLoading: isWarehousesLoading } = useQuery({
    queryKey: [selectListKeys.warehouse],
    queryFn: fetchWarehouses,
  });
  // the date asked for covers the whole day
  const groupParams = new URLSearchParams(searchParams);
  if (groupParams.get("onDate"))
    groupParams.set("onDate", `${groupParams.get("onDate")}T23:59:59`);
  const { data, isLoading, isFetching, refetch } =
    useGetListWarehouse(groupParams);
  const items = data?.items ?? [];

  const warehouseId = searchParams.get(filterIds.warehouse);
  const selectedWarehouseId = warehouseId ? Number(warehouseId) : undefined;
  // matches the group name or a product in the group (name, MXIK)
  const search = searchParams.get("search") || undefined;
  // 1C «Остатки товаров на дату»: the stock and its book value as they stood then
  const onDate = searchParams.get("onDate") || undefined;
  const onDateParam = onDate ? `${onDate}T23:59:59` : undefined;
  // the goods below the minimum of their card, all groups together (and those not in stock)
  const belowMin = searchParams.get("belowMin") === "1";
  const lowStock = useQuery({
    queryKey: ["warehouse", "below-minimum", selectedWarehouseId ?? null, search ?? null],
    queryFn: () =>
      warehouseService.products({
        belowMinimum: true,
        warehouseId: selectedWarehouseId ?? null,
        search,
        page: 1,
        pageSize: 1000,
      }),
    enabled: belowMin,
  });

  // Group rows open onto their products. While searching, the groups found open by
  // themselves and show only the matching products; with no search they start closed.
  // A row opened or closed by hand stays so until the search or the warehouse changes.
  const expandContext = `${search ?? ""}|${warehouseId ?? ""}|${onDate ?? ""}`;
  const [manualExpand, setManualExpand] = useState<{
    context: string;
    keys: React.Key[];
  } | null>(null);
  const expandedKeys =
    manualExpand && manualExpand.context === expandContext
      ? manualExpand.keys
      : search
        ? items.map((item) => item.id)
        : [];

  const detailQuery = warehouseId
    ? `?${filterIds.warehouse}=${encodeURIComponent(warehouseId)}`
    : "";

  const handleWarehouseChange = (value: string | number | undefined) => {
    const next = new URLSearchParams(searchParams);

    if (value === undefined) {
      next.delete(filterIds.warehouse);
    } else {
      next.set(filterIds.warehouse, String(value));
    }

    setSearchParams(next, { replace: true });
  };

  const columns: TableColumnsType<ProductStockGroup> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      align: "center",
      width: 70,
    },
    {
      dataIndex: "name",
      title: t("warehouse.fields.productType"),
      render: (_, record) => (
        <Link
          to={`${record.id}${detailQuery}`}
          className="text-primary hover:underline"
        >
          {record.name}
        </Link>
      ),
    },
    {
      dataIndex: "quantity",
      title: t("purchase.fields.quantity"),
      align: "center",
      // below zero (sold before its receipt): red
      render: (value: number) => (
        <span className={value < 0 ? "font-semibold text-danger" : ""}>{numberSpacing(value, undefined, true)}</span>
      ),
    },
    {
      dataIndex: "costPrice",
      title: t("warehouse.fields.costPrice"),
      align: "center",
      render: (value: number) => numberSpacing(value),
    },
    {
      // at cost, as the product rows below it: the stock's book value, not its sale price
      dataIndex: "totalCostAmount",
      title: t("warehouse.fields.totalPrice"),
      align: "center",
      render: (value: number) => numberSpacing(value),
    },
  ];

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SearchFilter />
        </div>
        <Space>
          <span className="flex items-center gap-2 text-sm">
            <Switch
              size="small"
              checked={belowMin}
              onChange={(checked) => {
                const next = new URLSearchParams(searchParams);
                if (checked) next.set("belowMin", "1");
                else next.delete("belowMin");
                setSearchParams(next, { replace: true });
              }}
            />
            {t("warehouse.belowMinimum")}
          </span>
          <Tooltip title={t("warehouse.stockOnDateHint")}>
            <DatePicker
              allowClear
              format="DD.MM.YYYY"
              placeholder={t("warehouse.stockOnDate")}
              value={onDate ? dayjs(onDate) : null}
              onChange={(value) => {
                const next = new URLSearchParams(searchParams);
                if (value) next.set("onDate", value.format("YYYY-MM-DD"));
                else next.delete("onDate");
                setSearchParams(next, { replace: true });
              }}
            />
          </Tooltip>
          <Select
            allowClear
            loading={isWarehousesLoading}
            value={selectedWarehouseId}
            onChange={handleWarehouseChange}
            options={warehouses.map((warehouse) => ({
              value: warehouse.id,
              label: getLocalizedLabel(warehouse, lang),
            }))}
            placeholder={t("menu.warehouse")}
            className="min-w-48"
            popupMatchSelectWidth={false}
          />
          <Button
            icon={<RefreshCw className="size-4" />}
            onClick={() => void refetch()}
          />
        </Space>
      </div>
      {belowMin ? (
        <Card className="overflow-hidden border border-border">
          <WarehouseProductsTable
            items={lowStock.data?.items ?? []}
            loading={lowStock.isLoading || lowStock.isFetching}
            warehouseId={selectedWarehouseId ?? null}
            highlight={search}
            showGroup
          />
        </Card>
      ) : (
      <Card className="overflow-hidden border border-border">
        <Table<ProductStockGroup>
          loading={isLoading || isFetching}
          columns={columns}
          dataSource={generateKeyTable(items, "id", data)}
          rowKey="id"
          expandable={{
            expandedRowKeys: expandedKeys,
            onExpandedRowsChange: (keys) =>
              setManualExpand({ context: expandContext, keys: [...keys] }),
            expandedRowRender: (record) => (
              <GroupStockProductsRow
                groupId={record.id}
                warehouseId={selectedWarehouseId ?? null}
                search={search}
                onDate={onDateParam}
              />
            ),
          }}
          pagination={false}
          scroll={{ x: "max-content", y: "calc(100vh - 260px)" }}
        />
        <UrlPagination data={data} />
      </Card>
      )}
      <SectionDesktop section="warehouse" />
    </div>
  );
}
