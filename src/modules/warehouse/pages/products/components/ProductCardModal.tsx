import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Descriptions, Empty, Form, Modal, Spin, Table, Tabs, Tag } from "antd";
import { useFormik } from "formik";
import toast from "react-hot-toast";
import dayjs from "dayjs";

import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import { numberSpacing } from "@/utils/utils";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { filterIds } from "@/shared/constants/selectLists";
import { accountLabel, resolveProductAccounts, useProductKinds } from "@/shared/productAccounts";
import { NO_VAT_RATE_ID } from "../types/form";
import { productKeys } from "../constants/queryKeys";
import { warehousePermissions } from "../../warehouse/constants/permissions";
import { productPermissions } from "../constants/permissions";
import { productItemSchema } from "../types/schema";
import type { ProductRecord } from "../types/type";
import ProductFields from "./ProductFields";
import ProductHistoryTab from "./ProductHistoryTab";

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
  /** None — a new product is entered. */
  id?: number | null;
  onClose: () => void;
  /** A new one: a service rather than goods. */
  newService?: boolean;
  onCreated?: (id: number) => void;
}

const newProduct = (isService: boolean): ProductRecord => ({
  id: 0,
  name: "",
  productGroupId: null,
  unitId: null,
  isPieceTracked: !isService,
  isService,
  isSold: true,
  isPurchased: true,
  stateId: 1,
});

/**
 * The product's card, opened in place from a document line or a field (1C: the «Номенклатура» element
 * with «Классификация», «По умолчанию», «Цены», «Счета учета»): its own fields, edited and saved
 * here, the prices of every price type on today's date, the stock by warehouse at cost, every
 * document that moved it, and the accounts its kind posts to.
 */
export default function ProductCardModal({
  open,
  id: recordId,
  onClose,
  newService = false,
  onCreated,
}: ProductCardModalProps) {
  const id = recordId ?? 0;
  const isNew = id === 0;
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = useAppSelector((state) => state.auth?.user?.user?.permissions) ?? [];
  const canEdit = permissions.includes(isNew ? productPermissions.create : productPermissions.update);
  const { data: kinds = [] } = useProductKinds();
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
    initialValues: newProduct(newService),
    validationSchema: productItemSchema(),
    onSubmit: async (form) => {
      // an emptied field is no value, not an empty one (the server checks a code's length)
      const values: ProductRecord = {
        ...form,
        mxik: form.mxik?.trim() || null,
        barcode: form.barcode?.trim() || null,
        article: form.article?.trim() || null,
        minStock: Number(form.minStock) || null,
        // as in 1C, the benefit is for a product sold without VAT
        vatBenefitCodeId: form.defaultVatRateId === NO_VAT_RATE_ID ? (form.vatBenefitCodeId ?? null) : null,
      };
      if (!values.isSold && !values.isPurchased) {
        toast.error(t("products.validation.soldOrPurchased"));
        return;
      }
      setSaving(true);
      try {
        const createdId = isNew
          ? await $axiosPrivate.post<number>("products", values).then((res) => res.data)
          : null;
        if (!isNew) await $axiosPrivate.put(`products/${id}`, values);
        toast.success(t("productCard.saved"));
        formik.resetForm({ values });
        void queryClient.invalidateQueries({ queryKey: productKeys.all });
        void queryClient.invalidateQueries({ queryKey: ["product-groups"] });
        if (createdId) {
          onCreated?.(createdId);
          onClose();
        } else {
          await queryClient.invalidateQueries({ queryKey: productQueryKey(id) });
        }
      } catch (error) {
        errorHandlers(error);
      } finally {
        setSaving(false);
      }
    },
  });

  useEffect(() => {
    // read again while something is being typed (the group was renamed from its field): that stays
    if (product && !formik.dirty) formik.resetForm({ values: { ...product } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const isService = formik.values.isService;
  const kind = kinds.find((item) => item.id === (formik.values.productKindId ?? (isService ? SERVICE_KIND_ID : GOODS_KIND_ID)));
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
      <ProductFields formik={formik} isService={isService} isNew={isNew} />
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
          // the warehouse's own page: what it holds
          render: (value: string, row) =>
            permissions.includes(warehousePermissions.products) ? (
              <Link
                to={`/main/warehouses/warehouse?${filterIds.warehouse}=${row.warehouseId}`}
                onClick={close}
                className="text-blue-600 hover:underline"
              >
                {value}
              </Link>
            ) : (
              value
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
    ...(permissions.includes(productPermissions.view)
      ? [{ key: "history", label: t("productCard.tabs.history"), children: <ProductHistoryTab productId={id} onLeave={close} /> }]
      : []),
    { key: "accounts", label: t("productCard.tabs.accounts"), children: accounts },
  ].map((item) => ({ ...item, children: <div className="min-h-[420px] overflow-x-hidden">{item.children}</div> }));

  return (
    <Modal
      open={open}
      width={1040}
      footer={null}
      maskClosable={false}
      onCancel={close}
      title={isNew ? t(newService ? "products.modal.createService" : "products.modal.createProduct") : product ? `${t("productCard.title")}: ${product.name}${product.code ? ` (${product.code})` : ""}` : t("productCard.title")}
      destroyOnHidden
    >
      {isNew ? (
        general
      ) : productQuery.isLoading || !product ? (
        <div className="flex justify-center p-10">
          <Spin />
        </div>
      ) : (
        <Tabs items={items} />
      )}
    </Modal>
  );
}
