import { useState } from "react";
import { Empty, Input, Modal, Table } from "antd";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { purchaseService } from "@/modules/purchase/pages/purchase/services/purchaseService";
import type { PurchaseData } from "@/modules/purchase/pages/purchase/types/type";
import { numberSpacing } from "@/utils/utils";

const POSTED = 2;
const PAGE_SIZE = 10;

/** 1C «Заполнить по поступлению»: a posted receipt of the sale's warehouse is picked, its goods go to the sale. */
export default function SaleFromPurchaseModal({
  open,
  warehouseId,
  loading,
  onPick,
  onClose,
}: {
  open: boolean;
  warehouseId: number | null;
  loading: boolean;
  onPick: (purchase: PurchaseData) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const params = { warehouseId, statusId: POSTED, search: search || undefined, page, pageSize: PAGE_SIZE };
  const query = useQuery({
    queryKey: ["sale-from-purchase", params],
    queryFn: () => purchaseService.list(params),
    enabled: open && Boolean(warehouseId),
    placeholderData: keepPreviousData,
  });

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={860} title={t("sale.fill.pickPurchase")} destroyOnHidden>
      <Input.Search
        allowClear
        className="mb-3"
        placeholder={t("sale.fill.searchPurchase")}
        onSearch={(value) => {
          setSearch(value.trim());
          setPage(1);
        }}
      />
      <Table<PurchaseData>
        size="small"
        rowKey="id"
        loading={query.isFetching || loading}
        dataSource={query.data?.items ?? []}
        onRow={(row) => ({ onClick: () => !loading && onPick(row), className: "cursor-pointer" })}
        pagination={{ current: page, pageSize: PAGE_SIZE, total: query.data?.total ?? 0, onChange: setPage, showSizeChanger: false }}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("sale.fill.noPurchases")} /> }}
        columns={[
          { title: t("productCard.history.date"), dataIndex: "docDate", width: 110, render: (value: string) => dayjs(value).format("DD.MM.YYYY") },
          { title: "№", dataIndex: "docNumber", width: 150 },
          { title: t("sale.fill.supplier"), dataIndex: "counterpartyName", ellipsis: true },
          { title: t("common.total"), dataIndex: "finalAmount", width: 160, align: "right", render: (value: number) => numberSpacing(value, undefined, true) },
        ]}
      />
    </Modal>
  );
}
