import { Button, Dropdown } from "antd";
import { Banknote, ChevronDown, Landmark, Wallet } from "lucide-react";
import dayjs from "dayjs";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { $axiosPrivate } from "@/services/AxiosService";
import type { MoneyOperationKind } from "@/shared/moneyOperationKinds";
import type { OpenSettlementDocument } from "@/components/fields/SettlementDocumentSelect";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

interface MoneyPlace {
  id: number;
  currencyId: number;
  isMain?: boolean;
}

/** cmn_money_operation_kind codes: what a customer pays us, what we pay a supplier. */
const KIND_CODE = { 1: "CUSTOMER_PAYMENT", [-1]: "SUPPLIER_PAYMENT" } as const;
const BY_DOCUMENT = 2;

interface Props {
  /** 1: a sale, the customer pays us; -1: a purchase, we pay the supplier. */
  directionId: 1 | -1;
  /** The document's type in the document registry (1 purchase, 2 sale). */
  registryTypeId: number;
  docNumbers: (string | null | undefined)[];
  docDate: string;
  counterpartyId: number | null | undefined;
  contractId?: number | null;
  currencyId?: number | null;
  total: number;
}

/**
 * 1C «Ввести на основании → Платежное поручение / Приходный (расходный) кассовый ордер»: a bank
 * operation or a cash order opened with the counterparty, contract and what is still owed on this
 * document, and the document named as the one it settles.
 */
export default function CreatePaymentButton({
  directionId,
  registryTypeId,
  docNumbers,
  docDate,
  counterpartyId,
  contractId,
  currencyId,
  total,
}: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!counterpartyId) return null;

  const open = async (channel: "bank" | "cash") => {
    setBusy(true);
    try {
      const kindDirection = directionId === 1 ? 1 : 2;
      const [kinds, settlement, places] = await Promise.all([
        $axiosPrivate
          .get<MoneyOperationKind[]>("money-operation-kinds", { params: { channel, direction: kindDirection } })
          .then((r) => r.data),
        $axiosPrivate
          .get<{ enabled: boolean; items: OpenSettlementDocument[] }>("register/settlement-documents/open", {
            params: { CounterpartyId: counterpartyId, DirectionId: directionId, CurrencyId: currencyId ?? undefined },
          })
          .then((r) => r.data)
          .catch(() => ({ enabled: false, items: [] as OpenSettlementDocument[] })),
        // 1C puts the organization's main bank account (main cash box) in a new payment
        $axiosPrivate
          .get<MoneyPlace[]>(channel === "bank" ? "manuals/org-bank-accounts" : "manuals/cash-boxes")
          .then((r) => r.data)
          .catch(() => [] as MoneyPlace[]),
      ]);
      const sameCurrency = places.filter((p) => p.currencyId === (currencyId ?? 1));
      const place = sameCurrency.find((p) => p.isMain) ?? (sameCurrency.length === 1 ? sameCurrency[0] : undefined);
      const kind = kinds.find((k) => k.code === KIND_CODE[directionId]);
      const numbers = docNumbers.map((n) => String(n ?? "").trim()).filter(Boolean);
      const day = dayjs(docDate).format("YYYY-MM-DD");
      // the registry entry of this very document, with what is still owed on it
      const own = settlement.items.find(
        (item) =>
          item.documentTypeId === registryTypeId &&
          numbers.includes(String(item.docNumber).trim()) &&
          dayjs(item.docDate).format("YYYY-MM-DD") === day,
      );
      const amount = Math.round((own ? own.debt : total) * 100) / 100;
      // 1C writes what the money is for: «Оплата по реализации № … от …»
      const basis = t(directionId === 1 ? "createPayment.basisSale" : "createPayment.basisPurchase", {
        number: numbers[0] ?? "",
        date: dayjs(docDate).format("DD.MM.YYYY"),
      });
      const prefill = {
        operationKindId: kind?.id ?? null,
        offsetAccountId: kind?.defaultOffsetAccount?.id ?? null,
        counterpartyId,
        contractId: contractId ?? null,
        currencyId: currencyId ?? 1,
        amount: amount > 0 ? amount : null,
        ...(place ? { [channel === "bank" ? "bankAccountId" : "cashBoxId"]: place.id } : {}),
        ...(settlement.enabled && own ? { debtSettlementMode: BY_DOCUMENT, relatedDocumentId: own.id } : {}),
      };
      if (channel === "bank")
        navigate("/main/bank/add", {
          state: { prefill: { ...prefill, comment: basis, directionId, operationTypeId: directionId === 1 ? 1 : 2 } },
        });
      else
        navigate(`/main/cash-operationses/cash-documents/${directionId === 1 ? "pko" : "rko"}/add`, {
          state: { prefill: { ...prefill, basis } },
        });
    } catch (error) {
      errorHandlers(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dropdown
      trigger={["click"]}
      disabled={busy}
      menu={{
        items: [
          { key: "bank", icon: <Landmark className="size-4" />, label: t("createPayment.bank"), onClick: () => open("bank") },
          {
            key: "cash",
            icon: <Wallet className="size-4" />,
            label: t(directionId === 1 ? "createPayment.cashIn" : "createPayment.cashOut"),
            onClick: () => open("cash"),
          },
        ],
      }}
    >
      <Button loading={busy} icon={<Banknote className="size-4" />}>
        {t(directionId === 1 ? "createPayment.receive" : "createPayment.pay")}
        <ChevronDown className="size-3.5" />
      </Button>
    </Dropdown>
  );
}
