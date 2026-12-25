import { Button, Spin } from "antd";
import { Copy } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import type { ReactNode } from "react";
import { useAppSelector } from "@/store/hooks";
import DocumentContractButton from "@/modules/settings/pages/contractTemplates/components/DocumentContractButton";
import DocumentFilesButton from "@/modules/documentFiles/DocumentFilesButton";
import TradePrintButton from "@/modules/documentPrint/TradePrintButton";
import CreateReturnButton from "@/modules/returns/CreateReturnButton";
import CreateCorrectionButton from "@/modules/corrections/CreateCorrectionButton";
import DocumentEsfButton from "@/modules/settings/pages/integrations/edo/components/DocumentEsfButton";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import CreatePaymentButton from "@/components/documents/CreatePaymentButton";
import { ProcessStatusBadge } from "@/components/ui/status";
import { useTranslation } from "react-i18next";
import { returnKind } from "@/modules/returns/constants";
import {
  ConfirmedSaleDocument,
  SalePricingEditor,
  SaleWarehouseConfirm,
} from "../components";
import { useGetDetailSale } from "../hooks";
import DocumentContextPanel from "@/modules/accounting/components/DocumentContextPanel";
import { getDocumentLines } from "../utils/saleDocumentLines";
import { salePermissions } from "../constants/permissions";

export default function SaleDetailPage() {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const organizationName = useAppSelector(
    (state) => state.organization.name,
  );
  const documentQuery = useGetDetailSale(id);
  const document = documentQuery.data;
  // posted or cancelled: shown as it stands, not open for pricing again
  const isConfirmed = document?.statusId === 2 || document?.statusId === 3;
  const isWarehouseConfirm = document?.statusId === 1;
  const isPricing = document?.statusId === 4;
  const documentLines = getDocumentLines(document);

  if (documentQuery.isLoading || !document) {
    return (
      <div className="flex justify-center p-10">
        <Spin />
      </div>
    );
  }

  // every state of the document can print its contract
  const withContract = (content: ReactNode) => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {/* where the document stands, and its entries once posted */}
        <span className="mr-auto">
          <ProcessStatusBadge statusId={document.statusId} statusName={document.statusName} />
        </span>
        <AccountingEntriesButton documentId={Number(document.id)} documentTypeId={2} statusId={document.statusId}>
          {t("common.accountingEntries")}
        </AccountingEntriesButton>
        {/* a posted sale is changed as in 1C: re-posted on saving (open period only) */}
        {document.statusId === 2 && permissions.includes(salePermissions.update) && (
          <Button onClick={() => navigate(`/main/sales/sale/edit/${document.id}`)}>{t("common.editPosted")}</Button>
        )}
        {document.statusId === 2 && (
          <CreatePaymentButton
            directionId={1}
            registryTypeId={2}
            docNumbers={[document.docNumber]}
            docDate={document.docDate}
            counterpartyId={document.counterpartyId}
            contractId={document.contractId}
            currencyId={document.currencyId}
            total={Number(document.finalAmount || document.totalAmount) || 0}
          />
        )}
        {document.statusId === 2 && (
          <CreateReturnButton kind={returnKind.fromCustomer} baseId={Number(document.id)} />
        )}
        {document.statusId === 2 && (
          <CreateCorrectionButton kind="sale" baseId={Number(document.id)} />
        )}
        {/* the ESF of a posted sale (1C «Счет-фактура выданный») */}
        {document.statusId === 2 && (
          <DocumentEsfButton kind="sale" documentId={Number(document.id)} />
        )}
        {permissions.includes(salePermissions.create) && (
          <Button icon={<Copy className="size-4" />} onClick={() => navigate(`/main/sales/sale/add?copy=${document.id}`)}>
            {t("sale.copy")}
          </Button>
        )}
        <DocumentFilesButton source="sale" documentId={Number(document.id)} canEdit={permissions.includes(salePermissions.update)} />
        <TradePrintButton source="sale" documentId={Number(document.id)} />
        <DocumentContractButton
          kind="sale"
          documentId={document.id}
          documentNumber={document.docNumber}
        />
      </div>
      {content}
      {/* 1C «По договору … долг»: what the document settled and the counterparty's debt before and after */}
      {document.statusId === 2 && <DocumentContextPanel documentTypeId={2} documentId={document.id} />}
    </div>
  );

  if (isConfirmed) {
    return withContract(
      <ConfirmedSaleDocument
        document={document}
        lines={documentLines}
        loading={documentQuery.isFetching}
        organizationName={organizationName}
      />,
    );
  }

  if (isWarehouseConfirm) {
    return withContract(<SaleWarehouseConfirm key={document.id} document={document} />);
  }

  if (isPricing) {
    return withContract(
      <SalePricingEditor
        document={document}
        lines={documentLines}
        loading={documentQuery.isFetching}
        organizationName={organizationName}
      />,
    );
  }

  return withContract(
    <SalePricingEditor
      document={document}
      lines={documentLines}
      loading={documentQuery.isFetching}
      organizationName={organizationName}
    />,
  );
}
