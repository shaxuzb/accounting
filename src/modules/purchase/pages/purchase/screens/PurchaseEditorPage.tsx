import { useVatPayer } from "@/shared/hooks/useVatPayer";
import { useQueryClient } from "@tanstack/react-query";
import { resolveProductAccounts } from "@/shared/productAccounts";
import { Alert, Button, Form, Spin } from "antd";
import { useFormik } from "formik";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type Dispatch,
  type SetStateAction,
} from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { CheckCircle2, CircleX } from "lucide-react";
import useWindowSize from "@/shared/hooks/useWindowSize";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import type {
  ProductSelectOption,
  PurchaseDetailData,
  PurchaseDetailLine,
  PurchaseImportRow,
  PurchaseMode,
  SelectBoxOptions,
} from "../types/type";
import type {
  PurchaseImportForm,
  PurchaseImportHeaderDraft,
  PurchaseProcessingMode,
} from "@/modules/purchase/pages/purchase/types/form";
import {
  isCompletePurchaseLine,
  isStartedIncompletePurchaseLine,
  isUnresolvedPurchaseLine,
} from "../types/schema";
import {
  createPurchaseValidationSchema,
  isCompletePurchaseLineWithAccounts,
} from "@/modules/purchase/pages/purchase/types/schema";
import PurchaseProcessingModeModal from "../components/PurchaseProcessingModeModal";
import ProductsCreateModal from "../components/ProductsCreateModal";
import PurchaseImportHeader from "../components/PurchaseImportHeader";
import PurchaseImportLinesSection from "../components/PurchaseImportLinesSection";
import PurchaseImportMxikActions from "../components/PurchaseImportMxikActions";
import PurchaseMarkingModal from "../components/PurchaseMarkingModal";
import { useOrganizationTaxProfile } from "@/modules/settings/pages/accountingPolicy/hooks/useTaxBenefits";
import PurchaseLineAccountsModal, {
  type PurchaseLineAccountValues,
} from "../components/PurchaseLineAccountsModal";
import {
  buildColumnConfig,
  getBaseColumnConfig,
  numericImportColumns,
  toSelectBoxOptions,
  type ImportColumnConfig,
} from "../utils/importColumns";
import { useCancelPurchase } from "../hooks/useCancelPurchase";
import { useConfirmPurchase } from "../hooks/useConfirmPurchase";
import { usePurchaseMarkingGate } from "../hooks/usePurchaseMarkingGate";
import { checkMarkings, checkPurchaseMarkings, findUsedMarkings } from "../markingCheck";
import { useCreatePurchase } from "../hooks/useCreatePurchase";
import { useGetDetailPurchase } from "../hooks/useGetDetailPurchase";
import { usePurchaseImportOptions } from "../hooks/usePurchaseImportOptions";
import { useResolvePurchaseDetailMode } from "../hooks/useResolvePurchaseDetailMode";
import { usePurchaseImportColumns } from "../hooks/usePurchaseImportColumns";
import { useGetPurchaseDocumentAccountDefaults } from "../hooks/useGetPurchaseDocumentAccountDefaults";
import { useUpdatePurchase } from "../hooks/useUpdatePurchase";
import { purchasePermissions } from "../constants/permissions";
import {
  usePersistedState,
  useScopedStorageKey,
} from "@/shared/persistence/usePersistedState";
import {
  readPersistedValue,
  removePersistedValue,
} from "@/shared/persistence/storage";
import {
  buildMarkingQuantityPatch,
  createEmptyPurchaseRow,
  getDefaultPurchaseImportHeader,
  ensureStablePurchaseRowKeys,
  getNumber,
  getProductMxik,
  getProductPrice,
  getPurchaseImportTotals,
  isServiceDetailLine,
  getDuplicateMarkingNumber,
  parseMarkingInput,
  getRowMxik,
  toMarkingNumbers,
  toPurchaseCreatePayload,
  toPurchaseUpdatePayload,
} from "../utils/purchaseImport";

/** 1C «Провести и закрыть»: the form closes into its journal, not to whatever page was open before. */
const PURCHASE_LIST_PATH = "/main/purchases/purchase";

const buildTouched = () => ({
  docDate: true,
  counterpartyId: true,
  contractId: true,
  currencyId: true,
  warehouseId: true,
  supplierAccountId: true,
});

const getNumberValue = (value: unknown, fallback = 0) => {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const getServiceProductId = (serviceLine: Record<string, unknown>) => {
  const candidates = [
    serviceLine.ownerId,
    serviceLine.serviceId,
    serviceLine.accountId,
    serviceLine.productTableId,
    serviceLine.productId,
  ];

  for (const candidate of candidates) {
    const next = getNumberValue(candidate, NaN);
    if (Number.isFinite(next) && next > 0) {
      return next;
    }
  }

  return null;
};

const mapDetailLinesToRows = (
  detail: PurchaseDetailData | undefined,
  products: ProductSelectOption[],
  purchaseMode: PurchaseMode,
): PurchaseImportRow[] => {
  if (!detail) return [];

  const productMap = new Map<number, ProductSelectOption>();
  products.forEach((item) => {
    productMap.set(Number(item.id), item);
  });

  if (purchaseMode === "services") {
    const productNameToId = new Map<string, number>();
    productMap.forEach((item) => {
      const normalizedName = String(item.name ?? "")
        .trim()
        .toLowerCase();
      if (normalizedName && !productNameToId.has(normalizedName)) {
        productNameToId.set(normalizedName, Number(item.id));
      }
    });

    const detailServiceLines = detail.serviceLines ?? [];
    const serviceLineIdSet = new Set<number>();
    detailServiceLines.forEach((line) => {
      const detailServiceLine = line as unknown as Record<string, unknown>;
      const serviceLineId = getNumberValue(detailServiceLine.id, NaN);
      if (Number.isFinite(serviceLineId)) {
        serviceLineIdSet.add(serviceLineId);
      }
    });

    const sourceServiceLines = [
      ...detailServiceLines,
      ...detail.lines.filter((line) => {
        const detailLine = line as unknown as Record<string, unknown>;
        const lineId = getNumberValue(detailLine.id, NaN);
        return (
          isServiceDetailLine(detailLine) &&
          Number.isFinite(lineId) &&
          !serviceLineIdSet.has(lineId)
        );
      }),
      ...detail.lines.filter((line) => {
        const detailLine = line as unknown as Record<string, unknown>;
        const lineId = getNumberValue(detailLine.id, NaN);
        if (Number.isFinite(lineId)) return false;
        return isServiceDetailLine(detailLine);
      }),
    ];

    const mappedLines = (
      sourceServiceLines.length ? sourceServiceLines : detail.lines
    ).map((line, index) => {
      const detailLine = line as unknown as Record<string, unknown>;
      const serviceName = String(
        detailLine.serviceName ??
          detailLine.name ??
          detailLine.expenseAccountName ??
          detailLine.accountName ??
          detailLine.productName ??
          "",
      ).trim();
      const detailServiceId = getServiceProductId(detailLine);
      const lineUnit = (detailLine.unit as Record<string, unknown>) ?? null;
      const lineUnitId = getNumberValue(
        (lineUnit as Record<string, unknown>)?.id ??
          (lineUnit as Record<string, unknown>)?.unitId ??
          detailLine.unitId,
        NaN,
      );
      const lineUnitCode = String(
        (lineUnit as Record<string, unknown>)?.code ??
          (lineUnit as Record<string, unknown>)?.unitCode ??
          detailLine.unitCode ??
          "",
      ).trim();
      const lineUnitName = String(
        (lineUnit as Record<string, unknown>)?.name ??
          (lineUnit as Record<string, unknown>)?.unitName ??
          detailLine.unitName ??
          "",
      ).trim();
      const detailServiceCandidateId = getNumberValue(detailServiceId, NaN);
      const nameMatchedProductId = productNameToId.get(
        serviceName.toLowerCase(),
      );
      const mappedProductId = Number.isFinite(detailServiceCandidateId)
        ? productMap.has(detailServiceCandidateId)
          ? detailServiceCandidateId
          : Number.isFinite(nameMatchedProductId)
            ? nameMatchedProductId
            : null
        : Number.isFinite(nameMatchedProductId)
          ? nameMatchedProductId
          : null;
      const resolvedProduct =
        mappedProductId !== null ? productMap.get(mappedProductId) : null;
      const markingNumbers = (
        Array.isArray(detailLine.items) ? detailLine.items : []
      )
        .map((item: Record<string, unknown>) =>
          typeof item.markingNumber === "string"
            ? item.markingNumber.trim()
            : "",
        )
        .filter((item): item is string => Boolean(item));
      const price = getNumberValue(
        (detailLine.unitPrice ?? detailLine.price) as unknown,
        NaN,
      );

      const lineId = getNumberValue(detailLine.id, NaN);

      return {
        key: lineId || mappedProductId || index + 1,
        id: Number.isFinite(lineId) ? lineId : null,
        indexId: index + 1,
        name: serviceName,
        counterpartyId: detail.counterpartyId ?? null,
        product: serviceName,
        productId: mappedProductId,
        productName: serviceName,
        qty: getNumberValue(detailLine.quantity, 1),
        serialNumber: "",
        currencyId: detail.currencyId ?? 1,
        currency: detail.currencyName,
        markingNumber: markingNumbers.join("\n"),
        markingNumbers,
        price: Number.isFinite(price) ? price : null,
        pricePerUom: Number.isFinite(price) ? price : null,
        unitId:
          resolvedProduct?.unitId ??
          (Number.isFinite(lineUnitId) ? lineUnitId : null),
        unitCode: resolvedProduct?.unitCode || lineUnitCode || null,
        unitName:
          resolvedProduct?.unitName ??
          resolvedProduct?.unit ??
          (lineUnitName || null),
        mxik: getProductMxik(resolvedProduct),
        vatRateId: (detailLine.vatRateId as number | null) ?? null,
        vatRates: null,
        debitAccountId: getNumberValue(detailLine.debitAccountId, NaN) || null,
        vatAccountId: getNumberValue(detailLine.vatAccountId, NaN) || null,
        debitAccountName: String(detailLine.debitAccountName ?? ""),
        vatAccountName: String(detailLine.vatAccountName ?? ""),
        deferredExpenseItemId: getNumberValue(detailLine.deferredExpenseItemId, NaN) || null,
        deferredExpenseName: detailLine.deferredExpenseName ? String(detailLine.deferredExpenseName) : null,
        inputVatUse: detailLine.inputVatUse ? String(detailLine.inputVatUse) : null,
        isSerial: false,
        isPieceTracked: Boolean(
          resolvedProduct?.isPieceTracked || markingNumbers.length,
        ),
      };
    });

    if (mappedLines.length) return mappedLines;
  }

  return detail.lines.map((line, index) => {
    const detailLine = line as PurchaseDetailLine;
    const productId = Number(detailLine.productId ?? detailLine.productTableId);
    const product = productMap.get(productId);
    const lineUnitId = getNumberValue(detailLine.unitId, NaN);
    const serverMarkingCount = (detailLine.items ?? []).reduce(
      (count, item) => count + getNumberValue(item.markingCount, 0),
      0,
    );
    const markingNumbers = (detailLine.items ?? [])
      .map((item) => item.markingNumber?.trim())
      .filter((item): item is string => Boolean(item));

    return {
      key: detailLine.id || index + 1,
      id: detailLine.id,
      indexId: index + 1,
      name: detailLine.productName,
      counterpartyId: detail.counterpartyId ?? null,
      product: detailLine.productName,
      productId,
      productName: detailLine.productName,
      qty: detailLine.quantity,
      serialNumber: (detailLine.items ?? [])
        .map((item) => item.serialNumber?.trim())
        .filter(Boolean)
        .join("\n"),
      currencyId: detail.currencyId ?? 1,
      currency: detail.currencyName,
      markingNumber: markingNumbers.join("\n"),
      markingNumbers,
      markingCount: Math.max(markingNumbers.length, serverMarkingCount),
      amount: detailLine.amount ?? null,
      price: detailLine.unitPrice ?? detailLine.price ?? null,
      pricePerUom: detailLine.unitPrice ?? detailLine.price ?? null,
      // The document line is the source of truth. Product catalog data is a
      // fallback because its unit can be missing or changed later.
      unitId: Number.isFinite(lineUnitId)
        ? lineUnitId
        : product?.unitId ?? null,
      unitCode: detailLine.unitCode ?? product?.unitCode ?? null,
      unitName:
        detailLine.unitName ?? product?.unitName ?? product?.unit ?? null,
      mxik: detailLine.productMxik?.trim() || getProductMxik(product),
      vatRateId: detailLine.vatRateId ?? null,
      vatAmount: detailLine.vatAmount ?? null,
      totalAmount: detailLine.totalAmount ?? null,
      vatRates: null,
      debitAccountId: detailLine.debitAccountId ?? null,
      vatAccountId: detailLine.vatAccountId ?? null,
      debitAccountName: detailLine.debitAccountName,
      vatAccountName: detailLine.vatAccountName,
      deferredExpenseItemId: detailLine.deferredExpenseItemId ?? null,
      deferredExpenseName: detailLine.deferredExpenseName ?? null,
      inputVatUse: detailLine.inputVatUse ?? null,
      isSerial: false,
      isPieceTracked: Boolean(
        product?.isPieceTracked ||
          markingNumbers.length ||
          serverMarkingCount > 0 ||
          detailLine.items?.some((item) => item.hasMarking),
      ),
    };
  });
};

export interface PurchaseEditorProps {
  purchaseId?: number;
  /** A posted purchase opened for change (1C: open, change, «Провести»): saved, it is re-posted. */
  editPosted?: boolean;
  /** Called once the posted purchase was saved (re-posted). */
  onDone?: () => void;
}

export const PurchaseEditor = ({
  purchaseId: purchaseIdProp,
  editPosted = false,
  onDone,
}: PurchaseEditorProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams();
  const userPermissions = useAppSelector(
    (state) => state.auth.user?.user.permissions ?? [],
  );
  const canConfirm = userPermissions.includes(purchasePermissions.confirm);
  const routePurchaseId = Number(params.id);
  const purchaseId = Number.isFinite(purchaseIdProp)
    ? Number(purchaseIdProp)
    : Number.isFinite(routePurchaseId)
      ? routePurchaseId
      : 0;
  const isEdit = Boolean(purchaseId);
  const purchaseDraftKey = useScopedStorageKey("form-draft", "purchase-import");
  const legacyDraftKey = (suffix: string) => `purchase-import:draft:${suffix}`;
  const [headerDraft, setHeaderDraft, clearHeaderDraft] =
    usePersistedState<PurchaseImportHeaderDraft>(
      `${purchaseDraftKey}:header`,
      readPersistedValue(
        legacyDraftKey("header"),
        getDefaultPurchaseImportHeader(),
        "local",
      ),
      { storage: "local", debounceMs: 250 },
    );
  const [excelData, setExcelData, clearExcelDataDraft] = usePersistedState<
    PurchaseImportRow[]
  >(
    `${purchaseDraftKey}:lines`,
    readPersistedValue(legacyDraftKey("lines"), [], "local"),
    { storage: "local", debounceMs: 250 },
  );
  const [
    productWithCountDraft,
    setProductWithCountDraft,
    clearProductWithCountDraft,
  ] = usePersistedState<boolean>(
    `${purchaseDraftKey}:product-with-count`,
    readPersistedValue(legacyDraftKey("product-with-count"), false, "local"),
    { storage: "local", debounceMs: 250 },
  );
  const [withDiscount, _setWithWithDiscount] = useState(false);
  const [purchaseModeDraft, setPurchaseModeDraft, clearPurchaseModeDraft] =
    usePersistedState<PurchaseMode>(
      `${purchaseDraftKey}:mode`,
      readPersistedValue(legacyDraftKey("mode"), "goods", "local"),
      { storage: "local", debounceMs: 250 },
    );
  const [purchaseMode, setPurchaseMode] = useState<PurchaseMode>(
    isEdit ? "goods" : purchaseModeDraft,
  );
  const [productWithCount, setProductWithCount] = useState<boolean>(
    isEdit ? false : productWithCountDraft,
  );
  const isDraftStorageEnabledRef = useRef(true);
  const { height } = useWindowSize();
  const importPurchase = useCreatePurchase();
  const updatePurchase = useUpdatePurchase();
  const detailQuery = useGetDetailPurchase(purchaseId);
  const detailData = detailQuery.data;
  const confirmMutation = useConfirmPurchase(purchaseId);
  const { handleBlocked, markingGateModal } = usePurchaseMarkingGate();
  const cancelMutation = useCancelPurchase(purchaseId);
  const isDraft = detailData?.statusId === 1;
  const {
    mode: resolvedDetailPurchaseMode,
    isResolving: isDetailModeResolving,
  } = useResolvePurchaseDetailMode(detailData, isEdit);
  const detailPurchaseMode = resolvedDetailPurchaseMode ?? "goods";
  const isDetailModeReady = !isEdit || resolvedDetailPurchaseMode !== null;
  const optionsEnabled =
    !isEdit ||
    (Boolean(detailData) &&
      isDetailModeReady &&
      purchaseMode === detailPurchaseMode);
  const [processingModeModalOpen, setProcessingModeModalOpen] = useState(false);
  const [isCreateProcessing, setIsCreateProcessing] = useState(false);
  const isSubmitting =
    importPurchase.isPending ||
    updatePurchase.isPending ||
    confirmMutation.isPending ||
    cancelMutation.isPending ||
    isCreateProcessing;
  const {
    data,
    isFetching,
    isLoading,
    isSuccess,
    itemOptions,
    productByMxik,
    knownMxiks,
    ambiguousMxiks,
    refetchProducts,
    unitOptions,
    vatRateOptions,
  } = usePurchaseImportOptions(purchaseMode, optionsEnabled);
  const { defaultAccounts } = useGetPurchaseDocumentAccountDefaults(
    purchaseMode,
    optionsEnabled,
  );

  const itemOptionsById = useMemo(
    () => new Map(itemOptions.map((item) => [item.id, item])),
    [itemOptions],
  );

  useEffect(() => {
    if (!isEdit || !detailData || !resolvedDetailPurchaseMode) return;

    // only a draft is opened here — or a posted purchase the user chose to change (re-posted on saving)
    if (detailData.statusId !== 1 && !(editPosted && detailData.statusId === 2)) {
      navigate(`/main/purchases/purchase/${purchaseId}`, { replace: true });
      return;
    }

    if (purchaseMode !== detailPurchaseMode) {
      const timeoutId = window.setTimeout(() => {
        setPurchaseMode(detailPurchaseMode);
        setProductWithCount(detailPurchaseMode === "services");
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [
    editPosted,
    detailData,
    detailPurchaseMode,
    isEdit,
    navigate,
    purchaseId,
    purchaseMode,
    resolvedDetailPurchaseMode,
    setProductWithCount,
    setPurchaseMode,
  ]);

  const baseColumnConfig = useMemo(
    () => getBaseColumnConfig(productWithCount, withDiscount, t),
    [productWithCount, t, withDiscount],
  );

  const [selectBoxOptions, setSelectBoxOptions] = useState<SelectBoxOptions[]>(
    () => toSelectBoxOptions(baseColumnConfig),
  );
  const [productCreateOpen, setProductCreateOpen] = useState(false);
  const [missingProductRows, setMissingProductRows] = useState<
    PurchaseImportRow[]
  >([]);
  const [markingRowIndex, setMarkingRowIndex] = useState<number | null>(null);
  const [markingInput, setMarkingInput] = useState("");
  const [accountRowIndex, setAccountRowIndex] = useState<number | null>(null);

  const columnConfig = useMemo<ImportColumnConfig[]>(
    () => buildColumnConfig(baseColumnConfig, selectBoxOptions),
    [baseColumnConfig, selectBoxOptions],
  );

  const detailLines = useMemo(
    () => mapDetailLinesToRows(detailData, itemOptions, detailPurchaseMode),
    [detailData, detailPurchaseMode, itemOptions],
  );

  const initialLines = useMemo(
    () =>
      isEdit
        ? detailLines
        : excelData.length
          ? ensureStablePurchaseRowKeys(excelData)
          : [
              createEmptyPurchaseRow({
                indexId: 1,
                counterpartyId: headerDraft.counterpartyId,
                currencyId: headerDraft.currencyId,
                purchaseMode,
                productWithCount,
              }),
            ],
    [
      detailLines,
      excelData,
      headerDraft.counterpartyId,
      headerDraft.currencyId,
      isEdit,
      productWithCount,
      purchaseMode,
    ],
  );

  const initialValues = useMemo<PurchaseImportForm>(
    () =>
      isEdit && detailData
        ? {
            docDate: detailData.docDate,
            counterpartyId: detailData.counterpartyId ?? null,
            currencyId: detailData.currencyId ?? null,
            exchangeRate: Number(detailData.exchangeRate) || 1,
            contractId:
              "contractId" in detailData
                ? (detailData.contractId as number | null)
                : null,
            powerOfAttorneyId: (detailData as { powerOfAttorneyId?: number | null }).powerOfAttorneyId ?? null,
            advanceOffsetMode: Number((detailData as { advanceOffsetMode?: number }).advanceOffsetMode) || 1,
            advanceDocumentId: (detailData as { advanceDocumentId?: number | null }).advanceDocumentId ?? null,
            warehouseId: detailData.warehouseId ?? null,
            supplierAccountId: detailData.supplierAccountId ?? null,
            comment: detailData.comment ?? "",
            priceIncludesVat: Boolean(detailData.priceIncludesVat),
            lines: initialLines,
          }
        : {
            ...headerDraft,
            exchangeRate: Number(headerDraft.exchangeRate) || 1,
            priceIncludesVat: Boolean(headerDraft.priceIncludesVat),
            lines: initialLines,
          },
    [detailData, headerDraft, initialLines, isEdit],
  );

  const validationSchema = useMemo(
    () => createPurchaseValidationSchema(t),
    [t],
  );

  const formik = useFormik<PurchaseImportForm>({
    initialValues,
    enableReinitialize: isEdit,
    validationSchema,
    onSubmit: async (values) => {
      if (!isEdit) {
        setProcessingModeModalOpen(true);
        return;
      }

      const saved = await persistPurchase(values, true);
      if (saved && editPosted) onDone?.();
    },
  });

  // set once finishNewPurchase exists below: the marking dialog finishes a new purchase with it
  const finishNewPurchaseRef = useRef<() => void>(() => undefined);

  const persistPurchase = useCallback(
    async (
      values: PurchaseImportForm,
      showSuccess: boolean,
      processingMode: PurchaseProcessingMode = 1,
      shouldPersist = true,
    ) => {
      const errors = await formik.validateForm();
      if (Object.keys(errors).length > 0) {
        formik.setTouched(buildTouched());
        toast.error(t("purchase.messages.fillRequired"));
        return false;
      }

      // a row whose MXIK found no product (the red cell) is never dropped quietly either:
      // its product is chosen or created, or the row removed
      const unresolvedRows = values.lines
        .map((line, index) => (isUnresolvedPurchaseLine(line) ? index + 1 : 0))
        .filter((row) => row > 0);
      if (unresolvedRows.length > 0) {
        toast.error(t("purchase.messages.unresolvedRows", { rows: unresolvedRows.join(", ") }), { duration: 10000 });
        return false;
      }

      // a started row is never dropped quietly: it is finished or removed by the user
      const incompleteRows = values.lines
        .map((line, index) => (isStartedIncompletePurchaseLine(line) ? index + 1 : 0))
        .filter((row) => row > 0);
      if (incompleteRows.length > 0) {
        toast.error(t("purchase.messages.incompleteRows", { rows: incompleteRows.join(", ") }));
        return false;
      }

      const completedRows = values.lines.filter(
        isCompletePurchaseLineWithAccounts,
      );
      const duplicateMarkingNumber = getDuplicateMarkingNumber(completedRows);

      if (duplicateMarkingNumber) {
        toast.error(
          t("purchase.messages.duplicateMarking", {
            marking: duplicateMarkingNumber,
          }),
        );
        return false;
      }

      if (!completedRows.length) {
        toast.error(t("purchase.messages.lineRequired"));
        return false;
      }

      if (!shouldPersist) return true;

      try {
        if (isEdit && purchaseId) {
          await updatePurchase.mutateAsync({
            id: purchaseId,
            payload: toPurchaseUpdatePayload(
              values,
              completedRows,
              purchaseMode,
            ),
          });
          formik.resetForm({ values });
          if (showSuccess) {
            toast.success(t("purchase.messages.saved"));
          }
          return true;
        }

        const payload = toPurchaseCreatePayload(
          values,
          completedRows,
          purchaseMode,
          processingMode,
        );
        try {
          await importPurchase.mutateAsync(payload);
        } catch (error) {
          // posted at once and stopped by the marking check: the dialog says why and may go on
          if (
            handleBlocked(
              error,
              () =>
                checkMarkings({
                  counterpartyId: payload.counterpartyId,
                  lines: payload.lines.map((line) => ({
                    productId: line.productId,
                    codes: (line.items ?? []).map((item) => item.markingNumber),
                  })),
                }),
              async (reason) => {
                await importPurchase.mutateAsync({ ...payload, markingOverrideReason: reason });
                toast.success(t("purchase.messages.saved"));
                finishNewPurchaseRef.current();
              },
            )
          )
            return false;
          throw error;
        }
        if (showSuccess) {
          toast.success(t("purchase.messages.saved"));
        }
        return true;
      } catch (error) {
        errorHandlers(error);
        return false;
      }
    },
    [
      formik,
      handleBlocked,
      importPurchase,
      isEdit,
      purchaseId,
      purchaseMode,
      t,
      updatePurchase,
    ],
  );

  const finishNewPurchase = useCallback(() => {
    const defaultHeader = getDefaultPurchaseImportHeader();
    const defaultLines = [
      createEmptyPurchaseRow({
        indexId: 1,
        counterpartyId: defaultHeader.counterpartyId,
        currencyId: defaultHeader.currencyId,
        purchaseMode: "goods",
        productWithCount: false,
      }),
    ];

    isDraftStorageEnabledRef.current = false;
    clearHeaderDraft();
    clearExcelDataDraft();
    setProductWithCount(false);
    setPurchaseMode("goods");
    clearProductWithCountDraft();
    clearPurchaseModeDraft();
    removePersistedValue(legacyDraftKey("header"), "local");
    removePersistedValue(legacyDraftKey("lines"), "local");
    removePersistedValue(legacyDraftKey("product-with-count"), "local");
    removePersistedValue(legacyDraftKey("mode"), "local");
    formik.resetForm({
      values: {
        ...defaultHeader,
        lines: defaultLines,
      },
    });
    navigate(PURCHASE_LIST_PATH);
  }, [
    formik,
    navigate,
    clearExcelDataDraft,
    clearHeaderDraft,
    clearProductWithCountDraft,
    clearPurchaseModeDraft,
  ]);

  useEffect(() => {
    finishNewPurchaseRef.current = finishNewPurchase;
  }, [finishNewPurchase]);

  const handleCreateSave = useCallback(
    async (processingMode: PurchaseProcessingMode) => {
      if (isEdit || isCreateProcessing) return;
      if (processingMode === 2 && !canConfirm) {
        toast.error(t("purchase.messages.confirmPermissionDenied"));
        return;
      }

      setProcessingModeModalOpen(false);
      setIsCreateProcessing(true);

      try {
        const saved = await persistPurchase(
          formik.values,
          true,
          processingMode,
        );
        if (saved) finishNewPurchase();
      } finally {
        setIsCreateProcessing(false);
      }
    },
    [
      finishNewPurchase,
      canConfirm,
      formik.values,
      isCreateProcessing,
      isEdit,
      persistPurchase,
      t,
    ],
  );

  const ensureSavedBeforeConfirm = useCallback(async () => {
    if (!formik.dirty) {
      return persistPurchase(formik.values, false, 1, false);
    }
    return persistPurchase(formik.values, false);
  }, [formik.dirty, formik.values, persistPurchase]);

  const setDraftFieldValue: typeof formik.setFieldValue = useCallback(
    (field, value, shouldValidate) => {
      if (
        !isEdit &&
        field === "counterpartyId" &&
        value !== formik.values.counterpartyId
      ) {
        if (isDraftStorageEnabledRef.current) {
          setHeaderDraft((prev) => ({
            ...prev,
            counterpartyId: value,
            contractId: null,
          }));
        }

        return formik.setValues(
          {
            ...formik.values,
            counterpartyId: value,
            contractId: null,
            // another supplier's power is no power of this purchase
            powerOfAttorneyId: null,
          },
          shouldValidate,
        );
      }
      if (
        !isEdit &&
        (field === "docDate" ||
          field === "counterpartyId" ||
          field === "contractId" ||
          field === "currencyId" ||
          field === "warehouseId" ||
          field === "supplierAccountId" ||
          field === "comment" ||
          field === "priceIncludesVat")
      ) {
        if (isDraftStorageEnabledRef.current) {
          setHeaderDraft((prev) => ({
            ...prev,
            [field]: value,
          }));
        }
      }
      if (!isEdit && field === "lines" && Array.isArray(value)) {
        if (isDraftStorageEnabledRef.current) {
          setExcelData(value as PurchaseImportRow[]);
        }
      }

      return formik.setFieldValue(field, value, shouldValidate);
    },
    [formik, isEdit, setExcelData, setHeaderDraft],
  );

  const draftFormik = useMemo(
    () => ({
      ...formik,
      setFieldValue: setDraftFieldValue,
    }),
    [formik, setDraftFieldValue],
  );

  const resolveProductIds = useCallback(
    (rows: PurchaseImportRow[]) => {
      let hasChanges = false;
      const updated = rows.map((item) => {
        const normalizedMxik = getRowMxik(item);
        const product =
          (item.productId ? itemOptionsById.get(item.productId) : undefined) ??
          productByMxik.get(normalizedMxik);
        const unitPrice = getProductPrice(product);
        const currentMarkings = toMarkingNumbers(item);
        const isPieceTracked = Boolean(
          item.isPieceTracked ||
          product?.isPieceTracked ||
          currentMarkings.length,
        );
        const resolvedMxik =
          item.productId && product
            ? getProductMxik(product) || normalizedMxik
            : normalizedMxik || getProductMxik(product);
        const markingPatch = isPieceTracked
          ? currentMarkings.length
            ? buildMarkingQuantityPatch(currentMarkings)
            : { markingCount: item.markingCount ?? 0 }
          : {
              markingNumber: "",
              markingNumbers: [],
              markingCount: 0,
            };
        const resolved = {
          ...item,
          productId: item.productId ?? product?.id ?? null,
          product: item.product || product?.name || "",
          productName: item.productName || product?.name || "",
          name: item.name || product?.name || "",
          mxik: resolvedMxik,
          sapCode: undefined,
          unitId: item.unitId ?? product?.unitId ?? null,
          unitCode: item.unitCode ?? product?.unitCode ?? null,
          unitName: item.unitName ?? product?.unitName ?? product?.unit ?? null,
          price: item.price || unitPrice || null,
          pricePerUom: item.pricePerUom || unitPrice || null,
          isPieceTracked,
          ...markingPatch,
        };

        const normalizedMarkingNumbers = currentMarkings.join("|");
        const resolvedMarkingNumbers = (resolved.markingNumbers ?? []).join(
          "|",
        );
        const changed =
          resolved.productId !== item.productId ||
          resolved.product !== item.product ||
          resolved.productName !== item.productName ||
          resolved.name !== item.name ||
          resolved.mxik !== item.mxik ||
          item.sapCode !== undefined ||
          resolved.unitId !== item.unitId ||
          resolved.unitCode !== item.unitCode ||
          resolved.unitName !== item.unitName ||
          resolved.price !== item.price ||
          resolved.pricePerUom !== item.pricePerUom ||
          resolved.qty !== item.qty ||
          resolved.isPieceTracked !== item.isPieceTracked ||
          resolved.markingNumber !== item.markingNumber ||
          normalizedMarkingNumbers !== resolvedMarkingNumbers;

        if (!changed) {
          return item;
        }

        hasChanges = true;
        return resolved;
      });

      return hasChanges ? updated : rows;
    },
    [itemOptionsById, productByMxik],
  );

  const linesRef = useRef(formik.values.lines);
  useEffect(() => {
    linesRef.current = formik.values.lines;
  }, [formik.values.lines]);

  const commitRows = useCallback(
    (rows: PurchaseImportRow[]) => {
      const nextRows = ensureStablePurchaseRowKeys(rows);
      if (nextRows === linesRef.current) return;
      if (!isEdit && isDraftStorageEnabledRef.current) {
        setExcelData(nextRows);
      }
      formik.setFieldValue("lines", nextRows, false);
    },
    [formik, isEdit, setExcelData],
  );

  const queryClient = useQueryClient();
  /**
   * Puts each product's own stock account (1C «Счета учета номенклатуры»: a material on 1010,
   * goods on 2910 ...) on the given rows, once it is known; a row whose product has changed
   * since is left alone, and a product the nomenclature accounts say nothing about keeps the
   * document setting's default.
   */
  const applyProductAccounts = useCallback(
    async (targets: { rowIndex: number; productId: number }[]) => {
      if (purchaseMode !== "goods" || targets.length === 0) return;
      const accounts = await resolveProductAccounts(
        queryClient,
        targets.map((target) => target.productId),
      );
      let changed = false;
      const nextRows = linesRef.current.map((row, index) => {
        const target = targets.find((item) => item.rowIndex === index);
        if (!target || Number(row.productId) !== target.productId) return row;
        const stock = accounts.get(target.productId)?.stockAccount;
        if (!stock || row.debitAccountId === stock.id) return row;
        changed = true;
        return { ...row, debitAccountId: stock.id, debitAccountName: stock.name };
      });
      if (changed) commitRows(nextRows);
    },
    [commitRows, purchaseMode, queryClient],
  );

  const handleRowValueChange = useCallback(
    (rowIndex: number, patch: Partial<PurchaseImportRow>) => {
      const nextRows = linesRef.current.map((item, index) =>
        index === rowIndex ? { ...item, ...patch } : item,
      );
      commitRows(nextRows);
    },
    [commitRows],
  );

  // art. 268 «separate» method: each line says what its input VAT serves (the accounts modal asks)
  const taxProfile = useOrganizationTaxProfile();
  const inputVatSeparate = Boolean(taxProfile.data?.vatExemptSales && taxProfile.data.inputVatSplit === "SEPARATE");

  const handleApplyLineAccounts = useCallback(
    (values: PurchaseLineAccountValues, applyToAll: boolean) => {
      const nextRows = linesRef.current.map((item, index) =>
        applyToAll || index === accountRowIndex
          ? {
              ...item,
              debitAccountId: values.debitAccountId,
              debitAccountName: values.debitAccountName,
              vatAccountId: values.vatAccountId,
              vatAccountName: values.vatAccountName,
              deferredExpenseItemId: values.deferredExpenseItemId,
              deferredExpenseName: values.deferredExpenseName,
              inputVatUse: values.inputVatUse,
            }
          : item,
      );
      commitRows(nextRows);
      setAccountRowIndex(null);
    },
    [accountRowIndex, commitRows],
  );

  const openAccountModal = useCallback((rowIndex: number) => {
    setAccountRowIndex(rowIndex);
  }, []);

  const handleItemSelect = useCallback(
    (rowIndex: number, value: number) => {
      const currentRows = linesRef.current;
      const selected = itemOptions.find((item) => item.id === value);
      const productMxik = getProductMxik(selected);
      const unitPrice = getProductPrice(selected);
      const currentMarkings = toMarkingNumbers(currentRows[rowIndex]);
      const isPieceTracked =
        purchaseMode === "goods" &&
        (typeof selected?.isPieceTracked === "boolean"
          ? selected.isPieceTracked
          : currentMarkings.length > 0);
      const markingPatch = isPieceTracked
        ? buildMarkingQuantityPatch(currentMarkings)
        : {
            qty: currentRows[rowIndex]?.qty,
            markingNumber: "",
            markingNumbers: [],
          };
      handleRowValueChange(rowIndex, {
        productId: value,
        product: selected?.name ?? "",
        productName: selected?.name ?? "",
        name: selected?.name ?? "",
        sapCode: undefined,
        mxik: productMxik,
        unitId:
          selected?.unitId ?? (currentRows[rowIndex]?.unitId as number | null),
        unitCode: selected?.unitCode ?? null,
        unitName: selected?.unitName ?? selected?.unit ?? null,
        price: unitPrice || currentRows[rowIndex]?.price || null,
        pricePerUom: unitPrice || currentRows[rowIndex]?.pricePerUom || null,
        isPieceTracked,
        ...markingPatch,
        vatRateId:
          currentRows[rowIndex]?.vatRateId ??
          selected?.defaultVatRateId ??
          null,
        ...(Number(currentRows[rowIndex]?.productId) !== value
          ? {
              // another product: its account, not the one the row had
              debitAccountId: defaultAccounts.debitAccountId,
              debitAccountName: defaultAccounts.debitAccountName,
            }
          : {
              debitAccountId:
                currentRows[rowIndex]?.debitAccountId ??
                defaultAccounts.debitAccountId,
              debitAccountName:
                currentRows[rowIndex]?.debitAccountName ||
                (currentRows[rowIndex]?.debitAccountId == null
                  ? defaultAccounts.debitAccountName
                  : ""),
            }),
        vatAccountId:
          currentRows[rowIndex]?.vatAccountId ?? defaultAccounts.vatAccountId,
        vatAccountName:
          currentRows[rowIndex]?.vatAccountName ||
          (currentRows[rowIndex]?.vatAccountId == null
            ? defaultAccounts.vatAccountName
            : ""),
      });
      if (Number(currentRows[rowIndex]?.productId) !== value)
        void applyProductAccounts([{ rowIndex, productId: value }]);
    },
    [applyProductAccounts, defaultAccounts, handleRowValueChange, itemOptions, purchaseMode],
  );

  const openMarkingModal = useCallback(
    (rowIndex: number) => {
      setMarkingRowIndex(rowIndex);
      setMarkingInput("");
    },
    [],
  );

  const closeMarkingModal = useCallback(() => {
    setMarkingRowIndex(null);
    setMarkingInput("");
  }, []);

  const updateRowMarkings = useCallback(
    async (rowIndex: number, markingNumbers: string[]) => {
      const nextRows = linesRef.current.map((item, index) =>
        index === rowIndex
          ? { ...item, ...buildMarkingQuantityPatch(markingNumbers) }
          : item,
      );
      const nextValues = { ...formik.values, lines: nextRows };

      commitRows(nextRows);

      if (!isEdit || !purchaseId || !isDraft) return;
      // saved together with the rest only when nothing would be left out
      if (nextRows.some(isStartedIncompletePurchaseLine)) return;

      try {
        const payloadRows = nextRows.filter(isCompletePurchaseLine);
        await updatePurchase.mutateAsync({
          id: purchaseId,
          payload: toPurchaseUpdatePayload(
            nextValues,
            payloadRows,
            purchaseMode,
          ),
        });
        formik.resetForm({ values: nextValues });
      } catch (error) {
        errorHandlers(error);
      }
    },
    [
      commitRows,
      formik,
      isDraft,
      isEdit,
      purchaseId,
      purchaseMode,
      updatePurchase,
    ],
  );

  const appendMarkings = useCallback(
    async (rowIndex: number, markings: string[]) => {
      const takenInDocument = new Set(
        linesRef.current.flatMap((row) => toMarkingNumbers(row)),
      );
      const uniqueMarkings = markings.filter((marking) => {
        if (takenInDocument.has(marking)) return false;
        takenInDocument.add(marking);
        return true;
      });

      if (!uniqueMarkings.length) {
        toast.error(t("purchase.messages.duplicateMarkings"));
        return;
      }
      // cleared now: a scanner may already be sending the next code
      setMarkingInput("");

      // if this lookup fails, saving still refuses a code that is taken
      const used = await findUsedMarkings(uniqueMarkings, purchaseId).catch(() => []);
      if (used.length) {
        const [first] = used;
        toast.error(
          `${first.code} — ${
            first.docNumber
              ? t("purchase.messages.markingUsedInPurchase", { doc: first.docNumber, product: first.productName })
              : t("purchase.messages.markingUsedInSystem", { product: first.productName })
          }${used.length > 1 ? `. ${t("purchase.messages.markingUsedMore", { count: used.length - 1 })}` : ""}`,
          { duration: 7000 },
        );
      }

      const usedCodes = new Set(used.map((item) => item.code));
      // read again: other codes may have been added while this one was being looked up
      const current = toMarkingNumbers(linesRef.current[rowIndex]);
      const accepted = uniqueMarkings.filter((marking) => !usedCodes.has(marking) && !current.includes(marking));
      if (accepted.length) void updateRowMarkings(rowIndex, [...current, ...accepted]);
    },
    [purchaseId, t, updateRowMarkings],
  );

  /** A marking code is taken verbatim — it may contain commas, quotes or any other character. */
  const handleAddMarking = useCallback(() => {
    if (markingRowIndex === null) return;
    const marking = markingInput.trim();
    if (!marking) return;

    void appendMarkings(markingRowIndex, [marking]);
  }, [appendMarkings, markingInput, markingRowIndex]);

  const handleMarkingPaste = useCallback(
    (event: ClipboardEvent<HTMLInputElement>) => {
      const pastedMarkings = parseMarkingInput(
        event.clipboardData.getData("text"),
      );

      // A single code keeps the default paste so it can be reviewed before adding.
      if (pastedMarkings.length < 2 || markingRowIndex === null) return;

      event.preventDefault();
      void appendMarkings(markingRowIndex, pastedMarkings);
    },
    [appendMarkings, markingRowIndex],
  );

  const handleRemoveMarking = useCallback(
    (marking: string) => {
      if (markingRowIndex === null) return;
      const nextMarkings = toMarkingNumbers(
        linesRef.current[markingRowIndex],
      ).filter((item) => item !== marking);
      void updateRowMarkings(markingRowIndex, nextMarkings);
    },
    [markingRowIndex, updateRowMarkings],
  );

  const handleExcelDataChange = useCallback<
    Dispatch<SetStateAction<PurchaseImportRow[]>>
  >(
    (value) => {
      if (isEdit) {
        const nextRaw =
          typeof value === "function" ? value(linesRef.current) : value;
        const nextRows = ensureStablePurchaseRowKeys(
          resolveProductIds(nextRaw),
        );
        formik.setFieldValue("lines", nextRows, false);
        return;
      }

      setExcelData((prev) => {
        const nextRaw = typeof value === "function" ? value(prev) : value;
        const nextRows = ensureStablePurchaseRowKeys(
          resolveProductIds(nextRaw),
        );
        formik.setFieldValue("lines", nextRows, false);
        return nextRows;
      });
    },
    [formik, isEdit, resolveProductIds, setExcelData],
  );

  const createDefaultLine = useCallback(
    (indexId = 1) =>
      createEmptyPurchaseRow({
        indexId,
        counterpartyId: formik.values.counterpartyId,
        currencyId: formik.values.currencyId,
        purchaseMode,
        productWithCount,
      }),
    [
      formik.values.counterpartyId,
      formik.values.currencyId,
      productWithCount,
      purchaseMode,
    ],
  );

  const handleAddManualRow = useCallback(() => {
    const indexId = linesRef.current.length + 1;
    commitRows([...linesRef.current, createDefaultLine(indexId)]);
  }, [commitRows, createDefaultLine]);

  const handleClearExcelData = useCallback(() => {
    commitRows([createDefaultLine()]);
  }, [commitRows, createDefaultLine]);

  const handleDeleteRow = useCallback(
    (rowIndex: number) => {
      const nextRows = linesRef.current
        .filter((_, index) => index !== rowIndex)
        .map((item, index) => ({
          ...item,
          indexId: index + 1,
        }));
      commitRows(nextRows.length ? nextRows : [createDefaultLine()]);
    },
    [commitRows, createDefaultLine],
  );

  const handleCellCommit = useCallback(
    (rowIndex: number, dataIndex: string, rawValue: string) => {
      const currentRows = linesRef.current;

      if (!currentRows[rowIndex]) {
        return;
      }

      const nextRows = [...currentRows];
      const targetRow = { ...nextRows[rowIndex] } as PurchaseImportRow;

      if (numericImportColumns.has(dataIndex)) {
        const parsed = Number(rawValue);
        (targetRow as Record<string, unknown>)[dataIndex] = Number.isNaN(parsed)
          ? null
          : parsed;
      } else {
        (targetRow as Record<string, unknown>)[dataIndex] = rawValue;
      }

      if (dataIndex === "mxik") {
        const normalizedMxik = String(rawValue).trim();
        const selected = productByMxik.get(normalizedMxik);
        const unitPrice = getProductPrice(selected);
        const currentMarkings = toMarkingNumbers(targetRow);
        const isPieceTracked =
          purchaseMode === "goods" &&
          (typeof selected?.isPieceTracked === "boolean"
            ? selected.isPieceTracked
            : Boolean(targetRow.isPieceTracked || currentMarkings.length));
        targetRow.productId = selected?.id ?? null;
        targetRow.product = selected?.name ?? "";
        targetRow.productName = selected?.name ?? "";
        targetRow.name = selected?.name ?? "";
        targetRow.mxik = normalizedMxik;
        targetRow.sapCode = undefined;
        targetRow.unitId = selected?.unitId ?? null;
        targetRow.unitCode = selected?.unitCode ?? null;
        targetRow.unitName = selected?.unitName ?? selected?.unit ?? null;
        targetRow.price = targetRow.price || unitPrice || null;
        targetRow.pricePerUom = targetRow.pricePerUom || unitPrice || null;
        targetRow.isPieceTracked = isPieceTracked;
        if (!isPieceTracked) {
          targetRow.markingNumber = "";
          targetRow.markingNumbers = [];
          targetRow.qty = getNumber(targetRow.qty) || 1;
        } else {
          Object.assign(targetRow, buildMarkingQuantityPatch(currentMarkings));
        }
        targetRow.debitAccountId =
          targetRow.debitAccountId ?? defaultAccounts.debitAccountId;
        targetRow.debitAccountName =
          targetRow.debitAccountName ||
          (targetRow.debitAccountId == null
            ? defaultAccounts.debitAccountName
            : "");
        targetRow.vatAccountId =
          targetRow.vatAccountId ?? defaultAccounts.vatAccountId;
        targetRow.vatAccountName =
          targetRow.vatAccountName ||
          (targetRow.vatAccountId == null
            ? defaultAccounts.vatAccountName
            : "");
      }

      const previousValue = (currentRows[rowIndex] as Record<string, unknown>)[
        dataIndex
      ];
      const nextValue = (targetRow as Record<string, unknown>)[dataIndex];
      if (previousValue === nextValue && dataIndex !== "mxik") {
        return;
      }

      nextRows[rowIndex] = targetRow;
      commitRows(nextRows);
      if (dataIndex === "mxik" && targetRow.productId)
        void applyProductAccounts([{ rowIndex, productId: Number(targetRow.productId) }]);
    },
    [applyProductAccounts, commitRows, defaultAccounts, productByMxik, purchaseMode],
  );

  const isMxikValid = useCallback(
    (value: unknown) => {
      const normalized = String(value ?? "").trim();
      if (!normalized) {
        return false;
      }
      if (!data) {
        return true;
      }

      return productByMxik.has(normalized);
    },
    [data, productByMxik],
  );

  const isMxikAmbiguous = useCallback(
    (value: unknown) => ambiguousMxiks.has(String(value ?? "").trim()),
    [ambiguousMxiks],
  );

  const vatPayer = useVatPayer(formik.values.docDate);
  const tableColumns = usePurchaseImportColumns({
    columnConfig,
    enabled: optionsEnabled,
    handleCellCommit,
    handleDeleteRow,
    handleItemSelect,
    handleRowValueChange,
    isLoading,
    isMxikValid,
    isMxikAmbiguous,
    itemOptions,
    openAccountModal,
    openMarkingModal,
    purchaseMode,
    unitOptions,
    vatRateOptions,
    priceIncludesVat: formik.values.priceIncludesVat,
    vatPayer: vatPayer.isVatPayer,
  });

  useEffect(() => {
    if (!linesRef.current.some((item) => item.productId)) return;

    const withoutAccount = linesRef.current
      .map((item, rowIndex) => ({ rowIndex, productId: Number(item.productId), debit: item.debitAccountId }))
      .filter((item) => item.productId > 0 && item.debit == null);
    const updated = linesRef.current.map((item) => {
      if (!item.productId) return item;

      return {
        ...item,
        debitAccountId: item.debitAccountId ?? defaultAccounts.debitAccountId,
        debitAccountName:
          item.debitAccountName ||
          (item.debitAccountId == null ? defaultAccounts.debitAccountName : ""),
        vatAccountId: item.vatAccountId ?? defaultAccounts.vatAccountId,
        vatAccountName:
          item.vatAccountName ||
          (item.vatAccountId == null ? defaultAccounts.vatAccountName : ""),
      };
    });

    const changed = updated.some((item, index) => {
      const current = linesRef.current[index];
      return (
        item.debitAccountId !== current.debitAccountId ||
        item.debitAccountName !== current.debitAccountName ||
        item.vatAccountId !== current.vatAccountId ||
        item.vatAccountName !== current.vatAccountName
      );
    });

    if (changed) commitRows(updated);
    void applyProductAccounts(withoutAccount);
  }, [applyProductAccounts, commitRows, defaultAccounts]);

  useEffect(() => {
    const hasLoadedOptions = isSuccess && data;
    if (!hasLoadedOptions || linesRef.current.length === 0) return;

    const updated = resolveProductIds(linesRef.current);
    if (updated === linesRef.current) return;

    const timeoutId = window.setTimeout(() => commitRows(updated), 0);
    return () => window.clearTimeout(timeoutId);
  }, [commitRows, data, isSuccess, resolveProductIds]);

  const handleDeleteMissingMxiks = useCallback(() => {
    const nextRows = linesRef.current
      .filter((item) => {
        const mxik = getRowMxik(item);
        return !mxik || item.productId || knownMxiks.has(mxik);
      })
      .map((item, index) => ({ ...item, indexId: index + 1 }));
    commitRows(nextRows);
    toast.success(t("purchase.messages.missingMxiksDeleted"));
  }, [commitRows, knownMxiks, t]);

  const handleOpenMissingProductsModal = useCallback(() => {
    if (!isSuccess) {
      toast.error(t("purchase.messages.productListLoadError"));
      return;
    }

    const unresolvedRows = linesRef.current.filter(
      (item) => getRowMxik(item) && !item.productId,
    );
    const ambiguousCount = unresolvedRows.filter((item) =>
      ambiguousMxiks.has(getRowMxik(item)),
    ).length;
    const rows = Array.from(
      new Map(
        unresolvedRows
          .filter((item) => !knownMxiks.has(getRowMxik(item)))
          .map((item) => [getRowMxik(item), item] as const),
      ).values(),
    );

    if (ambiguousCount) {
      toast.error(
        t("purchase.messages.ambiguousMxik", { count: ambiguousCount }),
      );
    }
    if (!rows.length) return;

    setMissingProductRows(rows);
    setProductCreateOpen(true);
  }, [ambiguousMxiks, isSuccess, knownMxiks, t]);

  const closeProductsCreateModal = useCallback(() => {
    setProductCreateOpen(false);
    setMissingProductRows([]);
  }, []);

  const missingMxikCount = useMemo(() => {
    if (!isSuccess) return 0;

    return (
      formik.values.lines?.filter((item) => {
        const mxik = getRowMxik(item);
        return mxik && !item.productId && !knownMxiks.has(mxik);
      }).length ?? 0
    );
  }, [formik.values.lines, isSuccess, knownMxiks]);

  const hasSelectedRows = useMemo(
    () => formik.values.lines.some((item) => Boolean(item.productId)),
    [formik.values.lines],
  );

  const handlePurchaseModeChange = useCallback(
    (value: PurchaseMode) => {
      formik.setValues(
        (currentValues) => ({
          ...currentValues,
          supplierAccountId: null,
          lines: currentValues.lines.map((line) => ({
            ...line,
            debitAccountId: null,
            debitAccountName: "",
            vatAccountId: null,
            vatAccountName: "",
          })),
        }),
        false,
      );
      setPurchaseMode(value);
      setProductWithCount(value === "services");
      if (!isEdit) {
        setPurchaseModeDraft(value);
        setProductWithCountDraft(value === "services");
      }
      setSelectBoxOptions(
        toSelectBoxOptions(
          getBaseColumnConfig(value === "services", withDiscount, t),
        ),
      );
    },
    [
      isEdit,
      formik,
      setProductWithCount,
      setProductWithCountDraft,
      setPurchaseMode,
      setPurchaseModeDraft,
      t,
      withDiscount,
    ],
  );

  const totals = useMemo(
    () =>
      getPurchaseImportTotals(
        formik.values.lines ?? [],
        vatRateOptions,
        formik.values.priceIncludesVat,
      ),
    [formik.values.lines, formik.values.priceIncludesVat, vatRateOptions],
  );

  const activeMarkings = useMemo(
    () =>
      markingRowIndex === null
        ? []
        : toMarkingNumbers(formik.values.lines[markingRowIndex]),
    [formik.values.lines, markingRowIndex],
  );

  const handleConfirm = useCallback(async () => {
    if (!purchaseId || !isDraft) return;

    const ready = await ensureSavedBeforeConfirm();
    if (!ready) return;

    try {
      await confirmMutation.mutateAsync(undefined);
      toast.success(t("purchase.messages.confirmed"));
      navigate(PURCHASE_LIST_PATH);
    } catch (error) {
      if (
        handleBlocked(
          error,
          () => checkPurchaseMarkings(purchaseId),
          async (reason) => {
            await confirmMutation.mutateAsync(reason);
            toast.success(t("purchase.messages.confirmed"));
            navigate(PURCHASE_LIST_PATH);
          },
        )
      )
        return;
      errorHandlers(error);
    }
  }, [
    confirmMutation,
    handleBlocked,
    ensureSavedBeforeConfirm,
    isDraft,
    navigate,
    purchaseId,
    t,
  ]);

  const handleCommentChange = useCallback(
    (value: string) => draftFormik.setFieldValue("comment", value, false),
    [draftFormik],
  );

  const handleCancelDocument = useCallback(async () => {
    if (!purchaseId || !isDraft) return;

    try {
      await cancelMutation.mutateAsync();
      toast.success(t("purchase.messages.cancelled"));
      navigate(PURCHASE_LIST_PATH);
    } catch (error) {
      errorHandlers(error);
    }
  }, [cancelMutation, isDraft, navigate, purchaseId, t]);

  if (
    isEdit &&
    (detailQuery.isLoading ||
      !detailData ||
      isDetailModeResolving ||
      !isDetailModeReady ||
      purchaseMode !== detailPurchaseMode)
  ) {
    return (
      <div className="flex justify-center p-10">
        <Spin />
      </div>
    );
  }

  return (
    <div>
      <Form onFinish={formik.handleSubmit} layout="vertical">
        {editPosted && detailData?.statusId === 2 && (
          <Alert className="mb-3" showIcon type="warning" message={t("common.editPostedHint")} />
        )}
        {isEdit && detailData && (
          <Card className="mb-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">
                  {t("purchase.fields.docNumber")}
                </div>
                <div className="text-lg font-semibold">
                  {detailData.docNumber || detailData.id}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ProcessStatusBadge
                  statusId={detailData.statusId}
                  statusName={detailData.statusName}
                />
                <PermissionCard permission={purchasePermissions.cancel}>
                  <Button
                    danger
                    icon={<CircleX className="size-4" />}
                    loading={cancelMutation.isPending}
                    disabled={!isDraft || isSubmitting}
                    onClick={() => void handleCancelDocument()}
                  >
                    {t("common.cancel")}
                  </Button>
                </PermissionCard>
                <PermissionCard permission={purchasePermissions.confirm}>
                  <Button
                    type="primary"
                    icon={<CheckCircle2 className="size-4" />}
                    loading={confirmMutation.isPending}
                    disabled={!isDraft || isSubmitting}
                    onClick={() => void handleConfirm()}
                  >
                    {t("common.confirm")}
                  </Button>
                </PermissionCard>
              </div>
            </div>
          </Card>
        )}

        <PurchaseImportHeader
          formik={draftFormik}
          purchaseMode={purchaseMode}
        />
        <PurchaseImportMxikActions
          missingMxikCount={missingMxikCount}
          isLoading={isLoading}
          isFetching={isFetching}
          linesLength={formik.values.lines.length}
          purchaseMode={purchaseMode}
          onDeleteMissingMxiks={handleDeleteMissingMxiks}
          onOpenMissingProductsModal={handleOpenMissingProductsModal}
        />
        <PurchaseProcessingModeModal
          open={processingModeModalOpen}
          loading={isCreateProcessing}
          canConfirm={canConfirm}
          onClose={() => setProcessingModeModalOpen(false)}
          onSelect={(mode) => void handleCreateSave(mode)}
        />
        <PurchaseImportLinesSection
          columns={tableColumns}
          comment={formik.values.comment}
          counterpartyId={formik.values.counterpartyId}
          height={height}
          isFetching={isFetching}
          isLoading={isLoading}
          lines={formik.values.lines}
          formik={draftFormik}
          hasSelectedRows={hasSelectedRows}
          onAddManualRow={handleAddManualRow}
          onBack={() => navigate(-1)}
          onSave={isEdit ? undefined : () => setProcessingModeModalOpen(true)}
          saveLoading={isCreateProcessing}
          onExcelDataChange={handleExcelDataChange}
          onClearExcelData={handleClearExcelData}
          onPurchaseModeChange={handlePurchaseModeChange}
          onCommentChange={handleCommentChange}
          purchaseMode={purchaseMode}
          selectBoxOptions={selectBoxOptions}
          setSelectBoxOptions={setSelectBoxOptions}
          totals={totals}
          vatPayer={vatPayer.isVatPayer}
        />
        <PurchaseMarkingModal
          open={markingRowIndex !== null}
          value={markingInput}
          markings={activeMarkings}
          counterpartyId={formik.values.counterpartyId}
          purchaseId={purchaseId}
          productId={markingRowIndex === null ? null : (formik.values.lines[markingRowIndex]?.productId ?? null)}
          onChange={setMarkingInput}
          onPaste={handleMarkingPaste}
          onAdd={handleAddMarking}
          onRemove={handleRemoveMarking}
          onClose={closeMarkingModal}
        />
        {markingGateModal}
        <PurchaseLineAccountsModal
          open={accountRowIndex !== null}
          purchaseMode={purchaseMode}
          line={
            accountRowIndex === null
              ? null
              : (formik.values.lines[accountRowIndex] ?? null)
          }
          onClose={() => setAccountRowIndex(null)}
          onApply={handleApplyLineAccounts}
          vatPayer={vatPayer.isVatPayer}
          inputVatSeparate={inputVatSeparate}
        />
        <ProductsCreateModal
          open={productCreateOpen}
          rows={missingProductRows}
          onRowsChange={setMissingProductRows}
          onClose={closeProductsCreateModal}
          onCreated={() => {
            void refetchProducts();
          }}
        />
      </Form>
    </div>
  );
};

export default PurchaseEditor;
