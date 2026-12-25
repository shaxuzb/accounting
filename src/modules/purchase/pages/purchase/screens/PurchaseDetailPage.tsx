import { ReceiptText } from "lucide-react";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import PurchaseEsfButton from "../components/PurchaseEsfButton";
import { useVatPayer } from "@/shared/hooks/useVatPayer";
import CreateReturnButton from "@/modules/returns/CreateReturnButton";
import CreateCorrectionButton from "@/modules/corrections/CreateCorrectionButton";
import CreatePaymentButton from "@/components/documents/CreatePaymentButton";
import CreateExtraCostButton from "@/modules/extraCosts/CreateExtraCostButton";
import CreateCustomsButton from "@/modules/customs/CreateCustomsButton";
import { returnKind } from "@/modules/returns/constants";
import { useParams } from "react-router";
import DocumentContextPanel from "@/modules/accounting/components/DocumentContextPanel";
import Card from "@/components/ui/card/Card";
import {
  Building2,
  CalendarDays,
  CircleDollarSign,
  FileText,
  Menu,
  Package,
  WalletCards,
  Wrench,
} from "lucide-react";

import { Button, Popconfirm, Table, type TableColumnType } from "antd";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import PermissionCard from "@/components/ui/card/PermissionCard";
import ProcessStatusBadge from "@/components/ui/status/ProcessStatusBadge";
import type {
  PurchaseDetailLine,
  PurchaseDetailLineItem,
  PurchaseDetailServiceLine,
} from "@/modules/purchase/pages/purchase/types/type";
import { ProductStockSerialModal } from "@/modules/warehouse/pages/warehouse/components";
import type { ProductStockSerial } from "@/modules/warehouse/pages/warehouse/types/type";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { customDate, generateKeyTable, numberSpacing, contractLabel } from "@/utils/utils";
import { purchasePermissions } from "../constants/permissions";
import { useCancelPurchase } from "../hooks/useCancelPurchase";
import { useConfirmPurchase } from "../hooks/useConfirmPurchase";
import { usePurchaseMarkingGate } from "../hooks/usePurchaseMarkingGate";
import { checkPurchaseMarkings } from "../markingCheck";
import { useGetDetailPurchase } from "../hooks/useGetDetailPurchase";
import LineClampCell from "@/components/widget/text/LineClampCell";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";
import PurchaseEditor from "./PurchaseEditorPage";
import { useAppSelector } from "@/store/hooks";
import DocumentContractButton from "@/modules/settings/pages/contractTemplates/components/DocumentContractButton";
import DocumentFilesButton from "@/modules/documentFiles/DocumentFilesButton";
import TradePrintButton from "@/modules/documentPrint/TradePrintButton";
import {
  DocumentSummary,
  DocumentSummaryItem,
} from "@/components/ui/card/DocumentSummary";

const toFiniteNumber = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getMarkedLineItems = (
  line?: PurchaseDetailLine | null,
): PurchaseDetailLineItem[] =>
  (line?.items ?? []).filter((item) => Boolean(item.markingNumber?.trim()));

const getLineMarkingCount = (line?: PurchaseDetailLine | null) => {
  const actualMarkingCount = getMarkedLineItems(line).length;
  const serverMarkingCount = (line?.items ?? []).reduce(
    (count, item) => count + toFiniteNumber(item.markingCount),
    0,
  );
  return Math.max(actualMarkingCount, serverMarkingCount);
};

const PurchaseDetailPage = () => {
  const params = useParams();
  const { t } = useTranslation();
  const lang = useAppSelector((state) => state.lang.lang);
  const canUpdate = useAppSelector((state) =>
    (state.auth.user?.user.permissions ?? []).includes(
      purchasePermissions.update,
    ),
  );
  const [selectedLine, setSelectedLine] = useState<PurchaseDetailLine | null>(
    null,
  );
  const { data, isLoading, isFetching } = useGetDetailPurchase(
    Number(params.id),
  );
  const confirmMutation = useConfirmPurchase(Number(params.id));
  const { handleBlocked, markingGateModal } = usePurchaseMarkingGate();
  const cancelMutation = useCancelPurchase(Number(params.id));
  const isDraft = data?.statusId === 1;
  const isPosted = data?.statusId === 2;
  const [editingPosted, setEditingPosted] = useState(false);
  const currency = data?.currencyName || "UZS";
  const documentAmount = data?.finalAmount || data?.totalAmount || 0;
  // a non-payer's supplier VAT went into the cost, not to 4410
  const vatPayer = useVatPayer(data?.docDate);
  const productTotals = useMemo(() => {
    const totals = (data?.lines ?? []).reduce(
      (accumulator, line) => {
        const quantity = toFiniteNumber(line.quantity);
        const unitPrice = toFiniteNumber(line.unitPrice);
        const amount = toFiniteNumber(line.amount) || quantity * unitPrice;
        const vatAmount = toFiniteNumber(line.vatAmount);
        const totalAmount =
          toFiniteNumber(line.totalAmount) || amount + vatAmount;

        accumulator.quantity += quantity;
        accumulator.amount += amount;
        accumulator.vatAmount += vatAmount;
        accumulator.totalAmount += totalAmount;
        return accumulator;
      },
      { quantity: 0, amount: 0, vatAmount: 0, totalAmount: 0 },
    );

    return {
      ...totals,
      averageUnitPrice:
        totals.quantity > 0 ? totals.amount / totals.quantity : 0,
    };
  }, [data?.lines]);
  const hasProductLines = Boolean(data?.lines?.length);
  const serviceTotal = useMemo(
    () =>
      (data?.serviceLines ?? []).reduce(
        (sum, line) => sum + toFiniteNumber(line.price),
        0,
      ),
    [data?.serviceLines],
  );

  const selectedLineItems = useMemo<ProductStockSerial[]>(() => {
    if (!selectedLine) return [];

    return getMarkedLineItems(selectedLine).map((item, index) => ({
      id: item.id ?? index + 1,
      productId:
        item.productId ??
        selectedLine.productId ??
        selectedLine.productTableId,
      productName: selectedLine.productName,
      serialNumber: item.serialNumber,
      markingNumber: item.markingNumber,
    }));
  }, [selectedLine]);
  const tableColumnLabels: TableColumnType<PurchaseDetailLine>[] = [
    {
      dataIndex: "indexId",
      title: t("app.fields.marking"),
      align: "center",
      width: 110,
      render: (_, record) => {
        const canLoadMarkings = getMarkedLineItems(record).length > 0;
        const markingCount = getLineMarkingCount(record);
        return (
          <Button
            shape="circle"
            icon={<Menu className="size-4" />}
            disabled={!canLoadMarkings}
            onClick={() => {
              if (!canLoadMarkings) return;
              setSelectedLine(record);
            }}
            title={
              canLoadMarkings
                ? t("purchase.actions.viewMarkings")
                : t("purchase.actions.noMarkingData")
            }
          >
            {markingCount || ""}
          </Button>
        );
      },
    },
    {
      dataIndex: "productName",
      title: t("purchase.fields.product"),
      render: (value, record) => (
        <OpenRecordLink path={selectListEndpoints.productsSelectList} id={record.productId}>
          {value}
        </OpenRecordLink>
      ),
    },
    // {
    //   dataIndex: "markingNumber",
    //   title: t("purchase.fields.mxik"),
    //   width: 10,
    //   render: (value) => <LineClampCell text={value} />,
    // },
    {
      dataIndex: "quantity",
      title: t("purchase.fields.quantity"),
      align: "center",
    },
    {
      dataIndex: "price",
      title: t("purchase.fields.unitPrice"),
      align: "center",
      render: (_, record) => numberSpacing(record.unitPrice),
    },
    {
      dataIndex: "amount",
      title: t("app.fields.amount"),
      align: "center",
      render: (val) => numberSpacing(val),
    },
    {
      dataIndex: "vatRateName",
      title: t("settings.fields.vatRate"),
      align: "center",
    },
    {
      dataIndex: "vatAmount",
      title: vatPayer.isVatPayer
        ? t("purchase.fields.vatAmount")
        : t("purchase.fields.vatIntoCost"),
      align: "center",
      render: (val) => numberSpacing(val),
    },

    {
      dataIndex: "totalAmount",
      title: t("common.total"),
      align: "center",
      render: (val) => numberSpacing(val),
    },
  ];
  const serviceLineColumns: TableColumnType<PurchaseDetailServiceLine>[] = [
    {
      dataIndex: "indexId",
      title: t("common.rowNumber"),
      align: "center",
      width: 70,
    },
    {
      dataIndex: "serviceName",
      title: t("purchase.fields.serviceName"),
      render: (value, record) => (
        <LineClampCell text={value || record.name} />
      ),
    },
    {
      dataIndex: "expenseAccountName",
      title: t("purchase.fields.expenseAccount"),
      width: 180,
      render: (value, record) => (
        <LineClampCell text={value || record.accountName || record.accountId} />
      ),
    },
    {
      dataIndex: "price",
      title: t("app.fields.amount"),
      align: "right",
      width: 160,
      render: (value) => numberSpacing(value, undefined, true),
    },
  ];
  // useChangeSelectType("disabled");
  if (isDraft && canUpdate) {
    return <PurchaseEditor purchaseId={Number(params.id)} />;
  }
  // a posted purchase changed as in 1C: re-posted on saving (open period only)
  if (isPosted && canUpdate && editingPosted) {
    return <PurchaseEditor purchaseId={Number(params.id)} editPosted onDone={() => setEditingPosted(false)} />;
  }
  return (
    <div className="">
      {markingGateModal}
      <div className="mt-2 space-y-2.5">
        <DocumentSummary>
          <DocumentSummaryItem
            icon={<Building2 size={24} strokeWidth={1.8} />}
            label={t("app.fields.organization")}
            value={data?.organizationName || "-"}
          />
          <DocumentSummaryItem
            icon={<FileText size={24} strokeWidth={1.8} />}
            label={t("app.fields.document")}
            value={data?.docNumber || `#${data?.id ?? "-"}`}
          />
          <DocumentSummaryItem
            icon={<CalendarDays size={24} strokeWidth={1.8} />}
            label={t("payroll.fields.docDate")}
            value={data?.docDate ? customDate(data.docDate) : "-"}
          />
          <DocumentSummaryItem
            icon={<CircleDollarSign size={24} strokeWidth={1.8} />}
            label={t("app.fields.currency")}
            value={currency}
          />
          <DocumentSummaryItem
            icon={<WalletCards size={24} strokeWidth={1.8} />}
            label={t("app.fields.documentAmount")}
            value={`${numberSpacing(documentAmount, undefined, true)} ${currency}`}
            emphasized
          />
        </DocumentSummary>

        <Card className="border border-border p-3">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div className="min-w-0">
              <div className="text-xs text-secondary-text">
                {t("products.fields.supplier")}</div>
              <div className="truncate text-sm font-semibold text-text">
                <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={data?.counterpartyId}>
                  {data?.counterpartyName || "-"}
                </OpenRecordLink>
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-xs text-secondary-text">{t("purchase.fields.warehouse")}</div>
              <div className="truncate text-sm font-semibold text-text">
                <OpenRecordLink path={selectListEndpoints.warehousesSelectList} id={data?.warehouseId}>
                  {data?.warehouseName || "-"}
                </OpenRecordLink>
              </div>
            </div>
            {data?.contractNumber && (
              <div className="min-w-0">
                <div className="text-xs text-secondary-text">{t("bank.fields.contract")}</div>
                <div className="truncate text-sm font-semibold text-text">
                  <OpenRecordLink path={selectListEndpoints.contractsSelectList} id={data.contractId}>
                    {contractLabel(data.contractNumber, data.contractDate, lang)}
                  </OpenRecordLink>
                </div>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs text-secondary-text">{t("settings.fields.description")}</div>
              <div className="truncate text-sm text-text">
                {data?.comment || t("app.common.noData")}
              </div>
            </div>
            <ProcessStatusBadge
              statusId={data?.statusId}
              statusName={data?.statusName}
            />
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              {data && <AccountingEntriesButton documentTypeId={1} documentId={data.id} statusId={data.statusId} icon={<ReceiptText className="size-4" />}>
              {t("documentContext.entries")}
            </AccountingEntriesButton>}
              {data && <PurchaseEsfButton purchaseId={data.id} />}
              {data && <DocumentFilesButton source="purchase" documentId={Number(data.id)} canEdit={canUpdate} />}
              {data && <TradePrintButton source="purchase" documentId={Number(data.id)} />}
              {data && (
                <DocumentContractButton
                  kind="purchase"
                  documentId={data.id}
                  documentNumber={data.externalDocNumber || data.docNumber}
                />
              )}
              {isDraft && (
                <PermissionCard permission={purchasePermissions.confirm}>
                  <Button
                    type="primary"
                    loading={confirmMutation.isPending}
                    onClick={async () => {
                      try {
                        await confirmMutation.mutateAsync(undefined);
                        toast.success(t("purchase.messages.confirmed"));
                      } catch (error) {
                        if (
                          !handleBlocked(
                            error,
                            () => checkPurchaseMarkings(Number(params.id)),
                            async (reason) => {
                              await confirmMutation.mutateAsync(reason);
                              toast.success(t("purchase.messages.confirmed"));
                            },
                          )
                        )
                          errorHandlers(error);
                      }
                    }}
                  >
                    {t("common.confirm")}</Button>
                </PermissionCard>
              )}
              {isDraft && (
                <PermissionCard permission={purchasePermissions.cancel}>
                  <Button
                    danger
                    loading={cancelMutation.isPending}
                    onClick={async () => {
                      try {
                        await cancelMutation.mutateAsync();
                        toast.success(t("purchase.messages.cancelled"));
                      } catch (error) {
                        errorHandlers(error);
                      }
                    }}
                  >
                    {t("common.cancel")}</Button>
                </PermissionCard>
              )}
              {isPosted && data && canUpdate && (
                <Button onClick={() => setEditingPosted(true)}>{t("common.editPosted")}</Button>
              )}
              {isPosted && data && (
                <CreatePaymentButton
                  directionId={-1}
                  registryTypeId={1}
                  docNumbers={[data.docNumber, data.externalDocNumber]}
                  docDate={data.docDate}
                  counterpartyId={data.counterpartyId}
                  contractId={data.contractId}
                  currencyId={data.currencyId}
                  total={Number(data.finalAmount || data.totalAmount) || 0}
                />
              )}
              {isPosted && data && (
                <CreateReturnButton kind={returnKind.toSupplier} baseId={Number(data.id)} />
              )}
              {isPosted && data && <CreateCorrectionButton kind="purchase" baseId={Number(data.id)} />}
              {isPosted && data && <CreateExtraCostButton purchaseId={Number(data.id)} />}
              {isPosted && data && <CreateCustomsButton purchaseId={Number(data.id)} />}
              {/* a posted purchase is cancelled by storno: entries reversed, goods out of stock */}
              {isPosted && (
                <PermissionCard permission={purchasePermissions.cancel}>
                  <Popconfirm
                    title={t("purchase.actions.cancelPosted")}
                    description={<div className="max-w-80">{t("purchase.messages.cancelPostedConfirm")}</div>}
                    okButtonProps={{ danger: true, loading: cancelMutation.isPending }}
                    onConfirm={async () => {
                      try {
                        await cancelMutation.mutateAsync();
                        toast.success(t("purchase.messages.cancelled"));
                      } catch (error) {
                        errorHandlers(error);
                      }
                    }}
                  >
                    <Button danger loading={cancelMutation.isPending}>
                      {t("purchase.actions.cancelPosted")}
                    </Button>
                  </Popconfirm>
                </PermissionCard>
              )}
            </div>
          </div>
        </Card>

        {/* Products List Card */}
        <Card className="">
          <div className="mb-3 flex items-center gap-2 px-1 text-sm font-semibold text-text">
            <Package className="size-4 text-primary" />
            <span>{t("products.title")}</span>
          </div>
          <Table
            dataSource={generateKeyTable(data?.lines, "id")}
            rowKey="key"
            pagination={false}
            scroll={{
              x: "max-content",
              y: "calc(100vh - 280px)",
            }}
            loading={isLoading || isFetching}
            columns={tableColumnLabels}
            size="small"
            summary={
              hasProductLines
                ? () => (
                    <Table.Summary fixed>
                      <Table.Summary.Row className="bg-primary-bg [&>td]:font-semibold">
                        <Table.Summary.Cell index={0} align="center">
                          {t("common.total")}
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1} />
                        <Table.Summary.Cell index={2} align="center">
                          <span className="tabular-nums">
                            {numberSpacing(
                              productTotals.quantity,
                              undefined,
                              true,
                            )}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={3} align="center">
                          <span className="tabular-nums">
                            {numberSpacing(
                              productTotals.averageUnitPrice,
                              undefined,
                              true,
                            )}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={4} align="center">
                          <span className="tabular-nums">
                            {numberSpacing(productTotals.amount, undefined, true)}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={5} align="center">
                          —
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={6} align="center">
                          <span className="tabular-nums">
                            {numberSpacing(
                              productTotals.vatAmount,
                              undefined,
                              true,
                            )}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell
                          index={7}
                          align="center"
                          className="bg-primary/5! text-primary!"
                        >
                          <span className="tabular-nums">
                            {numberSpacing(
                              productTotals.totalAmount,
                              undefined,
                              true,
                            )}
                          </span>
                        </Table.Summary.Cell>
                      </Table.Summary.Row>
                    </Table.Summary>
                  )
                : undefined
            }
            // summary={(pageData) => {
            //   const totals = pageData.reduce(
            //     (acc, { pricePerUom, qty, currencyId, discountPercent }) => {
            //       const amount = pricePerUom * qty;
            //       const amountDiscount =
            //         (pricePerUom * qty * (100 - discountPercent)) / 100;

            //       if (currencyId === 1) {
            //         acc.totalPriceUzs += amount;
            //         acc.totalDiscountPriceUzs += amountDiscount;
            //       }
            //       if (currencyId === 2) {
            //         acc.totalPriceUsd += amount;
            //         acc.totalDiscountPriceUsd += amountDiscount;
            //       }

            //       return acc;
            //     },
            //     {
            //       totalPriceUzs: 0,
            //       totalPriceUsd: 0,
            //       totalDiscountPriceUzs: 0,
            //       totalDiscountPriceUsd: 0,
            //     },
            //   );

            //   const {
            //     totalPriceUzs,
            //     totalPriceUsd,
            //     totalDiscountPriceUsd,
            //     totalDiscountPriceUzs,
            //   } = totals;

            //   return (
            //     <Table.Summary fixed>
            //       <Table.Summary.Row className="[&>td]:!py-1 [&>td]:font-semibold !rounded-4xl">
            //         <Table.Summary.Cell
            //           className="text-center"
            //           colSpan={2}
            //           index={0}
            //         />
            //         <Table.Summary.Cell colSpan={3} align="center" index={1}>
            //           {t("purchase.fields.total")}
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell
            //           className="text-center"
            //           align="center"
            //           colSpan={3}
            //           index={3}
            //         >
            //           {t("purchase.fields.discount")}
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell className="text-center" index={2} />
            //       </Table.Summary.Row>
            //       <Table.Summary.Row className="[&>td]:!py-0 [&>td]:font-semibold !rounded-4xl">
            //         <Table.Summary.Cell
            //           className="text-center"
            //           index={0}
            //           colSpan={2}
            //         />
            //         <Table.Summary.Cell
            //           align="center"
            //           className="!text-nowrap !p-0"
            //           colSpan={3}
            //           index={1}
            //         >
            //           <span>{numberSpacingWithCurrency(totalPriceUzs, 1)}</span>
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell
            //           align="center"
            //           className="!text-nowrap"
            //           colSpan={3}
            //           index={3}
            //         >
            //           <span>
            //             {numberSpacingWithCurrency(totalDiscountPriceUzs, 1)}
            //           </span>
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell className="text-center" index={2} />
            //       </Table.Summary.Row>
            //       <Table.Summary.Row className="[&>td]:!py-0 [&>td]:font-semibold !rounded-4xl">
            //         <Table.Summary.Cell
            //           className="text-center"
            //           index={0}
            //           colSpan={2}
            //         />
            //         <Table.Summary.Cell align="center" colSpan={3} index={1}>
            //           <span>{numberSpacingWithCurrency(totalPriceUsd, 2)}</span>
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell align="center" colSpan={3} index={3}>
            //           <span>
            //             {numberSpacingWithCurrency(totalDiscountPriceUsd, 2)}
            //           </span>
            //         </Table.Summary.Cell>
            //         <Table.Summary.Cell className="text-center" index={2} />
            //       </Table.Summary.Row>
            //     </Table.Summary>
            //   );
            // }}
          />
        </Card>
        {!!data?.serviceLines?.length && (
          <Card className="">
            <div className="mb-3 flex items-center gap-2 px-1 text-sm font-semibold text-text">
              <Wrench className="size-4 text-primary" />
              <span>{t("loading.services")}</span>
            </div>
            <Table
              dataSource={generateKeyTable(data.serviceLines)}
              pagination={false}
              scroll={{ x: "max-content" }}
              loading={isLoading || isFetching}
              columns={serviceLineColumns}
              size="small"
              summary={() => (
                <Table.Summary>
                  <Table.Summary.Row className="bg-primary-bg [&>td]:font-semibold">
                    <Table.Summary.Cell index={0} colSpan={3} align="right">
                      {t("common.total")}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell
                      index={3}
                      align="right"
                      className="bg-primary/5! text-primary!"
                    >
                      <span className="tabular-nums">
                        {numberSpacing(serviceTotal, undefined, true)}
                      </span>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              )}
            />
          </Card>
        )}
      </div>
      {/* 1C «По договору … долг»: what the document settled and the counterparty's debt before and after */}
      {data && isPosted && <DocumentContextPanel documentTypeId={1} documentId={data.id} />}
      <ProductStockSerialModal
        open={Boolean(selectedLine)}
        title={selectedLine?.productName || t("app.fields.marking")}
        items={selectedLineItems}
        loading={false}
        onClose={() => setSelectedLine(null)}
      />
    </div>
  );
};

export default PurchaseDetailPage;
