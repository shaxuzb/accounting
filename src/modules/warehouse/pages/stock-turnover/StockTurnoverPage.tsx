import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { useMemo, useState } from "react";
import { Checkbox, DatePicker, Input, Select, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Dayjs } from "dayjs";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import SelectCustom from "@/components/fields/SelectCustom";
import { getJson } from "@/modules/accountings/services/request";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import { useLinkHighlight } from "@/shared/hooks/useLinkHighlight";

interface StockTurnoverRow {
  accountId: number;
  accountNumber: string;
  isOffBalance: boolean;
  warehouseId: number;
  warehouseName: string;
  productId: number;
  productName: string;
  productCode?: string | null;
  unitName?: string | null;
  openingQuantity: number;
  openingAmount: number;
  inQuantity: number;
  inAmount: number;
  outQuantity: number;
  outAmount: number;
  closingQuantity: number;
  closingAmount: number;
  inSupplierQuantity: number;
  inSupplierAmount: number;
  inAccountableQuantity: number;
  inAccountableAmount: number;
  inProductionQuantity: number;
  inProductionAmount: number;
  inOtherQuantity: number;
  inOtherAmount: number;
  outProductionQuantity: number;
  outProductionAmount: number;
  outSaleQuantity: number;
  outSaleAmount: number;
  outSupplierReturnQuantity: number;
  outSupplierReturnAmount: number;
  outOtherQuantity: number;
  outOtherAmount: number;
}

type Line = StockTurnoverRow & { key: string; total?: boolean };

const money = (value: number) => value.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (value: number) => value.toLocaleString("ru-RU", { maximumFractionDigits: 3 });
/** A row of goods below zero somewhere: issued beyond what was there (a sale before its receipt). */
const isNegative = (row: StockTurnoverRow) =>
  row.openingQuantity < 0 || row.closingQuantity < 0 || row.openingAmount < -0.004 || row.closingAmount < -0.004;
/** The key a link flashes a row by: «?highlight=p12w3» — product 12 in warehouse 3. */
const flashKey = (row: Pick<StockTurnoverRow, "productId" | "warehouseId">) => `p${row.productId}w${row.warehouseId}`;
/** A row's flash keys: its product in its warehouse, and — when below zero — the product alone, which a finding
 *  about goods short points at (the warehouse short follows 1C's entries, not always the stock batches). */
const flashKeys = (row: StockTurnoverRow) => (isNegative(row) ? `${flashKey(row)} p${row.productId}` : flashKey(row));
const sumFields = ["openingQuantity", "openingAmount", "inQuantity", "inAmount", "outQuantity", "outAmount", "closingQuantity", "closingAmount", "inSupplierQuantity", "inSupplierAmount", "inAccountableQuantity", "inAccountableAmount", "inProductionQuantity", "inProductionAmount", "inOtherQuantity", "inOtherAmount", "outProductionQuantity", "outProductionAmount", "outSaleQuantity", "outSaleAmount", "outSupplierReturnQuantity", "outSupplierReturnAmount", "outOtherQuantity", "outOtherAmount"] as const;

/**
 * 1C «Ведомость по товарам на складах»: for the period, by warehouse and item (and the account the
 * goods stand on) — the opening balance, in, out and the closing balance, in quantity and sum. Read
 * from the general ledger, so it agrees with the trial balance; the off-balance 004 (a
 * committent's goods) is shown apart.
 */
export default function StockTurnoverPage() {
  const { t } = useTranslation();
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs().startOf("month"), dayjs().endOf("month")]);
  const [warehouseId, setWarehouseId] = useState<number | null>(null);
  const [productGroupId, setProductGroupId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [onlyNegative, setOnlyNegative] = useState(false);
  // 1C «Материальный отчет»: receipts and issues split by where the goods came from or went to
  const [detailed, setDetailed] = useState(false);

  const { data = [], isFetching } = useQuery({
    queryKey: ["stock-turnover", range[0].format("YYYY-MM-DD"), range[1].format("YYYY-MM-DD"), warehouseId, productGroupId, accountId, search],
    queryFn: () =>
      getJson<StockTurnoverRow[]>("/reports/warehouse/stock-turnover", {
        dateFrom: range[0].format("YYYY-MM-DD"),
        dateTo: range[1].format("YYYY-MM-DD"),
        warehouseId,
        productGroupId,
        accountId,
        search: search.trim() || undefined,
      }),
  });

  // the warehouse's rows under its totals, then the grand total of what stands on the balance sheet
  const lines = useMemo(() => {
    const result: Line[] = [];
    const total = (key: string, name: string, rows: StockTurnoverRow[]): Line => {
      const line = { key, total: true, productName: name } as Line;
      for (const field of sumFields) line[field] = rows.reduce((sum, row) => sum + row[field], 0);
      return line;
    };
    const shown = onlyNegative ? data.filter(isNegative) : data;
    const warehouses = [...new Set(shown.map((x) => x.warehouseId))];
    for (const id of warehouses) {
      const rows = shown.filter((x) => x.warehouseId === id);
      result.push(total(`w${id}`, rows[0].warehouseName, rows.filter((x) => !x.isOffBalance)));
      result.push(...rows.map((x) => ({ ...x, key: `${x.warehouseId}-${x.productId}-${x.accountId}` })));
    }
    if (warehouses.length > 1) result.push(total("all", t("stockTurnover.total"), shown.filter((x) => !x.isOffBalance)));
    return result;
  }, [data, onlyNegative, t]);
  const negativeCount = useMemo(() => data.filter(isNegative).length, [data]);

  // ?highlight=p12w3 (the dashboard «stock below zero» warning): the goods' rows brought into view and flashed
  const { flashing } = useLinkHighlight(!isFetching && data.length > 0);

  const pair = (q: keyof StockTurnoverRow, a: keyof StockTurnoverRow, title: string) => ({
    title,
    children: [
      {
        title: t("stockTurnover.quantity"), dataIndex: q, width: 100, align: "right" as const,
        render: (value: number, row: Line) =>
          row.total && row.key.startsWith("w") ? "" : <span className={value < 0 ? "font-semibold text-danger" : ""}>{qty(value)}</span>,
      },
      {
        title: t("stockTurnover.sum"), dataIndex: a, width: 155, align: "right" as const,
        render: (value: number) => <span className={value < -0.004 ? "font-semibold text-danger" : ""}>{money(value)}</span>,
      },
    ],
  });

  const columns: TableColumnsType<Line> = [
    {
      title: t("stockTurnover.item"),
      dataIndex: "productName",
      fixed: "left",
      width: 380,
      // a long name wraps inside its column (two lines, the whole name on hover) instead of
      // running over the account and quantity columns
      render: (value: string, row) =>
        row.total ? (
          <b className="block truncate" title={value}>{value}</b>
        ) : (
          <div className="flex min-w-0 items-baseline gap-1 pl-4" title={value}>
            <span className="line-clamp-2 min-w-0 break-words [&_*]:whitespace-normal! [&_*]:break-words">
              <OpenRecordLink path={selectListEndpoints.productsSelectList} id={row.productId}>
                {value}
              </OpenRecordLink>
            </span>
            {row.isOffBalance && <Tag className="shrink-0" color="purple">{t("stockTurnover.offBalance")}</Tag>}
          </div>
        ),
    },
    // as 1C's material report: the item's code and unit in columns of their own
    { title: t("stockTurnover.code"), dataIndex: "productCode", width: 110, render: (value: string | null | undefined, row: Line) => (row.total ? "" : value ?? "") },
    { title: t("stockTurnover.unit"), dataIndex: "unitName", width: 80, align: "center" as const, render: (value: string | null | undefined, row: Line) => (row.total ? "" : value ?? "") },
    { title: t("stockTurnover.account"), dataIndex: "accountNumber", width: 90, render: (value?: string) => value ?? "" },
    pair("openingQuantity", "openingAmount", t("stockTurnover.opening")),
    detailed
      ? {
          title: t("stockTurnover.in"),
          children: [
            pair("inSupplierQuantity", "inSupplierAmount", t("stockTurnover.inSupplier")),
            pair("inAccountableQuantity", "inAccountableAmount", t("stockTurnover.inAccountable")),
            pair("inProductionQuantity", "inProductionAmount", t("stockTurnover.inProduction")),
            pair("inOtherQuantity", "inOtherAmount", t("stockTurnover.otherMoves")),
            pair("inQuantity", "inAmount", t("stockTurnover.totalColumn")),
          ],
        }
      : pair("inQuantity", "inAmount", t("stockTurnover.in")),
    detailed
      ? {
          title: t("stockTurnover.out"),
          children: [
            pair("outProductionQuantity", "outProductionAmount", t("stockTurnover.outProduction")),
            pair("outSaleQuantity", "outSaleAmount", t("stockTurnover.outSale")),
            pair("outSupplierReturnQuantity", "outSupplierReturnAmount", t("stockTurnover.outSupplierReturn")),
            pair("outOtherQuantity", "outOtherAmount", t("stockTurnover.otherMoves")),
            pair("outQuantity", "outAmount", t("stockTurnover.totalColumn")),
          ],
        }
      : pair("outQuantity", "outAmount", t("stockTurnover.out")),
    pair("closingQuantity", "closingAmount", t("stockTurnover.closing")),
  ];

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-end gap-3 border border-border p-3">
        <DatePicker.RangePicker format="DD.MM.YYYY" allowClear={false} value={range}
          onChange={(value) => value?.[0] && value[1] && setRange([value[0], value[1]])} />
        <div className="w-56">
          <SelectCustom label="" placeholder="stockTurnover.allWarehouses" path={selectListEndpoints.warehousesSelectList} marginBottom="mb-0!" clearable value={warehouseId}
            onChange={(value) => setWarehouseId((value as number | null) ?? null)} />
        </div>
        <div className="w-56">
          <SelectCustom label="" placeholder="stockTurnover.allGroups" path={selectListEndpoints.productGroupsSelectList} marginBottom="mb-0!" clearable search value={productGroupId}
            onChange={(value) => setProductGroupId((value as number | null) ?? null)} />
        </div>
        <Select allowClear className="w-40" placeholder={t("stockTurnover.account")} value={accountId}
          options={[...new Map(data.map((x) => [x.accountId, x.accountNumber])).entries()].map(([value, label]) => ({ value, label }))}
          onChange={(value?: number) => setAccountId(value ?? null)} />
        <Input.Search allowClear className="w-64" placeholder={t("stockTurnover.search")} onSearch={setSearch} />
        <Checkbox checked={detailed} onChange={(event) => setDetailed(event.target.checked)}>
          {t("stockTurnover.detailed")}
        </Checkbox>
        <Checkbox checked={onlyNegative} onChange={(event) => setOnlyNegative(event.target.checked)}>
          <span className={negativeCount > 0 ? "text-danger" : ""}>{t("stockTurnover.onlyNegative", { count: negativeCount })}</span>
        </Checkbox>
      </Card>
      <div className="text-sm text-secondary-text">{t("stockTurnover.hint")}</div>
      <Card className="overflow-hidden border border-border">
        <Table<Line>
          rowKey="key"
          size="small"
          bordered
          loading={isFetching}
          columns={columns}
          dataSource={lines}
          pagination={false}
          scroll={{ x: detailed ? 3400 : 1730, y: "calc(100vh - 300px)" }}
          tableLayout="fixed"
          onRow={(row) => (row.total ? {} : ({ "data-flash": flashKeys(row) } as React.HTMLAttributes<HTMLElement>))}
          rowClassName={(row) =>
            row.total
              ? "bg-surface-secondary font-semibold"
              : [isNegative(row) ? "stock-negative" : "", flashing(...flashKeys(row).split(" ")) ? "row-flash" : ""].join(" ")
          }
          locale={{ emptyText: t("stockTurnover.empty") }}
        />
      </Card>
    </div>
  );
}
