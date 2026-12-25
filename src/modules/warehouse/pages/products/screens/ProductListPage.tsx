import UrlPagination from "@/components/ui/table/UrlPagination";
import { Button, Segmented, Space, Table } from "antd";
import type { TableColumnsType } from "antd";
import { Plus, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import SearchFilter from "@/components/ui/filters/SearchFilter";
import { customDate, generateKeyTable } from "@/utils/utils";
import { stateStatus } from "@/utils/helpers/statusHelper";
import { useGetListProducts } from "../hooks";
import { productPermissions } from "../constants/permissions";
import type { ProductType } from "../types/type";
import ProductCardModal from "../components/ProductCardModal";
import ProductGroupProductsRow from "../components/ProductGroupProductsRow";
import { fetchGroupProducts, NO_GROUP_ID } from "../utils/groupProducts";

/**
 * The catalog by group: the groups only show what they hold (they are made in the settings), and a
 * product opens in its card.
 */
export default function ProductListPage() {
  const { t } = useTranslation();
  // the open card: a product's id, 0 — a new one
  const [cardId, setCardId] = useState<number | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const isService = searchParams.get("isService") === "true";

  const queryParams = useMemo(() => {
    const next = new URLSearchParams(searchParams);
    next.set("IsService", String(isService));
    next.delete("isService");
    return next;
  }, [searchParams, isService]);

  const { data, isLoading, isFetching, refetch } =
    useGetListProducts(queryParams);

  // Every group row opens onto its products. While searching, the groups the search
  // found open by themselves and show only the products that match; with no search
  // they all start closed.
  const search = searchParams.get("search")?.trim() || undefined;
  // products put in no group stand under a row of their own, first on the first page
  const firstPage = Number(searchParams.get("page") ?? 1) <= 1;
  const ungrouped = useQuery({
    queryKey: ["product-groups", NO_GROUP_ID, "products", isService, search ?? "", 1],
    queryFn: () => fetchGroupProducts(NO_GROUP_ID, isService, 1, search),
    enabled: firstPage,
  });
  const groups = data?.items ?? data?.results ?? [];
  const items =
    firstPage && (ungrouped.data?.items?.length ?? 0) > 0
      ? [{ id: NO_GROUP_ID, name: t("products.noGroup") } as ProductType, ...groups]
      : groups;
  // rows the user opened or closed by hand, until the search changes
  const [manualExpand, setManualExpand] = useState<{
    search?: string;
    keys: React.Key[];
  } | null>(null);
  const expandedKeys =
    manualExpand && manualExpand.search === search
      ? manualExpand.keys
      : search
        ? items.map((item) => item.id)
        : [];

  const handleSegmentChange = (value: string | number) => {
    const next = new URLSearchParams(searchParams);
    if (value === "services") next.set("isService", "true");
    else next.delete("isService");
    setSearchParams(next, { replace: true });
  };

  const tableColumns: TableColumnsType<ProductType> = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      width: 10,
      align: "center",
    },
    {
      dataIndex: "name",
      title: isService
        ? t("products.fields.serviceType")
        : t("products.fields.productType"),
    },
    {
      dataIndex: "description",
      title: t("products.fields.description"),
    },
     {
      dataIndex: "createdDate",
      title: t("settings.fields.createdDate"),
      align: "center",
      render: (value) => (value ? customDate(value) : "")
    },
    {
      dataIndex: "stateId",
      title: t("products.fields.status"),
      align: "center",
      render: (_, record) =>
        record.stateId ? stateStatus(record.stateId, record.stateName) : null,
    },
   
  ];

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Segmented
            value={isService ? "services" : "products"}
            onChange={handleSegmentChange}
            options={[
              { label: t("products.segments.products"), value: "products" },
              { label: t("products.segments.services"), value: "services" },
            ]}
          />
          <SearchFilter />
        </div>
        <Space>
          <Button
            icon={<RefreshCw className="size-4" />}
            onClick={() => refetch()}
          />
          <PermissionCard permission={productPermissions.create}>
            <Button
              type="primary"
              icon={<Plus className="size-4" />}
              onClick={() => setCardId(0)}
            >
              {isService
                ? t("products.actions.addService")
                : t("products.actions.addProduct")}
            </Button>
          </PermissionCard>
        </Space>
      </div>
      <Card className="overflow-hidden border border-border">
        <Table<ProductType>
          loading={isLoading || isFetching}
          columns={tableColumns}
          dataSource={generateKeyTable(items, "id")}
          rowKey="id"
          expandable={{
            expandRowByClick: true,
            expandedRowKeys: expandedKeys,
            onExpandedRowsChange: (keys) =>
              setManualExpand({ search, keys: [...keys] }),
            expandedRowRender: (record) => (
              <ProductGroupProductsRow
                groupId={record.id}
                isService={isService}
                search={search}
                onOpen={setCardId}
              />
            ),
          }}
          pagination={false}
          scroll={{ x: "max-content", y: "calc(100vh - 280px)" }}
        />
        <UrlPagination data={data} />
      </Card>
      {cardId !== null && (
        <ProductCardModal open id={cardId} newService={isService} onClose={() => setCardId(null)} />
      )}
    </div>
  );
}
