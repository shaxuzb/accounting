import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Col, Descriptions, Empty, Form, Modal, Row, Select, Spin, Switch, Table, Tabs, Tag } from "antd";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import dayjs from "dayjs";

import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { numberSpacing } from "@/utils/utils";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import InputText from "@/components/fields/InputText";
import SelectCustom from "@/components/fields/SelectCustom";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import MxikField from "@/shared/mxik/MxikField";
import { mxikProductPatch, useMxikUnits, type MxikItem } from "@/shared/mxik/mxik";
import { accountLabel, resolveProductAccounts, useProductKinds } from "@/shared/productAccounts";
import TaxBenefitCodeSelect from "@/shared/taxBenefits/TaxBenefitCodeSelect";
import { NO_VAT_RATE_ID } from "../types/form";
import { productPermissions } from "../constants/permissions";

/** GET/PUT api/products/{id}: one product of a group, edited on its own. */
interface ProductRecord {
  id: number;
  productGroupId?: number | null;
  productGroupName?: string | null;
  unitId: number | null;
  unitName?: string;
  code?: string | null;
  sku?: string | null;
  article?: string | null;
  barcode?: string | null;
  name: string;
  description?: string | null;
  isPieceTracked: boolean;
  isService: boolean;
  productKindId?: number | null;
  isSold: boolean;
  isPurchased: boolean;
  mxik?: string | null;
  packageCode?: string | null;
  packageName?: string | null;
  defaultVatRateId?: number | null;
  vatBenefitCodeId?: number | null;
  minStock?: number | null;
  stateId: number;
}

interface WarehouseStock {
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  amount: number;
}

interface PriceType {
  id: number;
  name: string;
  currencyCode?: string | null;
  priceIncludesVat: boolean;
  isDefault: boolean;
}

interface PriceRow {
  productId: number;
  price: number;
  priceIncludesVat: boolean;
  setDate: string;
}

// inv_product_kind: goods and services, the kinds a product saved without one is read as
const GOODS_KIND_ID = 1;
const SERVICE_KIND_ID = 7;

const productQueryKey = (id: number) => ["product-card", id] as const;

interface ProductCardModalProps {
  open: boolean;
  id: number;
  onClose: () => void;
}

/**
 * The product's card, opened in place from a document line or a field (1C: the «Номенклатура» element
 * with «Классификация», «По умолчанию», «Цены», «Счета учета»): its own fields, edited and saved
 * here, the prices of every price type on today's date, the stock by warehouse at cost, and the
 * accounts its kind posts to.
 */
export default function ProductCardModal({ open, id, onClose }: ProductCardModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = useAppSelector((state) => state.auth?.user?.user?.permissions) ?? [];
  const canEdit = permissions.includes(productPermissions.update);
  const { data: kinds = [], isLoading: kindsLoading } = useProductKinds();
  const { data: mxikUnits = [] } = useMxikUnits();
  const [saving, setSaving] = useState(false);

  const productQuery = useQuery({
    queryKey: productQueryKey(id),
    queryFn: () => $axiosPrivate.get<ProductRecord>(`products/${id}`).then((res) => res.data),
    enabled: open && id > 0,
  });
  const product = productQuery.data;

  const stockQuery = useQuery({
    queryKey: ["product-card", id, "stock"],
    queryFn: () => $axiosPrivate.get<WarehouseStock[]>(`products/${id}/stock`).then((res) => res.data),
    enabled: open && id > 0 && product?.isService === false,
  });

  const today = dayjs().format("YYYY-MM-DD");
  const pricesQuery = useQuery({
    queryKey: ["product-card", id, "prices", today],
    queryFn: async () => {
      const types = (await $axiosPrivate.get<PriceType[]>("price-types").then((res) => res.data)) ?? [];
      const rows = await Promise.all(
        types.map(async (type) => {
          const prices = await $axiosPrivate
            .get<PriceRow[]>(`price-types/${type.id}/prices`, { params: { date: today } })
            .then((res) => res.data ?? []);
          return { type, price: prices.find((row) => row.productId === id) ?? null };
        }),
      );
      return rows;
    },
    enabled: open && id > 0,
  });

  // the accounts the product's lines take (1C «Счета учета»: its own, its group's or its kind's);
  // empty: the document settings' accounts
  const accountsQuery = useQuery({
    queryKey: ["product-card", id, "accounts"],
    queryFn: async () => (await resolveProductAccounts(queryClient, [id])).get(id) ?? null,
    enabled: open && id > 0,
  });
  const resolved = accountsQuery.data;

  const formik = useFormik<ProductRecord>({
    initialValues: {
      id,
      name: "",
      unitId: null,
      isPieceTracked: false,
      isService: false,
      isSold: true,
      isPurchased: true,
      stateId: 1,
    },
    onSubmit: async (values) => {
      if (!values.isSold && !values.isPurchased) {
        toast.error(t("products.validation.soldOrPurchased"));
        return;
      }
      setSaving(true);
      try {
        await $axiosPrivate.put(`products/${id}`, values);
        toast.success(t("productCard.saved"));
        formik.resetForm({ values });
        await queryClient.invalidateQueries({ queryKey: productQueryKey(id) });
      } catch (error) {
        errorHandlers(error);
      } finally {
        setSaving(false);
      }
    },
  });

  useEffect(() => {
    if (product) formik.resetForm({ values: { ...product } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const isService = formik.values.isService;
  const kind = kinds.find((item) => item.id === (formik.values.productKindId ?? (isService ? SERVICE_KIND_ID : GOODS_KIND_ID)));
  const kindOptions = kinds
    .filter((item) => item.isService === isService)
    .map((item) => ({ value: item.id, label: item.name }));

  const applyMxik = (item: MxikItem) =>
    void formik.setValues((current) => ({ ...current, ...mxikProductPatch(item, current, mxikUnits) }));

  const close = () => {
    if (!formik.dirty) {
      onClose();
      return;
    }
    Modal.confirm({
      title: t("counterpartyCard.unsavedTitle"),
      content: t("counterpartyCard.unsavedText"),
      okText: t("counterpartyCard.closeWithoutSaving"),
      cancelText: t("common.cancel"),
      okButtonProps: { danger: true },
      onOk: onClose,
    });
  };

  const stockTotal = useMemo(
    () =>
      (stockQuery.data ?? []).reduce(
        (sum, row) => ({ quantity: sum.quantity + row.quantity, amount: sum.amount + row.amount }),
        { quantity: 0, amount: 0 },
      ),
    [stockQuery.data],
  );

  const general = (
    <Form layout="vertical" onFinish={() => formik.handleSubmit()} disabled={!canEdit}>
      <Row gutter={12}>
        <Col span={24} md={12}>
          <InputText label="products.fields.name" formik={formik} fieldName="name" />
        </Col>
        <Col span={24} md={12}>
          <SelectCustom
            label="productCard.group"
            path={selectListEndpoints.productGroupsSelectList}
            formik={formik}
            fieldName="productGroupId"
            getFieldName="productGroupName"
            search
          />
        </Col>
        <Col span={24} md={12}>
          <MxikField label="products.fields.mxik" formik={formik} onResolved={applyMxik} />
        </Col>
        <Col span={24} md={6}>
          <InputText label="products.fields.packageCode" formik={formik} fieldName="packageCode" />
        </Col>
        <Col span={24} md={6}>
          <InputText label="products.fields.packageName" formik={formik} fieldName="packageName" />
        </Col>
        <Col span={24} md={12}>
          <SelectCustom
            label="products.fields.unit"
            path={selectListEndpoints.unitsSelectList} createWith="unit"
            formik={formik}
            fieldName="unitId"
            getFieldName="unitName"
          />
        </Col>
        <Col span={24} md={12}>
          <Form.Item label={t("products.fields.productKind")} tooltip={t("products.fields.productKindHint")}>
            <Select
              loading={kindsLoading}
              value={formik.values.productKindId ?? (isService ? SERVICE_KIND_ID : GOODS_KIND_ID)}
              onChange={(value: number) => formik.setFieldValue("productKindId", value)}
              options={kindOptions}
            />
          </Form.Item>
        </Col>
        <Col span={24} md={12}>
          <SelectCustom
            label="products.fields.defaultVatRate"
            path={selectListEndpoints.vatRatesSelectList}
            formik={formik}
            fieldName="defaultVatRateId"
            search
            clearable
          />
        </Col>
        {formik.values.defaultVatRateId === NO_VAT_RATE_ID && (
          <Col span={24} md={12}>
            <Form.Item label={t("taxBenefitCodes.productField")} tooltip={t("taxBenefitCodes.productHint")}>
              <TaxBenefitCodeSelect
                value={formik.values.vatBenefitCodeId ?? null}
                onChange={(value) => formik.setFieldValue("vatBenefitCodeId", value)}
              />
            </Form.Item>
          </Col>
        )}
        <Col span={24}>
          <InputText label="products.fields.description" formik={formik} fieldName="description" />
        </Col>
        <Col span={24} md={12}>
          <div className="mb-3 flex flex-wrap gap-2">
            <Button
              type={formik.values.isSold ? "primary" : "default"}
              onClick={() => formik.setFieldValue("isSold", !formik.values.isSold)}
            >
              {formik.values.isSold ? t("products.fields.sold") : t("products.fields.notSold")}
            </Button>
            <Button
              type={formik.values.isPurchased ? "primary" : "default"}
              onClick={() => formik.setFieldValue("isPurchased", !formik.values.isPurchased)}
            >
              {formik.values.isPurchased ? t("products.fields.purchased") : t("products.fields.notPurchased")}
            </Button>
          </div>
        </Col>
        {!isService && (
          <Col span={24} md={12}>
            <Form.Item label={t("products.fields.pieceTracked")}>
              <Switch
                checked={Boolean(formik.values.isPieceTracked)}
                onChange={(checked) => formik.setFieldValue("isPieceTracked", checked)}
              />
            </Form.Item>
          </Col>
        )}
        <Col span={24} md={12}>
          <SelectCustom
            label="products.fields.status"
            path={selectListEndpoints.statesSelectList}
            formik={formik}
            fieldName="stateId"
          />
        </Col>
      </Row>
      {canEdit && (
        <div className="flex justify-end">
          <Button type="primary" htmlType="submit" loading={saving} disabled={!formik.dirty}>
            {t("common.save")}
          </Button>
        </div>
      )}
    </Form>
  );

  const prices = (
    <Table
      size="small"
      rowKey={(row) => row.type.id}
      loading={pricesQuery.isLoading}
      pagination={false}
      dataSource={pricesQuery.data ?? []}
      locale={{ emptyText: <Empty description={t("productCard.noPriceTypes")} /> }}
      columns={[
        {
          title: t("productCard.priceType"),
          render: (_, row) => (
            <span>
              {row.type.name} {row.type.isDefault && <Tag color="blue">{t("productCard.default")}</Tag>}
            </span>
          ),
        },
        {
          title: t("productCard.price"),
          align: "right",
          render: (_, row) =>
            row.price ? `${numberSpacing(row.price.price, undefined, true)} ${row.type.currencyCode ?? ""}` : "—",
        },
        {
          title: t("productCard.withVat"),
          render: (_, row) => (row.price ? (row.price.priceIncludesVat ? t("productCard.yes") : t("productCard.no")) : "—"),
        },
        {
          title: t("productCard.setDate"),
          render: (_, row) => (row.price?.setDate ? dayjs(row.price.setDate).format("DD.MM.YYYY") : "—"),
        },
      ]}
    />
  );

  const stock = (
    <Table
      size="small"
      rowKey="warehouseId"
      loading={stockQuery.isLoading}
      pagination={false}
      dataSource={stockQuery.data ?? []}
      locale={{ emptyText: <Empty description={t("productCard.noStock")} /> }}
      columns={[
        {
          title: t("counterpartyCard.warehouse"),
          dataIndex: "warehouseName",
          render: (value: string, row) => (
            <OpenRecordLink path={selectListEndpoints.warehousesSelectList} id={row.warehouseId}>
              {value}
            </OpenRecordLink>
          ),
        },
        {
          title: t("productCard.quantity"),
          align: "right",
          render: (_, row) => `${numberSpacing(row.quantity)} ${product?.unitName ?? ""}`,
        },
        { title: t("productCard.amount"), align: "right", render: (_, row) => numberSpacing(row.amount, undefined, true) },
      ]}
      summary={() =>
        (stockQuery.data?.length ?? 0) > 1 ? (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0}>
              <b>{t("productCard.total")}</b>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={1} align="right">
              <b>
                {numberSpacing(stockTotal.quantity)} {product?.unitName ?? ""}
              </b>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={2} align="right">
              <b>{numberSpacing(stockTotal.amount, undefined, true)}</b>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        ) : null
      }
    />
  );

  const accounts = (
    <Descriptions bordered size="small" column={1}>
      <Descriptions.Item label={t("products.fields.productKind")}>{kind?.name ?? "—"}</Descriptions.Item>
      {!isService && (
        <Descriptions.Item label={t("productCard.stockAccount")}>
          {accountLabel(resolved?.stockAccount ?? kind?.stockAccount) || kind?.stockAccountNumber || t("productCard.fromSettings")}
        </Descriptions.Item>
      )}
      <Descriptions.Item label={t("productCard.incomeAccount")}>
        {accountLabel(resolved?.incomeAccount ?? kind?.incomeAccount) || kind?.incomeAccountNumber || t("productCard.fromSettings")}
      </Descriptions.Item>
      <Descriptions.Item label={t("productCard.costAccount")}>
        {accountLabel(resolved?.costAccount ?? kind?.costAccount) || kind?.costAccountNumber || t("productCard.fromSettings")}
      </Descriptions.Item>
    </Descriptions>
  );

  const items = [
    { key: "general", label: t("productCard.tabs.general"), children: general },
    { key: "prices", label: t("productCard.tabs.prices"), children: prices },
    ...(isService ? [] : [{ key: "stock", label: t("productCard.tabs.stock"), children: stock }]),
    { key: "accounts", label: t("productCard.tabs.accounts"), children: accounts },
  ].map((item) => ({ ...item, children: <div className="min-h-[420px] overflow-x-hidden">{item.children}</div> }));

  return (
    <Modal
      open={open}
      width={860}
      footer={null}
      maskClosable={false}
      onCancel={close}
      title={product ? `${t("productCard.title")}: ${product.name}${product.code ? ` (${product.code})` : ""}` : t("productCard.title")}
      destroyOnHidden
    >
      {productQuery.isLoading || !product ? (
        <div className="flex justify-center p-10">
          <Spin />
        </div>
      ) : (
        <Tabs items={items} />
      )}
    </Modal>
  );
}
