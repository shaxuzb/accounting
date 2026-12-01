import { Button, Spin } from "antd";
import { Printer, ReceiptText } from "lucide-react";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@/store/hooks";
import { bankPermissions } from "../constants/permissions";
import BankReadonlyDetailsCard from "@/modules/bank/components/BankReadonlyDetailsCard";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { useGetDetailBankOperation } from "../hooks";
import AccountingEntriesButton from "@/modules/accounting/components/AccountingEntriesButton";
import DocumentContextPanel from "@/modules/accounting/components/DocumentContextPanel";

export default function BankOperationDetailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const detailQuery = useGetDetailBankOperation(id);
  const permissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);

  useEffect(() => {
    if (!detailQuery.error) return;
    errorHandlers(detailQuery.error);
  }, [detailQuery.error]);

  if (detailQuery.isLoading || !detailQuery.data) {
    return (
      <div className="flex justify-center p-10">
        <Spin />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end gap-2">
        <AccountingEntriesButton
          documentTypeId={3}
          documentId={id}
          statusId={detailQuery.data.statusId}
          icon={<ReceiptText className="size-4" />}
        >
          {t("documentContext.entries")}
        </AccountingEntriesButton>
        {/* a posted operation is changed as in 1C: re-posted on saving (open period only) */}
        {detailQuery.data.statusId === 2 && permissions.includes(bankPermissions.update) && (
          <Button onClick={() => navigate(`/main/bank/edit/${id}`, { state: { editPosted: true } })}>
            {t("common.editPosted")}
          </Button>
        )}
        {detailQuery.data.directionId === -1 && (
          <Button
            icon={<Printer className="size-4" />}
            onClick={() => navigate("payment-order")}
          >
            {t("paymentOrder.print")}
          </Button>
        )}
      </div>
      <BankReadonlyDetailsCard record={detailQuery.data} />
      {detailQuery.data.statusId === 2 && <DocumentContextPanel documentTypeId={3} documentId={id} />}
    </div>
  );
}
