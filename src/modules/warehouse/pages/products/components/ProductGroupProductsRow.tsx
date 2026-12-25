import { Empty, Spin, Table } from "antd";
import type { TableColumnsType } from "antd";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { stateStatus } from "@/utils/helpers/statusHelper";
import ActionColumn from "@/components/ui/table/actions/ActionColumns";
import SearchHighlight from "@/components/ui/table/SearchHighlight";
import { productPermissions } from "../constants/permissions";
import { fetchGroupProducts, GROUP_PAGE_SIZE, type GroupProduct } from "../utils/groupProducts";

interface ProductGroupProductsRowProps {
  groupId: number;
  isService: boolean;
  search?: string;
  onOpen: (productId: number) => void;
}

/**
 * The products inside one group, shown when its row is expanded; a click opens the product's card.
 * While searching only the products that match are listed; a group found by its own name lists all
 * its products.
 */
export default function ProductGroupProductsRow({ groupId, isService, search, onOpen }: ProductGroupProductsRowProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = useAppSelector((state) => state.auth?.user?.user?.permissions) ?? [];
  const [paging, setPaging] = useState({ search, page: 1 });
  // a new search starts from its first page
  const page = paging.search === search ? paging.page : 1;

  const matching = useQuery({
    queryKey: ["product-groups", groupId, "products", isService, search ?? "", page],
    queryFn: () => fetchGroupProducts(groupId, isService, page, search),
    placeholderData: keepPreviousData,
  });
  // the group matched by its name, not by a product: show what it holds
  const needsAll = Boolean(search) && matching.isSuccess && page === 1 && matching.data.items.length === 0;
  const all = useQuery({
    queryKey: ["product-groups", groupId, "products", isService, "", page],
    queryFn: () => fetchGroupProducts(groupId, isService, page),
    enabled: needsAll,
    placeholderData: keepPreviousData,
  });

  const shown = needsAll ? all : matching;
  const items = shown.data?.items ?? [];
  const highlight = needsAll ? undefined : search;
  const canAct = permissions.includes(productPermissions.update) || permissions.includes(productPermissions.delete);

  const columns: TableColumnsType<GroupProduct> = [
    {
      dataIndex: "name",
      title: isService ? t("products.fields.serviceType") : t("warehouse.fields.productName"),
      render: (value) => (
        <span className="text-primary">
          <SearchHighlight text={value} search={highlight} />
        </span>
      ),
    },
    {
      dataIndex: "mxik",
      title: t("warehouse.fields.mxik"),
      render: (value) => <SearchHighlight text={value} search={highlight} />,
    },
    {
      dataIndex: "barcode",
      title: t("warehouse.fields.barcode"),
      render: (value) => <SearchHighlight text={value} search={highlight} />,
    },
    {
      dataIndex: "unitName",
      title: t("purchase.fields.unit"),
      render: (value) => value || "—",
    },
    {
      dataIndex: "stateId",
      title: t("products.fields.status"),
      align: "center",
      render: (_, record) => stateStatus(record.stateId, record.stateName),
    },
    ...(canAct
      ? [
          {
            key: "actions",
            title: t("common.actions"),
            align: "center" as const,
            width: 90,
            // the menu's clicks are not the row's
            onCell: () => ({ onClick: (event: React.MouseEvent) => event.stopPropagation() }),
            render: (_: unknown, record: GroupProduct) => (
              <ActionColumn
                deletePath="products"
                record={record}
                permissions={permissions}
                permissionsCode={{ deleteCode: productPermissions.delete, editCode: productPermissions.update }}
                refetch={() => void queryClient.invalidateQueries({ queryKey: ["product-groups"] })}
                editModal={{ isModal: true, setEditData: (value) => onOpen((value as GroupProduct).id) }}
              />
            ),
          },
        ]
      : []),
  ];

  if (shown.isLoading)
    return (
      <div className="flex justify-center py-3">
        <Spin size="small" />
      </div>
    );

  return (
    <Table<GroupProduct>
      size="small"
      rowKey="id"
      columns={columns}
      dataSource={items}
      loading={shown.isPlaceholderData}
      pagination={{
        current: page,
        pageSize: GROUP_PAGE_SIZE,
        total: shown.data?.totalCount ?? items.length,
        hideOnSinglePage: true,
        showSizeChanger: false,
        onChange: (next) => setPaging({ search, page: next }),
      }}
      className="my-1"
      onRow={(record) => ({ className: "cursor-pointer", onClick: () => onOpen(record.id) })}
      locale={{
        emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />,
      }}
    />
  );
}
