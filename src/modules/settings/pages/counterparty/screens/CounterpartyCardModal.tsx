import { lazy, Suspense, useCallback, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { Button, Empty, Modal, Spin, Table, Tabs, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { FileText, Plus, RefreshCw } from "lucide-react";

import { useAppSelector } from "@/store/hooks";
import { numberSpacing } from "@/utils/utils";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { useReconciliationAct } from "@/modules/accountings/pages/analytic-reports/api";
import { counterpartybankaccountService } from "@/modules/settings/pages/counterpartybankaccount/api";
import { counterpartybankaccountPermissions } from "@/modules/settings/pages/counterpartybankaccount/constants/permissions";
import type { Counterpartybankaccount } from "@/modules/settings/pages/counterpartybankaccount/types/type";
import { counterpartycontactService } from "@/modules/settings/pages/counterpartycontact/api";
import { counterpartyContactPermissions } from "@/modules/settings/pages/counterpartycontact/constants/permissions";
import type { CounterpartyContact } from "@/modules/settings/pages/counterpartycontact/types/type";
import { contractService } from "@/modules/contract/services/contractService";
import { contractPermissions } from "@/modules/contract/constants/permissions";
import type { Contract } from "@/modules/contract/types/type";
import { useGetDetailCounteryParty } from "../hooks";
import CounterpartyAddEditPage from "./CounterpartyAddEditPage";

const BankAccountForm = lazy(
  () => import("@/modules/settings/pages/counterpartybankaccount/screens/CounterpartyBankAccountAddEditPage"),
);
const ContactForm = lazy(
  () => import("@/modules/settings/pages/counterpartycontact/screens/CounterpartyContactAddEditPage"),
);
const ContractForm = lazy(() => import("@/modules/contract/screens/ContractAddEditPage"));

/** Where a related record's form stands: none, a new one, or the one with this id. */
type Opened = { kind: "account" | "contact" | "contract"; id: number | null } | null;

const LIST_SIZE = 200;
/** Settlements are read from the very start, as 1C's «Долг контрагента» is the whole balance. */
const SETTLEMENTS_FROM = "2000-01-01";

interface CounterpartyCardModalProps {
  open: boolean;
  id: number;
  onClose: () => void;
  /** What the card was opened to settle, shown over its tabs. */
  notice?: ReactNode;
}

/**
 * The counterparty's card, opened in place from a field or a list (1C: the card of «Контрагенты»
 * with «Общие», «Адреса и телефоны», «Контактные лица», «Счета и договоры» and the debt below):
 * the card's own fields, its contact persons, bank accounts and contracts — each opened and added
 * right here — and the settlements: who owes whom and the last document that moved it.
 */
export default function CounterpartyCardModal({ open, id, onClose, notice }: CounterpartyCardModalProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const permissions = useAppSelector((state) => state.auth?.user?.user?.permissions) ?? [];
  const can = (code: string) => permissions.includes(code);
  const { data: counterparty, isError: missing, isLoading: loadingCard } = useGetDetailCounteryParty(id);
  const [dirty, setDirty] = useState(false);
  const [opened, setOpened] = useState<Opened>(null);
  const [tab, setTab] = useState("general");

  const accounts = useQuery({
    queryKey: ["counterparty-card", id, "accounts"],
    queryFn: () => counterpartybankaccountService.list({ counterpartyId: id, pageSize: LIST_SIZE }),
    enabled: open && can(counterpartybankaccountPermissions.view),
  });
  const contacts = useQuery({
    queryKey: ["counterparty-card", id, "contacts"],
    queryFn: () =>
      counterpartycontactService.list(new URLSearchParams({ counterpartyId: String(id), pageSize: String(LIST_SIZE) })),
    enabled: open && can(counterpartyContactPermissions.view),
  });
  const contracts = useQuery({
    queryKey: ["counterparty-card", id, "contracts"],
    queryFn: () => contractService.list({ counterpartyId: id, pageSize: LIST_SIZE }),
    enabled: open && can(contractPermissions.view),
  });
  const today = useMemo(() => dayjs().format("YYYY-MM-DD"), []);
  const settlements = useReconciliationAct(
    { counterpartyId: id, contractId: null, dateFrom: SETTLEMENTS_FROM, dateTo: today },
    open,
  );

  const handleDirty = useCallback((value: boolean) => setDirty(value), []);

  // 1C asks before a changed card shuts
  const close = () => {
    if (!dirty) {
      onClose();
      return;
    }
    Modal.confirm({
      title: t("counterpartyCard.unsavedTitle"),
      content: t("counterpartyCard.unsavedText"),
      okText: t("counterpartyCard.closeWithoutSaving"),
      cancelText: t("common.cancel"),
      onOk: onClose,
    });
  };

  const closeRelated = () => {
    setOpened(null);
    void queryClient.invalidateQueries({ queryKey: ["counterparty-card", id] });
  };

  const rows = settlements.data?.rows ?? [];
  const last = rows.length > 0 ? rows[rows.length - 1] : null;
  // 1C keeps the two debts apart: the counterparty's (its debit balances) and ours (an advance received)
  const receivable = settlements.data?.receivable ?? Math.max(settlements.data?.closingBalance ?? 0, 0);
  const payable = settlements.data?.payable ?? Math.max(-(settlements.data?.closingBalance ?? 0), 0);
  const byAccount = (positive: boolean) =>
    (settlements.data?.accounts ?? [])
      .filter((x) => (positive ? x.balance > 0 : x.balance < 0))
      .map((x) => `${x.accountNumber} ${x.accountName}: ${numberSpacing(Math.abs(x.balance))}`)
      .join("\n");

  const documentLink = (typeId: number, documentId: number, text: ReactNode) => {
    const route = documentRoute(typeId, documentId);
    return route ? (
      <Link to={route} onClick={close} className="text-blue-600 hover:underline">
        {text}
      </Link>
    ) : (
      <span>{text}</span>
    );
  };

  const settlementsBlock = (
    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-700 dark:bg-gray-800/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1 text-sm">
          {settlements.isError ? (
            <span className="text-gray-500">{t("counterpartyCard.settlementsUnavailable")}</span>
          ) : settlements.isLoading ? (
            <Spin size="small" />
          ) : (
            <>
              <div>
                <span className="text-gray-500">{t("counterpartyCard.lastDocument")}: </span>
                {last
                  ? documentLink(
                      last.documentTypeId,
                      last.documentId,
                      `${last.documentType ?? ""} № ${last.number ?? ""} ${dayjs(last.date).format("DD.MM.YYYY")}`,
                    )
                  : t("counterpartyCard.noDocuments")}
              </div>
              {receivable > 0 && (
                <Tooltip title={<span className="whitespace-pre-line">{byAccount(true)}</span>}>
                  <div className="w-fit font-semibold text-red-600">
                    {t("counterpartyCard.owesUs", { amount: numberSpacing(receivable) })}
                  </div>
                </Tooltip>
              )}
              {payable > 0 && (
                <Tooltip title={<span className="whitespace-pre-line">{byAccount(false)}</span>}>
                  <div className="w-fit font-semibold text-orange-600">
                    {t("counterpartyCard.weOwe", { amount: numberSpacing(payable) })}
                  </div>
                </Tooltip>
              )}
              {receivable === 0 && payable === 0 && <div className="text-gray-600">{t("counterpartyCard.noDebt")}</div>}
            </>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Tooltip title={t("counterpartyCard.refresh")}>
            <Button
              icon={<RefreshCw className="size-4" />}
              onClick={() => void settlements.refetch()}
              loading={settlements.isFetching}
              aria-label={t("counterpartyCard.refresh")}
            />
          </Tooltip>
          <Tooltip title={t("counterpartyCard.reconciliationAct")}>
            <Link
              to={`/main/accountings/reports/analysis?report=reconciliation-act&counterpartyId=${id}`}
              onClick={close}
            >
              <Button icon={<FileText className="size-4" />} aria-label={t("counterpartyCard.reconciliationAct")} />
            </Link>
          </Tooltip>
        </div>
      </div>
    </div>
  );

  const section = (title: string, permission: string, kind: NonNullable<Opened>["kind"], table: ReactNode) => (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold">{title}</span>
        {can(permission) && (
          <Button size="small" icon={<Plus className="size-4" />} onClick={() => setOpened({ kind, id: null })}>
            {t("common.add")}
          </Button>
        )}
      </div>
      {table}
    </div>
  );

  const rowOpen = <T extends { id: number },>(kind: NonNullable<Opened>["kind"], detailPermission: string) => (record: T) => ({
    onDoubleClick: can(detailPermission) ? (event: MouseEvent<HTMLElement>) => { event.preventDefault(); setOpened({ kind, id: record.id }); } : undefined,
    className: can(detailPermission) ? "cursor-pointer" : undefined,
  });

  const mainTag = (main?: boolean) => (main ? <Tag color="blue">{t("counterpartyCard.main")}</Tag> : null);

  const accountColumns: ColumnsType<Counterpartybankaccount> = [
    { title: t("counterpartyCard.accountNumber"), dataIndex: "accountNumber", render: (value: string, row) => <>{value} {mainTag(row.isMain)}</> },
    { title: t("counterpartyCard.bank"), render: (_, row) => row.bankBranchName ?? row.bankName },
    { title: t("counterpartyCard.currency"), dataIndex: "currencyName", width: 120, ellipsis: true },
  ];
  const contractColumns: ColumnsType<Contract> = [
    { title: t("counterpartyCard.contractNumber"), dataIndex: "contractNumber", render: (value: string, row) => <>{value} {mainTag(row.isDefault)}</> },
    { title: t("counterpartyCard.date"), dataIndex: "contractDate", width: 110, render: (value: string) => (value ? dayjs(value).format("DD.MM.YYYY") : "") },
    { title: t("counterpartyCard.contractType"), dataIndex: "contractTypeName" },
    { title: t("counterpartyCard.currency"), dataIndex: "currencyCode", width: 90, render: (value?: string | null) => value ?? "—" },
  ];
  const contactColumns: ColumnsType<CounterpartyContact> = [
    { title: t("counterpartyCard.fullName"), dataIndex: "fullName" },
    { title: t("counterpartyCard.position"), dataIndex: "position" },
    { title: t("counterpartyCard.phone"), dataIndex: "phoneNumber" },
    { title: t("counterpartyCard.email"), dataIndex: "email" },
  ];
  const settlementColumns: ColumnsType<(typeof rows)[number]> = [
    { title: t("counterpartyCard.date"), dataIndex: "date", width: 110, render: (value: string) => dayjs(value).format("DD.MM.YYYY") },
    {
      title: t("counterpartyCard.document"),
      render: (_, row) => documentLink(row.documentTypeId, row.documentId, `${row.documentType ?? ""} № ${row.number ?? ""}`),
    },
    { title: t("counterpartyCard.debit"), dataIndex: "debit", align: "right", render: (value: number) => (value ? numberSpacing(value) : "") },
    { title: t("counterpartyCard.credit"), dataIndex: "credit", align: "right", render: (value: number) => (value ? numberSpacing(value) : "") },
  ];

  const table = <T extends { id: number },>(
    columns: ColumnsType<T>,
    data: T[] | undefined,
    loading: boolean,
    onRow: (record: T) => object,
  ) => (
    <Table<T>
      size="small"
      rowKey="id"
      columns={columns}
      dataSource={data ?? []}
      loading={loading}
      pagination={false}
      scroll={{ y: 220 }}
      onRow={onRow}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("counterpartyCard.empty")} /> }}
    />
  );

  // a card that did not open is said so: an empty form would look like the counterparty's data were lost
  if (missing || loadingCard)
    return (
      <Modal open={open} onCancel={onClose} footer={null} centered width={920} title={t("counterpartyCard.title")}>
        <div className="flex min-h-[200px] items-center justify-center">
          {missing ? <Empty description={t("counterpartyCard.notFound")} /> : <Spin />}
        </div>
      </Modal>
    );

  return (
    <Modal
      open={open}
      onCancel={close}
      footer={null}
      centered
      width={920}
      maskClosable={false}
      destroyOnHidden
      title={
        <span>
          {t("counterpartyCard.title")}: {counterparty?.shortName ?? ""}
          {counterparty?.code ? <span className="ml-2 font-normal text-gray-500">({counterparty.code})</span> : null}
        </span>
      }
    >
      {notice}
      <Tabs
        activeKey={tab}
        onChange={setTab}
        // one height for every tab, as 1C's card keeps its size while its tabs change
        items={(
          [
          {
            key: "general",
            label: t("counterpartyCard.tabs.general"),
            children: (
              <>
                <CounterpartyAddEditPage open embedded id={id} onClose={() => undefined} onDirtyChange={handleDirty} />
                {settlementsBlock}
              </>
            ),
          },
          {
            key: "contacts",
            label: t("counterpartyCard.tabs.contacts"),
            children: section(
              t("counterpartyCard.contacts"),
              counterpartyContactPermissions.create,
              "contact",
              table<CounterpartyContact>(contactColumns, contacts.data?.items, contacts.isLoading, rowOpen<CounterpartyContact>("contact", counterpartyContactPermissions.detail)),
            ),
          },
          {
            key: "accounts",
            label: t("counterpartyCard.tabs.accountsContracts"),
            children: (
              <>
                {section(
                  t("counterpartyCard.bankAccounts"),
                  counterpartybankaccountPermissions.create,
                  "account",
                  table<Counterpartybankaccount>(accountColumns, accounts.data?.items, accounts.isLoading, rowOpen<Counterpartybankaccount>("account", counterpartybankaccountPermissions.detail)),
                )}
                {section(
                  t("counterpartyCard.contracts"),
                  contractPermissions.create,
                  "contract",
                  table<Contract>(contractColumns, contracts.data?.items, contracts.isLoading, rowOpen<Contract>("contract", contractPermissions.detail)),
                )}
              </>
            ),
          },
          {
            key: "settlements",
            label: t("counterpartyCard.tabs.settlements"),
            children: (
              <>
                {settlementsBlock}
                <div className="mt-3">
                  <Table
                    size="small"
                    rowKey={(row) => `${row.documentTypeId}-${row.documentId}-${row.date}`}
                    columns={settlementColumns}
                    dataSource={[...rows].reverse()}
                    loading={settlements.isLoading}
                    pagination={{ pageSize: 20, size: "small", showSizeChanger: false }}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("counterpartyCard.noDocuments")} /> }}
                  />
                </div>
              </>
            ),
          },
          ] as { key: string; label: string; children: ReactNode }[]
        ).map((item) => ({
          ...item,
          children: <div className="min-h-[600px] overflow-x-hidden">{item.children}</div>,
        }))}
      />
      {opened && (
        <Suspense fallback={null}>
          {opened.kind === "account" && (
            <BankAccountForm open id={opened.id} initialCounterpartyId={id} onClose={closeRelated} />
          )}
          {opened.kind === "contact" && (
            <ContactForm open id={opened.id} initialCounterpartyId={id} onClose={closeRelated} />
          )}
          {opened.kind === "contract" && (
            <ContractForm open id={opened.id} initialCounterpartyId={id} onClose={closeRelated} />
          )}
        </Suspense>
      )}
    </Modal>
  );
}
