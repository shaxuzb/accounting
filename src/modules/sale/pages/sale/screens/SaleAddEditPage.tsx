import { Alert, App, Form, Spin } from "antd";
import dayjs from "dayjs";
import { useFormik } from "formik";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { useSaleInvoice } from "@/modules/saleInvoice/api";
import { usePriceTypePrices } from "@/modules/priceType/api";
import toast from "react-hot-toast";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useAppSelector } from "@/store/hooks";
import { formatDate } from "@/utils/helpers";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { useGetNowSaleCondition } from "@/modules/settings/pages/saleCondition/hooks";
import { useVatPayer } from "@/shared/hooks/useVatPayer";
import { useInventoryValuation } from "@/shared/hooks/useInventoryValuation";
import { COSTING_METHOD } from "../utils/salePricingDetails";
import { SaleDocumentFormFields, SaleProductSelection } from "../components";
import SaleExtraFields from "../components/SaleExtraFields";
import SaleServiceLines from "../components/SaleServiceLines";
import { useVatBenefitLines } from "../hooks/useVatBenefitLines";
import {
  newServiceLine,
  savedServiceLines,
  serviceLinesError,
  serviceTotals,
  serviceToSaleLine,
  useSaleServiceOptions,
  type SaleServiceLine,
} from "../utils/serviceLines";
import { useCreateSale, useGetDetailSale, useUpdateSale } from "../hooks";
import type {
  SaleDocCreateForm,
  SaleDocForm,
  SaleProcessingMode,
  SaleDocUpdateForm,
} from "../types/form";
import { ValidationError } from "yup";
import { saleDocLinesSchema, saleDocSchema } from "../types/schema";
import type { SaleDoc, SaleDocProduct, SaleDocTable, SaleSelectedProduct } from "../types/type";
import {
  clearSaleDraft,
  getSaleDraft,
  getSaleConditionDraftKey,
  saveSaleDraft,
} from "../utils/saleDraft";
import {
  getIncompleteSaleMarkingLines,
  getSaleMarkingCount,
  toSaleCreatePayload,
  toSaleUpdatePayload,
} from "../utils/saleCreatePayload";
// import { getSaleCostingValidationError } from "../utils/saleCostingValidation";
import { useTranslation } from "react-i18next";

const toPositiveNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
};

const createDefaultValues = (): SaleDocForm => ({
  docDate: dayjs().format(formatDate),
  exchangeRate: 0,
  counterpartyId: null,
  contractId: null,
  advanceOffsetMode: 1,
  advanceDocumentId: null,
  warehouseId: null,
  currencyId: 1,
  customerAccountId: null,
  vatAccountId: null,
  comment: "",
  stateId: 1,
});

/**
 * The form's prices are net of VAT: a document whose prices contain it gives each line's net amount per
 * unit instead, otherwise VAT would be put on it a second time.
 */
const withNetPrices = <T extends { quantity: number; amount?: number; unitPrice?: number }>(
  lines: T[],
  priceIncludesVat?: boolean,
): T[] =>
  priceIncludesVat
    ? lines.map((line) => (line.quantity > 0 && line.amount ? { ...line, unitPrice: line.amount / line.quantity } : line))
    : lines;

/** The goods lines of a saved sale as the form edits them. */
const toSelectedProducts = (document?: SaleDoc): SaleSelectedProduct[] => {
  const products = withNetPrices(document?.products ?? [], document?.priceIncludesVat).filter((product) => !product.isService);
  if (products.length) {
    return products.map((product) => ({
      id: product.id,
      rowKey: `saved-product-${product.id}`,
      productId: product.productId,
      productName: product.productName,
      quantity: product.quantity,
      availableQuantity: product.quantity,
      costPrice: product.costPrice || product.unitPrice || product.amount || 0,
      unitId: product.unitId ?? 0,
      unitPrice: product.unitPrice || product.amount || 0,
      unitName: product.unitName,
      vatRateId: product.vatRateId,
      inventoryAccountId: product.inventoryAccountId ?? null,
      incomeAccountId: product.incomeAccountId ?? null,
      costAccountId: product.costAccountId ?? null,
      inventoryAccountName: product.inventoryAccountName,
      incomeAccountName: product.incomeAccountName,
      costAccountName: product.costAccountName,
    }));
  }

  return withNetPrices(document?.lines ?? [], document?.priceIncludesVat).filter((line) => !line.isService).map((line) => ({
    id: line.id,
    rowKey: `saved-line-${line.id}`,
    productId: line.productId,
    productName: line.productName,
    quantity: line.quantity,
    availableQuantity: line.quantity,
    costPrice: line.costPrice || 0,
    unitId: line.unitId ?? 0,
    // amount is the line's net total; the price of one unit is unitPrice
    unitPrice:
      line.unitPrice ||
      line.price ||
      (line.quantity ? (line.amount || 0) / line.quantity : 0),
    unitName: line.unitName,
    vatRateId: line.vatRateId,
    inventoryAccountId: line.inventoryAccountId ?? null,
    incomeAccountId: line.incomeAccountId ?? null,
    costAccountId: line.costAccountId ?? null,
    inventoryAccountName: line.inventoryAccountName,
    incomeAccountName: line.incomeAccountName,
    costAccountName: line.costAccountName,
  }));
};

export default function SaleAddEditPage() {
  // Taken once when the form opens; the factory reads the clock.
  const [openedDefaults] = useState(createDefaultValues);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const isEdit = Boolean(id);
  // «Sotuv yaratish» from an invoice for payment (1C «Реализация на основании счета»)
  const [searchParams] = useSearchParams();
  const invoiceId = isEdit ? null : Number(searchParams.get("invoice")) || null;
  const { data: invoice } = useSaleInvoice(invoiceId);
  // 1C «Скопировать»: a new sale with another one's header and lines
  const copyId = isEdit ? "" : (searchParams.get("copy") ?? "");
  const { data: copied } = useGetDetailSale(copyId);
  const organizationId = useAppSelector((state) => state.organization.id);
  const [initialDraft] = useState(() =>
    isEdit ? null : getSaleDraft(organizationId),
  );
  const [selectedProducts, setSelectedProducts] = useState<
    SaleSelectedProduct[] | null
  >(() => initialDraft?.products ?? null);
  const [isDraftSynced, setIsDraftSynced] = useState(isEdit);
  // Codes are scanned while selling unless the seller turns it off; the storekeeper
  // then scans them at assembly instead.
  const [processingMode, setProcessingMode] = useState<SaleProcessingMode>(
    () => initialDraft?.processingMode ?? 2,
  );
  const { modal } = App.useApp();

  const { data: document, isLoading: isDocumentLoading } =
    useGetDetailSale(id);
  const {
    data: saleCondition,
    isError: isSaleConditionError,
    isLoading: isSaleConditionLoading,
    isSuccess: isSaleConditionSuccess,
  } = useGetNowSaleCondition(true);
  const createSale = useCreateSale();
  const updateSale = useUpdateSale();

  const savedProducts = useMemo(() => toSelectedProducts(document), [document]);

  const products = useMemo(
    () => selectedProducts ?? (isEdit ? savedProducts : []),
    [isEdit, savedProducts, selectedProducts],
  );
  // services sold with the goods (1C «Услуги» of «Реализация»): no stock, income 9030
  const [selectedServices, setSelectedServices] = useState<SaleServiceLine[] | null>(
    () => initialDraft?.services ?? null,
  );
  const savedServices = useMemo(
    () => (document ? savedServiceLines(withNetPrices<SaleDocProduct | SaleDocTable>(document.products?.length ? document.products : (document.lines ?? []), document.priceIncludesVat)) : []),
    [document],
  );
  const services = selectedServices ?? savedServices;
  const { vatRates: serviceVatRates } = useSaleServiceOptions();
  const vatPayerFlag = useVatPayer().isVatPayer;
  const serviceLines = services.map((line) => serviceToSaleLine(line, serviceVatRates, vatPayerFlag));
  const vatPayer = useVatPayer();
  // the server writes stock off by the accounting policy (FIFO or the average), so the
  // cost and margin previews follow it whatever an old sale condition still says
  const valuation = useInventoryValuation();
  const baseSaleCondition = {
    ...(saleCondition ?? {
      id: 0,
      vatRateId: products[0]?.vatRateId ?? 0,
      startDate: "",
      endDate: null,
    }),
    costingMethodId: valuation.isAverage ? COSTING_METHOD.AVERAGE : COSTING_METHOD.FIFO,
  };
  // a non-payer sells «QQSsiz» (1C «Без НДС»): new lines take that rate
  const activeSaleCondition =
    !vatPayer.isVatPayer && vatPayer.noVatRateId
      ? { ...baseSaleCondition, vatRateId: vatPayer.noVatRateId }
      : baseSaleCondition;

  const [refillToken, setRefillToken] = useState(0);
  const formik = useFormik<SaleDocForm>({
    initialValues: document
      ? {
          docDate: document.docDate,
          exchangeRate: document.exchangeRate ?? 0,
          counterpartyId: document.counterpartyId,
          contractId: document.contractId ?? null,
          priceTypeId: document.priceTypeId ?? null,
          buyerEmpowermentNumber: document.buyerEmpowermentNumber ?? "",
          buyerEmpowermentDate: document.buyerEmpowermentDate ?? null,
          buyerAgentName: document.buyerAgentName ?? "",
          buyerAgentPinfl: document.buyerAgentPinfl ?? "",
          exportDeclarationNumber: document.exportDeclarationNumber ?? "",
          exportDeclarationDate: document.exportDeclarationDate ?? null,
          facturaNumber: document.facturaNumber ?? "",
          facturaDate: document.facturaDate ?? null,
          consignorId: document.consignorId ?? null,
          consigneeId: document.consigneeId ?? null,
          deliveryAddress: document.deliveryAddress ?? "",
          orgBankAccountId: document.orgBankAccountId ?? null,
          lotNumber: document.lotNumber ?? "",
          responsibleName: document.responsibleName ?? null,
          advanceOffsetMode: document.advanceOffsetMode ?? 1,
          advanceDocumentId: document.advanceDocumentId ?? null,
          warehouseId: document.warehouseId,
          currencyId: document.currencyId,
          customerAccountId: document.customerAccountId ?? null,
          vatAccountId: document.vatAccountId ?? null,
          comment: document.comment ?? "",
          stateId: document.stateId,
        }
      : initialDraft?.form ?? openedDefaults,
    enableReinitialize: true,
    validationSchema: saleDocSchema(t, isEdit, vatPayer.isVatPayer),
    onSubmit: async (values) => {
      const serviceError = serviceLinesError(services);
      if (serviceError) {
        toast.error(t(serviceError));
        return;
      }
      try {
        // a sale of services only has no goods to validate
        if (products.length > 0 || services.length === 0)
          await saleDocLinesSchema(t, isEdit).validate(products, {
            abortEarly: false,
          });
      } catch (error) {
        if (error instanceof ValidationError) {
          toast.error(error.errors[0] || t("sale.messages.checkProductData"));
        } else {
          toast.error(t("sale.messages.checkProductData"));
        }
        return;
      }

      // Turli partiyalarning tannarxi har xil bo'lishiga vaqtincha ruxsat berildi.
      // const costingValidationError = getSaleCostingValidationError({
      //   costingMethodId: activeSaleCondition.costingMethodId,
      //   products,
      // }, t);
      // if (costingValidationError) {
      //   toast.error(costingValidationError);
      //   return;
      // }

      const validProducts = products;
      const allLines = [...products, ...serviceLines];

      // A marked line whose units are not all scanned or stated code-less cannot
      // leave the warehouse, so the document may only be kept as a draft: no stock
      // is reserved or moved and nothing is posted until the codes are entered.
      // services have nothing to assemble at the warehouse: sold alone they are posted at once
      const chosenMode = products.length === 0 ? 2 : processingMode;
      let mode = chosenMode;
      if (!isEdit && chosenMode === 2) {
        const incomplete = getIncompleteSaleMarkingLines(validProducts);
        if (incomplete.length) {
          const keepAsDraft = await modal.confirm({
            title: t("sale.messages.markingsIncompleteTitle"),
            content: (
              <div className="space-y-2">
                <ul className="list-disc pl-5">
                  {incomplete.map((line) => (
                    <li key={line.rowKey ?? line.productId}>
                      {line.productName}:{" "}
                      {getSaleMarkingCount(line) + (line.unmarkedQuantity ?? 0)} /{" "}
                      {Math.round(line.quantity)}
                    </li>
                  ))}
                </ul>
                <div>{t("sale.messages.markingsIncompleteDraft")}</div>
              </div>
            ),
            okText: t("sale.actions.saveAsDraft"),
            cancelText: t("common.cancel"),
          });
          if (!keepAsDraft) return;
          mode = 1;
        }
      }

      try {
        if (isEdit && document) {
          const payload: SaleDocUpdateForm = toSaleUpdatePayload(
            values,
            allLines,
          );
          await updateSale.mutateAsync({ id: document.id, payload });
        } else {
          const payload: SaleDocCreateForm = {
            ...toSaleCreatePayload(values, allLines, mode),
            saleInvoiceId: invoiceId,
          };
          await createSale.mutateAsync(payload);
          clearSaleDraft(organizationId);
          if (mode !== chosenMode) toast.success(t("sale.messages.savedAsDraft"));
        }
        navigate(isEdit && document?.statusId === 2 ? `/main/sales/sale/${document.id}` : "/main/sales/sale");
      } catch (error) {
        errorHandlers(error);
      }
    },
  });

  // 1C «Тип цен»: the type's prices on the sale's date, in its currency
  const typePricesQuery = usePriceTypePrices(
    formik.values.priceTypeId,
    formik.values.docDate ? dayjs(formik.values.docDate).format("YYYY-MM-DD") : null,
    formik.values.currencyId,
  );
  const typePrices = useMemo(
    () =>
      formik.values.priceTypeId && typePricesQuery.data && !typePricesQuery.isFetching
        ? new Map(
            typePricesQuery.data.map((item) => [
              item.productId,
              { price: item.price, priceIncludesVat: item.priceIncludesVat },
            ]),
          )
        : undefined,
    [formik.values.priceTypeId, typePricesQuery.data, typePricesQuery.isFetching],
  );
  useEffect(() => {
    if (typePricesQuery.error) errorHandlers(typePricesQuery.error);
  }, [typePricesQuery.error]);

  // the invoice's customer, contract and currency, put on the new sale once
  const invoiceApplied = useRef(false);
  useEffect(() => {
    // after the draft is settled: settling it may reset the form to the defaults
    if (!invoice || invoiceApplied.current || !isDraftSynced) return;
    invoiceApplied.current = true;
    void formik.setValues({
      ...formik.values,
      counterpartyId: invoice.counterpartyId,
      contractId: invoice.contractId ?? null,
      currencyId: invoice.currencyId,
    });
    // formik is a new object every render: applied once per loaded invoice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice, isDraftSynced]);

  const counterpartyId = useMemo(
    () => toPositiveNumber(formik.values.counterpartyId),
    [formik.values.counterpartyId],
  );

  // the organization's VAT benefits (accounting policy): their lines take the benefit's rate, locked
  const benefitProductIds = useMemo(
    () => [
      ...products.map((line) => line.productId),
      ...services.map((line) => line.productId ?? 0),
    ],
    [products, services],
  );
  const vatBenefits = useVatBenefitLines(
    formik.values.docDate ? dayjs(formik.values.docDate).format("YYYY-MM-DD") : null,
    counterpartyId,
    benefitProductIds,
    vatPayer.isVatPayer,
  );
  // the benefits come from the server after the lines are picked: a new line takes the benefit's rate once, as
  // 1C fills it from the product; the rate stays the user's to change after (a saved line is left as it is)
  const benefitFilled = useRef(new Set<string>());
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (vatBenefits.size === 0) return;
    const fill = <T extends { rowKey?: string; productId: number | null; vatRateId?: number | null }>(lines: T[]) => {
      let changed = false;
      const next = lines.map((line) => {
        const key = line.rowKey ?? "";
        const rate = line.productId ? vatBenefits.get(line.productId)?.vatRateId : undefined;
        if (rate === undefined || !key || key.startsWith("saved-") || benefitFilled.current.has(key)) return line;
        benefitFilled.current.add(key);
        if (line.vatRateId === rate) return line;
        changed = true;
        return { ...line, vatRateId: rate };
      });
      return changed ? next : null;
    };
    const nextProducts = fill(products);
    if (nextProducts) setSelectedProducts(nextProducts);
    const nextServices = fill(services);
    if (nextServices) setSelectedServices(nextServices);
  }, [vatBenefits, products, services]);
  /* eslint-enable react-hooks/set-state-in-effect */
  const warehouseId = useMemo(
    () => toPositiveNumber(formik.values.warehouseId),
    [formik.values.warehouseId],
  );
  const previousCounterpartyId = useRef<number | null>(null);
  const previousWarehouseId = useRef<number | null>(null);

  useEffect(() => {
    if (isEdit) return;
    if (
      previousCounterpartyId.current !== null &&
      previousCounterpartyId.current !== counterpartyId
    ) {
      formik.setFieldValue("contractId", null, false);
      setSelectedProducts([]);
    }

    previousCounterpartyId.current = counterpartyId;
  }, [counterpartyId, formik, isEdit]);

  // a saved sale keeps its lines when the customer changes: only the contract is theirs
  const previousEditCounterpartyId = useRef<number | null>(null);
  useEffect(() => {
    if (!isEdit) return;
    if (
      previousEditCounterpartyId.current !== null &&
      previousEditCounterpartyId.current !== counterpartyId
    )
      formik.setFieldValue("contractId", null, false);

    previousEditCounterpartyId.current = counterpartyId;
  }, [counterpartyId, formik, isEdit]);

  useEffect(() => {
    if (isEdit) return;
    if (
      previousWarehouseId.current !== null &&
      previousWarehouseId.current !== warehouseId
    ) {
      setSelectedProducts([]);
    }

    previousWarehouseId.current = warehouseId;
  }, [isEdit, setSelectedProducts, warehouseId]);

  // the copied sale's header and lines, put on the new sale once; its date, factura, power of attorney,
  // declaration, advance and codes are its own
  const copyApplied = useRef(false);
  useEffect(() => {
    if (!copied || copyApplied.current || !isDraftSynced) return;
    copyApplied.current = true;
    // the lines are the copied customer's and warehouse's: they are not cleared by the change
    previousCounterpartyId.current = copied.counterpartyId;
    previousWarehouseId.current = copied.warehouseId;
    void formik.setValues({
      ...createDefaultValues(),
      counterpartyId: copied.counterpartyId,
      contractId: copied.contractId ?? null,
      priceTypeId: copied.priceTypeId ?? null,
      warehouseId: copied.warehouseId,
      currencyId: copied.currencyId,
      consignorId: copied.consignorId ?? null,
      consigneeId: copied.consigneeId ?? null,
      deliveryAddress: copied.deliveryAddress ?? "",
      orgBankAccountId: copied.orgBankAccountId ?? null,
      lotNumber: copied.lotNumber ?? "",
      customerAccountId: copied.customerAccountId ?? null,
      vatAccountId: copied.vatAccountId ?? null,
      comment: copied.comment ?? "",
    });
    queueMicrotask(() => {
      setSelectedProducts(
        toSelectedProducts(copied).map((line, index) => ({ ...line, id: undefined, rowKey: `copy-${index}` })),
      );
      setSelectedServices(
        savedServiceLines(withNetPrices<SaleDocProduct | SaleDocTable>(copied.products?.length ? copied.products : (copied.lines ?? []), copied.priceIncludesVat)).map((line, index) => ({
          ...line,
          id: undefined,
          rowKey: `copy-service-${index}`,
        })),
      );
    });
    // formik is a new object every render: applied once per copied sale
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copied, isDraftSynced]);

  const saleConditionDraftKey = useMemo(
    () => getSaleConditionDraftKey(saleCondition),
    [saleCondition],
  );

  useEffect(() => {
    if (isEdit || !saleCondition || isDraftSynced) return;

    queueMicrotask(() => {
      if (initialDraft?.saleConditionKey !== saleConditionDraftKey) {
        clearSaleDraft(organizationId);
        setSelectedProducts([]);
        formik.resetForm({ values: createDefaultValues() });
      }

      setIsDraftSynced(true);
    });
  }, [
    formik,
    initialDraft?.saleConditionKey,
    isDraftSynced,
    isEdit,
    organizationId,
    saleCondition,
    saleConditionDraftKey,
  ]);

  const draftValue = useMemo(
    () => ({
      form: formik.values,
      products,
      services,
      processingMode,
      saleConditionKey: saleConditionDraftKey,
    }),
    [formik.values, processingMode, products, services, saleConditionDraftKey],
  );
  const draft = useDebounce(draftValue, 300);
  useEffect(() => {
    if (!isEdit && isDraftSynced && saleConditionDraftKey) {
      saveSaleDraft(organizationId, draft);
    }
  }, [draft, isDraftSynced, isEdit, organizationId, saleConditionDraftKey]);

  useEffect(() => {
    if (isEdit || isSaleConditionLoading) return;
    if (isSaleConditionError || (isSaleConditionSuccess && !saleCondition)) {
      toast.error(t("sale.messages.saleRuleMissing"));
      navigate(-1);
    }
  }, [
    isEdit,
    isSaleConditionError,
    isSaleConditionLoading,
    isSaleConditionSuccess,
    navigate,
    saleCondition,
    t,
  ]);

  if (isEdit && isDocumentLoading) {
    return (
      <div className="flex justify-center p-10">
        <Spin />
      </div>
    );
  }

  // a cancelled sale is not edited: it opens as it stands (a posted one is re-posted on saving, as in 1C)
  if (isEdit && document && document.statusId === 3) {
    return <Navigate to={`/main/sales/sale/${document.id}`} replace />;
  }

  if (!isEdit && (isSaleConditionLoading || !saleCondition)) {
    return (
      <div className="flex justify-center p-10">
        <Spin />
      </div>
    );
  }

  return (
    <Form
      layout="vertical"
      onFinish={async () => {
        // the header may be checked while it is out of view: say what stops the save
        const errors = await formik.validateForm();
        const firstError = Object.values(errors).find(
          (error): error is string => typeof error === "string",
        );
        if (firstError) toast.error(firstError);
        formik.handleSubmit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
    >
      <div className="space-y-3">
        <SaleDocumentFormFields
          formik={formik}
          isEdit={isEdit}
          vatPayer={vatPayer.isVatPayer}
          onPriceTypeChanged={(name) => {
            // 1C «Перезаполнить цены?» when the price type changes under filled lines
            if (!products.length) return;
            modal.confirm({
              title: t("priceType.refillTitle"),
              content: t("priceType.refillConfirm", { name }),
              onOk: () => setRefillToken((value) => value + 1),
            });
          }}
        />
        {isEdit && document?.statusId === 2 && (
          <Alert showIcon type="warning" message={t("common.editPostedHint")} />
        )}
        {invoice && (
          <Alert
            showIcon
            type="info"
            message={t("saleInvoice.fromInvoice", { number: invoice.docNumber })}
            description={
              <ul className="mb-0 list-disc pl-5">
                {invoice.lines.map((line) => (
                  <li key={line.id}>
                    {line.productName} — {line.quantity} {line.unitName ?? ""} × {line.price}
                  </li>
                ))}
              </ul>
            }
          />
        )}
        <SaleProductSelection
          typePrices={typePrices}
          refillToken={refillToken}
          vatPayer={vatPayer.isVatPayer}
          vatBenefits={vatBenefits}
          warehouseId={warehouseId}
          exchangeRate={Number(formik.values.currencyId) > 1 ? formik.values.exchangeRate : 1}
          comment={formik.values.comment}
          products={products}
          saleCondition={activeSaleCondition}
          onCommentChange={(comment) =>
            formik.setFieldValue("comment", comment, false)
          }
          onChange={setSelectedProducts}
          markingMode={!isEdit && processingMode === 2}
          explicitUnmarked
          aggregateStockMode
          onMarkingModeChange={
            isEdit
              ? undefined
              : (enabled) => setProcessingMode(enabled ? 2 : 1)
          }
          onCancel={() => navigate(-1)}
          submitting={createSale.isPending || updateSale.isPending}
          disabled={createSale.isPending || updateSale.isPending}
          services={{
            count: services.length,
            ...serviceTotals(services, serviceVatRates, vatPayerFlag),
            onAdd: () => setSelectedServices([...services, newServiceLine(activeSaleCondition.vatRateId)]),
            content: (
              <SaleServiceLines
                withDetails
                lines={services}
                onChange={setSelectedServices}
                vatPayer={vatPayer.isVatPayer}
                vatBenefits={vatBenefits}
                disabled={createSale.isPending || updateSale.isPending}
              />
            ),
          }}
          extra={<SaleExtraFields formik={formik} />}
        />
      </div>
    </Form>
  );
}
