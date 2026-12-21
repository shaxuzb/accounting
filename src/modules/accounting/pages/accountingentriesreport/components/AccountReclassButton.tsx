import { Alert, Button, DatePicker, Input, Modal, Table, Tag, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs, { type Dayjs } from "dayjs";
import { ArrowRightLeft } from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import SelectCustom from "@/components/fields/SelectCustom";
import { $axiosPrivate } from "@/services/AxiosService";
import { chartAccountSelectDisplayConfig, selectListEndpoints } from "@/shared/constants/selectLists";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { numberSpacing } from "@/utils/utils";

interface ReclassEntry {
  id: number;
  date: string;
  debitAccountId: number | null;
  debitAccountNumber: string | null;
  debitAccountName: string | null;
  creditAccountId: number | null;
  creditAccountNumber: string | null;
  creditAccountName: string | null;
  amount: number;
  debitQuantity: number | null;
  creditQuantity: number | null;
  content: string | null;
  periodClosed: boolean;
}

type Choice = { newDebitAccountId?: number | null; newCreditAccountId?: number | null };

const R = "accountReclass";

/** The field whose account was changed stands out from the ones left as they are. */
const changedField = "rounded-md ring-2 ring-blue-500";

/**
 * A wrong account on a posted document, put right as 1C's accountant does once the month is closed: a manual
 * operation in an open period moves the amount from the wrong account to the right one (the closed month
 * itself is not touched). In an open month the document itself is edited and re-posted instead.
 */
export default function AccountReclassButton({
  documentTypeId,
  documentId,
  documentLabel,
}: {
  documentTypeId: string | number;
  documentId: string | number;
  documentLabel?: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [comment, setComment] = useState("");
  const [choices, setChoices] = useState<Record<number, Choice>>({});

  const entries = useQuery({
    queryKey: ["accountReclass", documentTypeId, documentId],
    queryFn: async () =>
      (await $axiosPrivate.get<ReclassEntry[]>("/account-reclass/entries", { params: { documentTypeId, documentId } })).data,
    enabled: open,
  });

  const save = useMutation({
    mutationFn: async () =>
      (
        await $axiosPrivate.post<{ id: number }>("/account-reclass", {
          documentTypeId: Number(documentTypeId),
          documentId: Number(documentId),
          docDate: date.format("YYYY-MM-DD"),
          documentLabel,
          comment,
          lines: Object.entries(choices).filter(([, x]) => x.newDebitAccountId || x.newCreditAccountId).map(([entryId, choice]) => ({ entryId: Number(entryId), ...choice })),
        })
      ).data,
  });

  const changed = Object.values(choices).some((x) => x.newDebitAccountId || x.newCreditAccountId);
  const anyClosed = (entries.data ?? []).some((x) => x.periodClosed);

  const close = () => {
    setOpen(false);
    setChoices({});
    setComment("");
  };

  // the fields open with the entry's own accounts: only another account is a change, the own one put back is none
  const set = (entryId: number, side: keyof Choice, value: unknown, own: number | null) => {
    const accountId = Number(value) > 0 ? Number(value) : null;
    setChoices((current) => ({ ...current, [entryId]: { ...current[entryId], [side]: accountId === own ? null : accountId } }));
  };

  const account = (number: string | null, name: string | null) => (
    <Tooltip title={name}>
      <span className="font-medium tabular-nums">{number ?? "—"}</span>
    </Tooltip>
  );

  const columns = useMemo<TableColumnsType<ReclassEntry>>(
    () => [
      {
        title: t(`${R}.date`),
        dataIndex: "date",
        width: 120,
        render: (value: string, row) => (
          <div className="space-y-1">
            <div>{dayjs(value).format("DD.MM.YYYY")}</div>
            {row.periodClosed && <Tag color="orange">{t(`${R}.closed`)}</Tag>}
          </div>
        ),
      },
      { title: t("app.fields.debit"), width: 90, render: (_, row) => account(row.debitAccountNumber, row.debitAccountName) },
      { title: t("app.fields.credit"), width: 90, render: (_, row) => account(row.creditAccountNumber, row.creditAccountName) },
      {
        title: t("app.fields.amount"),
        dataIndex: "amount",
        width: 140,
        align: "right",
        render: (value: number) => numberSpacing(value, undefined, true),
      },
      {
        title: t(`${R}.newDebit`),
        width: 220,
        render: (_, row) => (
          <div className={choices[row.id]?.newDebitAccountId ? changedField : undefined}>
          <SelectCustom
            fieldName={`reclass-debit-${row.id}`}
            path={selectListEndpoints.chartAccountsSelectList}
            displayConfig={chartAccountSelectDisplayConfig}
            value={choices[row.id]?.newDebitAccountId ?? row.debitAccountId}
            search
            height="32px"
            marginBottom="mb-0!"
            onChange={(value) => set(row.id, "newDebitAccountId", value, row.debitAccountId)}
          />
          </div>
        ),
      },
      {
        title: t(`${R}.newCredit`),
        width: 220,
        render: (_, row) => (
          <div className={choices[row.id]?.newCreditAccountId ? changedField : undefined}>
          <SelectCustom
            fieldName={`reclass-credit-${row.id}`}
            path={selectListEndpoints.chartAccountsSelectList}
            displayConfig={chartAccountSelectDisplayConfig}
            value={choices[row.id]?.newCreditAccountId ?? row.creditAccountId}
            search
            height="32px"
            marginBottom="mb-0!"
            onChange={(value) => set(row.id, "newCreditAccountId", value, row.creditAccountId)}
          />
          </div>
        ),
      },
    ],
    [t, choices],
  );

  const submit = async () => {
    try {
      const result = await save.mutateAsync();
      toast.success(t(`${R}.done`));
      await queryClient.invalidateQueries({ queryKey: ["accounting"] });
      close();
      navigate(`/main/accountings/manual-entries/${result.id}`);
    } catch (error) {
      errorHandlers(error);
    }
  };

  return (
    <>
      <Button icon={<ArrowRightLeft className="size-4" />} onClick={() => setOpen(true)}>
        {t(`${R}.button`)}
      </Button>
      <Modal
        open={open}
        width={1000}
        title={t(`${R}.title`)}
        onCancel={close}
        okText={t(`${R}.submit`)}
        okButtonProps={{ disabled: !changed, loading: save.isPending }}
        onOk={() => void submit()}
        destroyOnHidden
      >
        <div className="flex flex-col gap-3">
          <Alert showIcon type="info" message={t(`${R}.hint`)} />
          {!anyClosed && entries.data && entries.data.length > 0 && (
            <Alert showIcon type="warning" message={t(`${R}.openPeriodHint`)} />
          )}
          <Table<ReclassEntry>
            rowKey="id"
            size="small"
            loading={entries.isLoading}
            columns={columns}
            dataSource={entries.data ?? []}
            pagination={false}
            scroll={{ x: "max-content" }}
          />
          <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
            <div>
              <div className="mb-1 text-sm">{t(`${R}.date`)}</div>
              <DatePicker className="w-full" format="DD.MM.YYYY" value={date} allowClear={false} onChange={(value) => value && setDate(value)} />
            </div>
            <div>
              <div className="mb-1 text-sm">{t(`${R}.comment`)}</div>
              <Input value={comment} onChange={(event) => setComment(event.target.value)} placeholder={t(`${R}.commentPlaceholder`)} />
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
