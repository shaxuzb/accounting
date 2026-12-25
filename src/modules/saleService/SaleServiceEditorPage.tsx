import { useState } from "react";
import { Button, Col, ConfigProvider, DatePicker, Form, Input, InputNumber, Row, Select, Space, Switch, Table, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { Check, Copy, History, Plus, Save, Trash2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import DocumentAccountSelect from "@/components/fields/DocumentAccountSelect";
import OpenRecordArea from "@/components/fields/OpenRecordArea";
import SelectCustom from "@/components/fields/SelectCustom";
import { filterIds, selectListEndpoints } from "@/shared/constants/selectLists";
import { contractTypeIds, takeMainOrOnlyContract } from "@/shared/constants/contractSelect";
import { useVatPayer } from "@/shared/hooks/useVatPayer";
import { filterByLabel } from "@/shared/utils/foldUz";
import VatBenefitTag from "@/modules/sale/pages/sale/components/VatBenefitTag";
import {
  saleDocumentAccountRoleCodes,
  saleDocumentTypeId,
  saleServiceDocumentTypeId,
} from "@/modules/sale/pages/sale/constants/documentAccount";
import { salePermissions } from "@/modules/sale/pages/sale/constants/permissions";
import { useVatBenefitLines } from "@/modules/sale/pages/sale/hooks/useVatBenefitLines";
import { compactTable } from "@/modules/sale/pages/sale/utils/compactTable";
import { getNetAmountFromGross, getVatAmount } from "@/modules/sale/pages/sale/utils/lineVat";
import { roundMoney } from "@/modules/sale/pages/sale/utils/pricing";
import { useSaleServiceOptions } from "@/modules/sale/pages/sale/utils/serviceLines";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { numberSpacing } from "@/utils/utils";
import { saleServicePath, useCreateSaleService, useSaleService, useSaleServices, type SaleServiceDocument } from "./api";

interface EditorRow {
  key: number;
  counterpartyId: number | null;
  contractId: number | null;
  quantity: number;
  unitPrice: number;
  description: string;
}

const uzs = 1;
let lastKey = 0;
const emptyRow = (from?: EditorRow): EditorRow => ({
  key: ++lastKey,
  counterpartyId: null,
  contractId: null,
  quantity: from?.quantity ?? 1,
  unitPrice: from?.unitPrice ?? 0,
  description: from?.description ?? "",
});
/** A document's rows for a new one; the cancelled ones are left out unless all are. */
const rowsOf = (document: SaleServiceDocument): EditorRow[] => {
  const inForce = document.rows.filter((row) => row.statusId !== 3);
  return (inForce.length ? inForce : document.rows).map((row) => ({
    key: ++lastKey,
    counterpartyId: row.counterpartyId,
    contractId: row.contractId ?? null,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    description: row.description ?? "",
  }));
};
const money = (value: number) => numberSpacing(value, undefined, true);
const typedMoney = (next?: number | string) => String(numberSpacing(Number(next ?? 0)));
const parseMoney = (next?: string) => Number(String(next ?? "").replace(/[^\d.,]/g, "").replace(",", "."));

export default function SaleServiceEditorPage() {
  const [search] = useSearchParams();
  const copyId = Number(search.get("copy")) || null;
  const { data, isLoading } = useSaleService(copyId);
  if (copyId && isLoading) return null;
  return <SaleServiceEditor key={copyId ?? 0} source={data} />;
}

/**
 * 1C «Оказание услуг»: one service, many counterparties with their quantity and price. Saving makes a sale for each;
 * last month's document is copied to start from.
 */
function SaleServiceEditor({ source }: { source?: SaleServiceDocument }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canPost = useAppSelector((state) => state.auth.user?.user.permissions ?? []).includes(salePermissions.confirm);
  const create = useCreateSaleService();
  const { services, vatRates, loading } = useSaleServiceOptions();
  const { data: earlier = [] } = useSaleServices({}, !source);

  const [docDate, setDocDate] = useState(() => dayjs());
  const [productId, setProductId] = useState<number | null>(source?.productId ?? null);
  const [currencyId, setCurrencyId] = useState(source?.currencyId ?? uzs);
  const [chosenRate, setChosenRate] = useState<number | null>(source?.vatRateId ?? null);
  const [priceIncludesVat, setPriceIncludesVat] = useState(source?.priceIncludesVat ?? false);
  const [incomeAccountId, setIncomeAccountId] = useState<number | null>(source?.incomeAccountId ?? null);
  const [customerAccountId, setCustomerAccountId] = useState<number | null>(null);
  const [vatAccountId, setVatAccountId] = useState<number | null>(null);
  const [comment, setComment] = useState(source?.comment ?? "");
  const [rows, setRows] = useState<EditorRow[]>(() => (source ? rowsOf(source) : [emptyRow()]));

  const day = docDate.format("YYYY-MM-DD");
  const { isVatPayer, noVatRateId } = useVatPayer(day);
  const benefit = useVatBenefitLines(day, null, productId ? [productId] : [], isVatPayer).get(productId ?? 0);
  const vatRateId = isVatPayer
    ? (chosenRate ?? benefit?.vatRateId ?? services.find((service) => service.id === productId)?.defaultVatRateId ?? null)
    : noVatRateId;

  const computed = rows.map((row) => {
    const entered = roundMoney(row.quantity * row.unitPrice);
    const amount = isVatPayer && priceIncludesVat ? getNetAmountFromGross(entered, vatRateId, vatRates) : entered;
    const vat = !isVatPayer ? 0 : priceIncludesVat ? roundMoney(entered - amount) : getVatAmount(amount, vatRateId, vatRates);
    return { ...row, amount, vat, total: roundMoney(amount + vat) };
  });
  type Line = (typeof computed)[number];
  const sum = (field: "amount" | "vat" | "total") => computed.reduce((total, row) => total + row[field], 0);

  const patch = (key: number, change: Partial<EditorRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const error = () => {
    if (!productId) return t("saleService.errors.service");
    if (isVatPayer && !vatRateId) return t("saleService.errors.vatRate");
    const broken = (test: (row: EditorRow) => boolean) => rows.findIndex(test) + 1;
    const checks = [
      ["counterparty", broken((row) => !row.counterpartyId)],
      ["contract", broken((row) => !row.contractId)],
      ["quantity", broken((row) => !(row.quantity > 0))],
      ["price", broken((row) => !(row.unitPrice > 0))],
    ] as const;
    const found = checks.find(([, row]) => row > 0);
    return found ? t(`saleService.errors.${found[0]}`, { row: found[1] }) : null;
  };

  const save = (post: boolean) => {
    const message = error();
    if (message) {
      toast.error(message);
      return;
    }
    create.mutate(
      {
        post,
        body: {
          docDate: docDate.format("YYYY-MM-DDTHH:mm:ss"),
          productId: productId!,
          currencyId,
          exchangeRate: currencyId === uzs ? 1 : 0,
          vatRateId,
          priceIncludesVat: isVatPayer && priceIncludesVat,
          incomeAccountId,
          customerAccountId,
          vatAccountId: isVatPayer ? vatAccountId : null,
          comment: comment.trim() || null,
          rows: rows.map((row) => ({
            counterpartyId: row.counterpartyId!,
            contractId: row.contractId,
            quantity: row.quantity,
            unitPrice: row.unitPrice,
            description: row.description.trim() || null,
          })),
        },
      },
      {
        onSuccess: (id) => {
          toast.success(t(post ? "saleService.posted" : "saleService.saved"));
          navigate(`${saleServicePath}/${id}`, { replace: true });
        },
        onError: errorHandlers,
      },
    );
  };

  const columns: TableColumnsType<Line> = [
    { key: "n", title: "№", width: 40, align: "center", render: (_, __, index) => index + 1 },
    {
      key: "counterparty",
      title: t("saleService.counterparty"),
      width: 260,
      render: (_, row) => (
        <SelectCustom
          path={selectListEndpoints.counterpartiesSelectList}
          value={row.counterpartyId}
          search
          marginBottom="mb-0!"
          height="28px"
          popupWidth={420}
          onChange={(value) => patch(row.key, { counterpartyId: value ? Number(value) : null, contractId: null })}
        />
      ),
    },
    {
      key: "contract",
      title: t("saleService.contract"),
      width: 170,
      render: (_, row) => (
        <SelectCustom
          key={`contract-${row.key}-${row.counterpartyId}`}
          path={selectListEndpoints.contractsSelectList}
          queryParams={{
            [filterIds.counterparty]: row.counterpartyId,
            [filterIds.contractType]: contractTypeIds.customer,
            choosedDate: day,
          }}
          enabled={Boolean(row.counterpartyId)}
          disabled={!row.counterpartyId}
          value={row.contractId}
          getFirstWhen={takeMainOrOnlyContract}
          marginBottom="mb-0!"
          height="28px"
          popupWidth={320}
          onChange={(value) => patch(row.key, { contractId: value ? Number(value) : null })}
        />
      ),
    },
    {
      key: "description",
      title: t("saleService.content"),
      width: 200,
      render: (_, row) => (
        <Input
          maxLength={500}
          value={row.description}
          placeholder={t("saleServices.descriptionHint")}
          onChange={(event) => patch(row.key, { description: event.target.value })}
        />
      ),
    },
    {
      key: "quantity",
      title: t("saleService.quantity"),
      width: 85,
      render: (_, row) => (
        <InputNumber className="w-full!" min={0} value={row.quantity} onChange={(value) => patch(row.key, { quantity: Number(value ?? 0) })} />
      ),
    },
    {
      key: "price",
      title: t(!isVatPayer ? "saleService.price" : priceIncludesVat ? "saleService.priceWithVat" : "saleService.priceNet"),
      width: 135,
      render: (_, row) => (
        <InputNumber
          className="w-full!"
          min={0}
          value={row.unitPrice}
          formatter={typedMoney}
          parser={parseMoney}
          onChange={(value) => patch(row.key, { unitPrice: Number(value ?? 0) })}
        />
      ),
    },
    ...(isVatPayer
      ? ([
          { dataIndex: "amount", title: t("saleService.amount"), width: 120, align: "right", render: money },
          { dataIndex: "vat", title: t("saleService.vat"), width: 110, align: "right", render: money },
        ] as TableColumnsType<Line>)
      : []),
    { dataIndex: "total", title: t("saleService.total"), width: 130, align: "right", render: (value: number) => <b>{money(value)}</b> },
    {
      key: "actions",
      width: 45,
      render: (_, row) => (
        <Button
          type="text"
          danger
          aria-label={t("saleService.removeRow")}
          icon={<Trash2 className="size-4" />}
          disabled={rows.length === 1}
          onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
        />
      ),
    },
  ];

  const account = { label: "", marginBottom: "mb-2", search: true } as const;
  return (
    <div className="flex flex-col gap-3">
      <Card className="border border-border p-3">
        <Form layout="vertical" component="div">
          <Row gutter={[12, 0]}>
            <Col xs={12} lg={4}>
              <Form.Item label={t("saleService.date")} className="mb-2" required>
                <DatePicker className="w-full" format="DD.MM.YYYY" allowClear={false} value={docDate} onChange={(value) => value && setDocDate(value)} />
              </Form.Item>
            </Col>
            <Col xs={24} lg={8}>
              <Form.Item label={t("saleService.service")} className="mb-2" required>
                <OpenRecordArea path={selectListEndpoints.productsSelectList} id={productId}>
                  <Select
                    className="w-full"
                    showSearch
                    filterOption={filterByLabel}
                    loading={loading}
                    value={productId ?? undefined}
                    placeholder={t("saleServices.choose")}
                    options={services.map((service) => ({ value: service.id, label: service.name }))}
                    onChange={(value: number) => {
                      setProductId(value);
                      setChosenRate(null);
                    }}
                  />
                </OpenRecordArea>
              </Form.Item>
            </Col>
            {isVatPayer && (
              <Col xs={12} lg={4}>
                <Form.Item label={t("saleService.vatRate")} className="mb-2" required>
                  <Select
                    className="w-full"
                    value={vatRateId ?? undefined}
                    options={vatRates.map((rate) => ({ value: rate.id, label: rate.name }))}
                    onChange={(value: number) => setChosenRate(value)}
                  />
                  {benefit && benefit.vatRateId === vatRateId && <VatBenefitTag benefit={benefit} />}
                </Form.Item>
              </Col>
            )}
            {isVatPayer && (
              <Col xs={12} lg={4}>
                <Form.Item label={t("saleService.priceIncludesVat")} className="mb-2">
                  <Switch checked={priceIncludesVat} onChange={setPriceIncludesVat} />
                </Form.Item>
              </Col>
            )}
            <Col xs={12} lg={4}>
              <SelectCustom
                label="app.fields.currency"
                path={selectListEndpoints.currenciesSelectList}
                value={currencyId}
                marginBottom="mb-2"
                onChange={(value) => setCurrencyId(Number(value) || uzs)}
              />
            </Col>
            <Col xs={12} lg={4}>
              <DocumentAccountSelect
                {...account}
                label={t("sale.fields.customerAccount")}
                documentTypeId={saleDocumentTypeId}
                documentRoleCode={saleDocumentAccountRoleCodes.customerSettlement}
                value={customerAccountId}
                getFirst
                onChange={(value) => setCustomerAccountId(value ? Number(value) : null)}
              />
            </Col>
            <Col xs={12} lg={4}>
              <DocumentAccountSelect
                {...account}
                label={t("sale.fields.incomeAccount")}
                documentTypeId={saleServiceDocumentTypeId}
                documentRoleCode={saleDocumentAccountRoleCodes.income}
                allowUserSelection
                clearable
                placeholder={t("saleServices.accountAuto")}
                value={incomeAccountId}
                onChange={(value) => setIncomeAccountId(value ? Number(value) : null)}
              />
            </Col>
            {isVatPayer && (
              <Col xs={12} lg={4}>
                <DocumentAccountSelect
                  {...account}
                  label={t("sale.fields.vatAccount")}
                  documentTypeId={saleDocumentTypeId}
                  documentRoleCode={saleDocumentAccountRoleCodes.vat}
                  value={vatAccountId}
                  getFirst
                  onChange={(value) => setVatAccountId(value ? Number(value) : null)}
                />
              </Col>
            )}
            <Col xs={24} lg={12}>
              <Form.Item label={t("saleService.comment")} className="mb-2">
                <Input maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card className="overflow-hidden border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-2">
          <Space wrap>
            <Button icon={<Plus className="size-4" />} onClick={() => setRows((current) => [...current, emptyRow()])}>
              {t("saleService.addRow")}
            </Button>
            <Tooltip title={t("saleService.sameRowHint")}>
              <Button icon={<Copy className="size-4" />} onClick={() => setRows((current) => [...current, emptyRow(current.at(-1))])}>
                {t("saleService.sameRow")}
              </Button>
            </Tooltip>
            {!source && earlier.length > 0 && (
              <Tooltip title={t("saleService.copyLastHint", { number: earlier[0].docNumber, date: dayjs(earlier[0].docDate).format("DD.MM.YYYY") })}>
                <Button
                  icon={<History className="size-4" />}
                  onClick={() => navigate(`${saleServicePath}/new?copy=${earlier[0].id}`, { replace: true })}
                >
                  {t("saleService.copyLast")}
                </Button>
              </Tooltip>
            )}
          </Space>
          <Space wrap>
            <Button icon={<Save className="size-4" />} disabled={create.isPending} onClick={() => save(false)}>
              {t("saleService.save")}
            </Button>
            {canPost && (
              <Button type="primary" icon={<Check className="size-4" />} loading={create.isPending} onClick={() => save(true)}>
                {t("saleService.saveAndPost")}
              </Button>
            )}
          </Space>
        </div>
        <ConfigProvider theme={compactTable}>
          <Table<Line>
            rowKey="key"
            columns={columns}
            dataSource={computed}
            pagination={false}
            tableLayout="fixed"
            scroll={{ x: isVatPayer ? 1295 : 1065 }}
            footer={() => (
              <div className="text-right">
                {t("saleService.counterparties")}: <b>{rows.length}</b> ·{" "}
                {isVatPayer && (
                  <>
                    {t("saleService.amount")}: <b>{money(sum("amount"))}</b> · {t("saleService.vat")}: <b>{money(sum("vat"))}</b> ·{" "}
                  </>
                )}
                {t("saleService.total")}: <b>{money(sum("total"))}</b>
              </div>
            )}
          />
        </ConfigProvider>
      </Card>
    </div>
  );
}
