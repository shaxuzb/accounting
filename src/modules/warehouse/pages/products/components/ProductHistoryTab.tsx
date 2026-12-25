import { useState, type ReactNode } from "react";
import { DatePicker, Empty, Select, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import SelectCustom from "@/components/fields/SelectCustom";
import { $axiosPrivate } from "@/services/AxiosService";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { selectListEndpoints } from "@/shared/constants/selectLists";

interface HistoryRow {
  date: string;
  documentTypeId: number;
  documentType: string;
  documentId: number;
  number?: string | null;
  counterpartyId?: number | null;
  counterpartyName?: string | null;
  warehouseId?: number | null;
  warehouseName?: string | null;
  accountNumber?: string | null;
  isOffBalance: boolean;
  inQuantity: number;
  inAmount: number;
  outQuantity: number;
  outAmount: number;
  balanceQuantity?: number | null;
  balanceAmount?: number | null;
  revenue?: number | null;
}

interface LastDeal {
  date: string;
  documentId: number;
  counterpartyName?: string | null;
  quantity: number;
  price: number;
  currencyCode?: string | null;
}

interface ProductHistory {
  unitName?: string | null;
  isService: boolean;
  openingQuantity: number;
  openingAmount: number;
  inQuantity: number;
  inAmount: number;
  outQuantity: number;
  outAmount: number;
  closingQuantity: number;
  closingAmount: number;
  revenue: number;
  lastPurchase?: LastDeal | null;
  lastSale?: LastDeal | null;
  documentTypes: { id: number; name: string }[];
  totalCount: number;
  rows: HistoryRow[];
}

const PAGE_SIZE = 50;
const PURCHASE = 1;
const SALE = 2;
const money = (value: number) => value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (value: number) => value.toLocaleString("ru-RU", { maximumFractionDigits: 3 });

/**
 * Everything that ever happened to the product (1C: the item's «Карточка субконто»): each document that
 * brought it in, took it out or moved it, with the balance after it — from the ledger, so it agrees with
 * the stock report. A service shows its purchases and sales.
 */
export default function ProductHistoryTab({ productId, onLeave }: { productId: number; onLeave: () => void }) {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [warehouseId, setWarehouseId] = useState<number | null>(null);
  const [documentTypeId, setDocumentTypeId] = useState<number | null>(null);
  const [direction, setDirection] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const params = {
    dateFrom: range?.[0].format("YYYY-MM-DD"),
    dateTo: range?.[1].format("YYYY-MM-DD"),
    warehouseId: warehouseId ?? undefined,
    documentTypeId: documentTypeId ?? undefined,
    direction: direction ?? undefined,
    page,
    pageSize: PAGE_SIZE,
  };
  const query = useQuery({
    queryKey: ["product-card", productId, "history", params],
    queryFn: () => $axiosPrivate.get<ProductHistory>(`products/${productId}/history`, { params }).then((res) => res.data),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const isService = data?.isService ?? false;
  const unit = data?.unitName ?? "";

  const documentLink = (typeId: number, id: number, text: ReactNode) => {
    const route = documentRoute(typeId, id);
    return route ? (
      <Link to={route} onClick={onLeave} className="text-blue-600 hover:underline">
        {text}
      </Link>
    ) : (
      <span>{text}</span>
    );
  };

  const pair = (quantity: number, amount: number, tone: string) =>
    quantity || amount ? (
      <div className="leading-tight">
        <div className={`font-medium ${tone}`}>{qty(quantity)}</div>
        <div className="text-xs text-secondary-text">{money(amount)}</div>
      </div>
    ) : null;

  const columns: TableColumnsType<HistoryRow> = [
    { title: t("productCard.history.date"), dataIndex: "date", width: 95, render: (value: string) => dayjs(value).format("DD.MM.YYYY") },
    {
      title: t("productCard.history.document"),
      render: (_, row) => (
        <div className="leading-tight">
          {documentLink(row.documentTypeId, row.documentId, `${row.documentType} № ${row.number ?? row.documentId}`)}
          {row.counterpartyName && (
            <div className="text-xs">
              <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={row.counterpartyId}>
                {row.counterpartyName}
              </OpenRecordLink>
            </div>
          )}
        </div>
      ),
    },
    ...(isService
      ? []
      : [
          {
            title: t("counterpartyCard.warehouse"),
            width: 140,
            render: (_: unknown, row: HistoryRow) => (
              <div className="leading-tight">
                <div>{row.warehouseName}</div>
                <div className="text-xs text-secondary-text">
                  {row.accountNumber} {row.isOffBalance && <Tag color="purple">{t("stockTurnover.offBalance")}</Tag>}
                </div>
              </div>
            ),
          },
        ]),
    {
      title: isService ? t("productCard.history.bought") : t("productCard.history.in"),
      width: 125,
      align: "right",
      render: (_, row) => pair(row.inQuantity, row.inAmount, "text-green-700"),
    },
    {
      title: isService ? t("productCard.history.sold") : t("productCard.history.out"),
      width: 125,
      align: "right",
      render: (_, row) => pair(row.outQuantity, isService ? 0 : row.outAmount, "text-red-600"),
    },
    {
      title: t("productCard.history.revenue"),
      dataIndex: "revenue",
      width: 125,
      align: "right",
      render: (value?: number | null) => (value ? money(value) : ""),
    },
    ...(isService
      ? []
      : [
          {
            title: t("productCard.history.balance"),
            width: 130,
            align: "right" as const,
            render: (_: unknown, row: HistoryRow) =>
              row.balanceQuantity === null || row.balanceQuantity === undefined ? null : (
                <div className="leading-tight">
                  <div className={`font-semibold ${row.balanceQuantity < 0 ? "text-danger" : ""}`}>{qty(row.balanceQuantity)}</div>
                  <div className="text-xs text-secondary-text">{money(row.balanceAmount ?? 0)}</div>
                </div>
              ),
          },
        ]),
  ];

  const figure = (title: string, quantity: number | null, amount: number | null) => (
    <div className="min-w-0 rounded-lg border border-border px-3 py-2">
      <div className="text-xs text-secondary-text">{title}</div>
      {quantity !== null && (
        <div className={`font-semibold ${quantity < 0 ? "text-danger" : ""}`}>
          {qty(quantity)} {unit}
        </div>
      )}
      {amount !== null && <div className={quantity === null ? "font-semibold" : "text-xs text-secondary-text"}>{money(amount)}</div>}
    </div>
  );

  const lastDeal = (title: string, typeId: number, deal?: LastDeal | null) =>
    deal && (
      <div className="min-w-0">
        <span className="text-secondary-text">{title}: </span>
        {documentLink(typeId, deal.documentId, dayjs(deal.date).format("DD.MM.YYYY"))}
        {" · "}
        <b>
          {money(deal.price)} {deal.currencyCode ?? ""}
        </b>
        {deal.counterpartyName ? ` · ${deal.counterpartyName}` : ""}
      </div>
    );

  const restart = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  return (
    <div className="space-y-3">
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {!isService && figure(t("productCard.history.opening"), data.openingQuantity, data.openingAmount)}
            {figure(isService ? t("productCard.history.bought") : t("productCard.history.in"), data.inQuantity, data.inAmount)}
            {figure(isService ? t("productCard.history.sold") : t("productCard.history.out"), data.outQuantity, isService ? null : data.outAmount)}
            {!isService && figure(t("productCard.history.closing"), data.closingQuantity, data.closingAmount)}
            {figure(t("productCard.history.revenue"), null, data.revenue)}
          </div>
          <div className="space-y-1 text-sm">
            {lastDeal(t("productCard.history.lastPurchase"), PURCHASE, data.lastPurchase)}
            {lastDeal(t("productCard.history.lastSale"), SALE, data.lastSale)}
          </div>
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <DatePicker.RangePicker
          format="DD.MM.YYYY"
          value={range}
          onChange={(value) => restart(setRange)(value?.[0] && value[1] ? [value[0], value[1]] : null)}
        />
        {!isService && (
          <div className="w-44">
            <SelectCustom
              label=""
              placeholder="stockTurnover.allWarehouses"
              path={selectListEndpoints.warehousesSelectList}
              marginBottom="mb-0!"
              clearable
              value={warehouseId}
              onChange={(value) => restart(setWarehouseId)((value as number | null) ?? null)}
            />
          </div>
        )}
        <Select
          allowClear
          className="w-52"
          placeholder={t("productCard.history.allDocuments")}
          value={documentTypeId}
          options={(data?.documentTypes ?? []).map((type) => ({ value: type.id, label: type.name }))}
          onChange={(value?: number | null) => restart(setDocumentTypeId)(value ?? null)}
        />
        <Select
          allowClear
          className="w-36"
          placeholder={t("productCard.history.inAndOut")}
          value={direction}
          options={[
            { value: 1, label: isService ? t("productCard.history.bought") : t("productCard.history.in") },
            { value: -1, label: isService ? t("productCard.history.sold") : t("productCard.history.out") },
          ]}
          onChange={(value?: number | null) => restart(setDirection)(value ?? null)}
        />
      </div>
      <Table<HistoryRow>
        size="small"
        rowKey={(row) => `${row.documentTypeId}-${row.documentId}-${row.warehouseId}-${row.accountNumber}-${row.date}`}
        columns={columns}
        dataSource={data?.rows ?? []}
        loading={query.isFetching}
        tableLayout="fixed"
        scroll={{ y: 380 }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalCount ?? 0,
          onChange: setPage,
          size: "small",
          showSizeChanger: false,
          hideOnSinglePage: true,
        }}
        locale={{
          emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t(query.isError ? "productCard.history.failed" : "productCard.history.empty")} />,
        }}
      />
    </div>
  );
}
