import { selectListEndpoints } from "@/shared/constants/selectLists";
import OpenRecordArea from "@/components/fields/OpenRecordArea";
import { filterByLabel } from "@/shared/utils/foldUz";
import { productPermissions } from "@/modules/warehouse/pages/products/constants/permissions";
import { useDocumentAccountOptions } from "@/shared/documentAccounts";
import { useAppSelector } from "@/store/hooks";
import { Button, ConfigProvider, Input, InputNumber, Select, Table, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { Plus } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { numberSpacing } from "@/utils/utils";
import type { VatBenefitLine } from "../hooks/useVatBenefitLines";
import { saleDocumentAccountRoleCodes, saleServiceDocumentTypeId } from "../constants/documentAccount";
import type { SaleDocumentAccountOption } from "../types/type";
import { compactTable } from "../utils/compactTable";
import { getNetUnitPriceFromTotal, type VatRateOption } from "../utils/lineVat";
import { moveLine } from "../utils/moveLine";
import { roundMoney } from "../utils/pricing";
import LineActions from "./LineActions";
import VatBenefitTag from "./VatBenefitTag";
import {
  serviceNet,
  serviceVat,
  useSaleServiceOptions,
  type SaleServiceLine,
} from "../utils/serviceLines";

const ProductCreateModal = lazy(() => import("@/modules/purchase/pages/purchase/components/ProductCreateModal"));

interface Props {
  lines: SaleServiceLine[];
  onChange: (lines: SaleServiceLine[]) => void;
  vatPayer?: boolean;
  disabled?: boolean;
  /** The VAT benefits by product: their lines keep the benefit's rate. */
  vatBenefits?: Map<number, VatBenefitLine>;
  /** A sale's line also says what the service was and may name its revenue account (1C «Содержание», «Счет доходов»). */
  withDetails?: boolean;
}

const money = (next?: number | string) => String(numberSpacing(Number(next ?? 0)));
const parseMoney = (next?: string) => Number(String(next ?? "").replace(/[^\d.,]/g, "").replace(",", "."));

/** The line's total with VAT, typed when the price is agreed with it: the net price is worked out on leaving the field. */
function TotalCell({
  line,
  total,
  vatRates,
  vatPayer,
  disabled,
  onPrice,
}: {
  line: SaleServiceLine;
  total: number;
  vatRates: VatRateOption[];
  vatPayer: boolean;
  disabled?: boolean;
  onPrice: (unitPrice: number) => void;
}) {
  const [typed, setTyped] = useState<number | null>(null);
  const commit = () => {
    if (typed !== null && typed !== total)
      onPrice(getNetUnitPriceFromTotal(typed, line.quantity, vatPayer ? line.vatRateId : null, vatRates));
    setTyped(null);
  };
  return (
    <InputNumber
      className="w-full!"
      min={0}
      disabled={disabled}
      value={typed ?? total}
      formatter={money}
      parser={parseMoney}
      onChange={(next) => setTyped(Number(next ?? 0))}
      onBlur={commit}
      onPressEnter={commit}
    />
  );
}

/**
 * The services of a sale (1C «Услуги» of «Реализация»): chosen from the service catalog with what
 * they were, quantity, price and VAT; they leave no stock and post their income to the service's
 * own account or the services income (sale_service, 9030).
 */
export default function SaleServiceLines({ lines, onChange, vatPayer = true, disabled, vatBenefits, withDetails }: Props) {
  const { t } = useTranslation();
  const { services, vatRates, units, loading, refetchServices } = useSaleServiceOptions();
  const { data: incomeAccounts = [] } = useDocumentAccountOptions<SaleDocumentAccountOption>(
    saleServiceDocumentTypeId,
    saleDocumentAccountRoleCodes.income,
    Boolean(withDetails),
  );
  const canCreate = useAppSelector((state) =>
    (state.auth.user?.user.permissions ?? []).includes(productPermissions.create),
  );
  // the line a new service is being made for
  const [createFor, setCreateFor] = useState<string | null>(null);

  const update = (rowKey: string, patch: Partial<SaleServiceLine>) =>
    onChange(lines.map((line) => (line.rowKey === rowKey ? { ...line, ...patch } : line)));

  const pick = (line: SaleServiceLine, id: number, list = services) => {
    const service = list.find((item) => item.id === id);
    update(line.rowKey, {
      productId: id,
      productName: service?.name,
      unitId: service?.unitId ?? null,
      vatRateId: service?.defaultVatRateId ?? line.vatRateId ?? null,
    });
  };

  const columns: TableColumnsType<SaleServiceLine> = [
    { title: "№", key: "no", width: 40, align: "center", render: (_, __, index) => index + 1 },
    {
      title: t("saleServices.service"),
      dataIndex: "productId",
      width: 260,
      render: (value: number | null, line) => (
        <div className="flex items-center gap-1">
          <OpenRecordArea path={selectListEndpoints.productsSelectList} id={line.productId}>
            <Select
              className="w-full"
              showSearch
              filterOption={filterByLabel}
              loading={loading}
              disabled={disabled}
              value={value ?? undefined}
              placeholder={t("saleServices.choose")}
              // a service no longer in the list keeps its name on the line
              options={[
                ...(value && line.productName && !services.some((service) => service.id === value)
                  ? [{ value, label: line.productName }]
                  : []),
                ...services.map((service) => ({ value: service.id, label: service.name })),
              ]}
              onChange={(id: number) => pick(line, id)}
            />
          </OpenRecordArea>
          {canCreate && (
            <Tooltip title={t("saleServices.create")}>
              <Button
                aria-label={t("saleServices.create")}
                icon={<Plus className="size-3.5" />}
                disabled={disabled}
                onClick={() => setCreateFor(line.rowKey)}
              />
            </Tooltip>
          )}
        </div>
      ),
    },
    ...(withDetails
      ? [
          {
            title: t("saleServices.description"),
            dataIndex: "description",
            width: 200,
            render: (value: string | undefined, line: SaleServiceLine) => (
              <Input
                maxLength={500}
                disabled={disabled}
                value={value ?? ""}
                placeholder={t("saleServices.descriptionHint")}
                onChange={(event) => update(line.rowKey, { description: event.target.value })}
              />
            ),
          },
        ]
      : []),
    {
      title: t("saleServices.unit"),
      dataIndex: "unitId",
      width: 95,
      render: (value: number | null, line) => (
        <Select
          className="w-full"
          showSearch
          filterOption={filterByLabel}
          disabled={disabled}
          value={value ?? undefined}
          options={units.map((unit) => ({ value: unit.id, label: unit.name }))}
          onChange={(id: number) => update(line.rowKey, { unitId: id })}
        />
      ),
    },
    {
      title: t("saleServices.quantity"),
      dataIndex: "quantity",
      width: 80,
      render: (value: number, line) => (
        <InputNumber
          className="w-full!"
          min={0.001}
          disabled={disabled}
          value={value}
          onChange={(next) => update(line.rowKey, { quantity: Number(next ?? 0) })}
        />
      ),
    },
    {
      title: t("saleServices.price"),
      dataIndex: "unitPrice",
      width: 125,
      render: (value: number, line) => (
        <InputNumber
          className="w-full!"
          min={0}
          disabled={disabled}
          value={value}
          formatter={money}
          parser={parseMoney}
          onChange={(next) => update(line.rowKey, { unitPrice: Number(next ?? 0) })}
        />
      ),
    },
    ...(vatPayer
      ? [
          {
            title: t("saleServices.amount"),
            key: "amount",
            width: 115,
            align: "right" as const,
            render: (_: unknown, line: SaleServiceLine) => numberSpacing(serviceNet(line), undefined, true),
          },
          {
            title: t("saleServices.vat"),
            dataIndex: "vatRateId",
            width: 105,
            render: (value: number | null, line: SaleServiceLine) => {
              // named where the line's rate is the benefit's; the rate stays the user's to change (as in 1C)
              const found = line.productId ? vatBenefits?.get(line.productId) : undefined;
              const benefit = found && found.vatRateId === value ? found : undefined;
              return (
                <div className="flex flex-col gap-1">
                  <Select
                    className="w-full"
                    disabled={disabled}
                    value={value ?? undefined}
                    options={vatRates.map((rate) => ({ value: rate.id, label: rate.name }))}
                    onChange={(id: number) => update(line.rowKey, { vatRateId: id })}
                  />
                  {benefit && <VatBenefitTag benefit={benefit} />}
                </div>
              );
            },
          },
          {
            title: t("saleServices.vatAmount"),
            key: "vatAmount",
            width: 105,
            align: "right" as const,
            render: (_: unknown, line: SaleServiceLine) =>
              numberSpacing(serviceVat(line, vatRates, vatPayer), undefined, true),
          },
        ]
      : []),
    {
      title: t("saleServices.total"),
      key: "total",
      width: 130,
      render: (_: unknown, line: SaleServiceLine) => (
        <TotalCell
          line={line}
          total={roundMoney(serviceNet(line) + serviceVat(line, vatRates, vatPayer))}
          vatRates={vatRates}
          vatPayer={vatPayer}
          disabled={disabled}
          onPrice={(unitPrice) => update(line.rowKey, { unitPrice })}
        />
      ),
    },
    ...(withDetails
      ? [
          {
            title: t("sale.fields.incomeAccount"),
            dataIndex: "incomeAccountId",
            width: 130,
            render: (value: number | null | undefined, line: SaleServiceLine) => (
              <Select
                className="w-full"
                allowClear
                showSearch
                filterOption={filterByLabel}
                disabled={disabled}
                value={value ?? undefined}
                placeholder={t("saleServices.accountAuto")}
                popupMatchSelectWidth={320}
                labelRender={(option) => {
                  const account = incomeAccounts.find((item) => Number(item.id) === Number(option.value));
                  return account?.number ?? account?.code ?? option.label;
                }}
                options={incomeAccounts.map((account) => ({
                  value: Number(account.id),
                  label: `${account.number ?? account.code ?? ""} ${account.name ?? ""}`.trim(),
                }))}
                onChange={(id?: number) => update(line.rowKey, { incomeAccountId: id ?? null })}
              />
            ),
          },
        ]
      : []),
    {
      key: "actions",
      width: 90,
      render: (_: unknown, line: SaleServiceLine, index: number) => (
        <LineActions
          disabled={disabled}
          first={index === 0}
          last={index === lines.length - 1}
          onMove={(step) => onChange(moveLine(lines, line.rowKey, step))}
          onRemove={() => onChange(lines.filter((item) => item.rowKey !== line.rowKey))}
        />
      ),
    },
  ];

  return (
    <>
      <ConfigProvider theme={compactTable}>
        <Table<SaleServiceLine>
          rowKey="rowKey"
          columns={columns}
          dataSource={lines}
          pagination={false}
          tableLayout="fixed"
          locale={{ emptyText: t("saleServices.empty") }}
          scroll={{ x: withDetails ? 1440 : 1130 }}
        />
      </ConfigProvider>
      {createFor && (
        <Suspense fallback={null}>
          <ProductCreateModal
            open
            isService
            onClose={() => setCreateFor(null)}
            onCreated={async (id) => {
              const line = lines.find((item) => item.rowKey === createFor);
              const list = (await refetchServices()).data ?? [];
              if (line && id) pick(line, id, list);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
