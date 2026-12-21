import { Alert, Button, Modal, Space, Spin, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  CircleArrowRight,
  Lock,
  LockOpen,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { Fragment, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import { useLinkHighlight } from "@/shared/hooks/useLinkHighlight";
import { useAppSelector } from "@/store/hooks";
import { periodPermissions } from "./api";
import EditLockCard from "./EditLockCard";
import {
  useCloseCheck,
  useRestoreSequence,
  useSequenceBoundary,
  useClosePeriod,
  usePeriods,
  useRecloseRequired,
  useReopenPeriod,
  useReopenPreview,
} from "./hooks";
import type {
  AccountingPeriod,
  AccountingPeriodMonth,
  MonthCloseDeferredLine,
  MonthCloseLeaseLine,
  MonthCloseLine,
} from "./types";

const money = (value?: number | null) =>
  (value ?? 0).toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });


/**
 * The accounting months: each closes by hand once it is over (its 9xxx accounts go to 9910,
 * in December 9910 to 8710). Any closed month opens again (1C «Отмена закрытия месяца»): the
 * months closed after it open with it and are closed again in order — closing the first of
 * them goes on through the rest.
 */
export default function PeriodsPage() {
  const { t } = useTranslation();
  const monthName = (month: number) => t(`periods.monthNames.${month}`);
  const monthLabel = (period: AccountingPeriodMonth) => `${monthName(period.month)} ${period.year}`;
  const [year, setYear] = useState(dayjs().year());
  const { data = [], isLoading } = usePeriods(year);
  // ?highlight=2025-01,2025-02 (a dashboard finding): the first month's year shown, the months flashed
  const { flashing } = useLinkHighlight(true, (months) => {
    const first = Number(months[0]?.slice(0, 4));
    if (first && first !== year) setYear(first);
  });
  const monthKey = (period: AccountingPeriod) => `${period.year}-${String(period.month).padStart(2, "0")}`;
  const { data: reclose = [] } = useRecloseRequired();
  const { data: sequence } = useSequenceBoundary();
  const restoreSequence = useRestoreSequence();
  const [closing, setClosing] = useState<number | null>(null);
  const [reopening, setReopening] = useState<number | null>(null);
  const userPermissions = useAppSelector((state) => state.auth.user?.user.permissions ?? []);
  const canClose = userPermissions.includes(periodPermissions.close);
  const canReopen = userPermissions.includes(periodPermissions.reopen);

  // a month closes only when every earlier month is closed — across years too
  const firstOpenId =
    reclose.length > 0 && reclose[0].year < year
      ? undefined
      : data.find((x) => x.hasPeriod && !x.isClosed)?.id;

  const columns: TableColumnsType<AccountingPeriod> = [
    {
      key: "month",
      title: t("periods.month"),
      render: (_, period) => <b>{monthName(period.month)}</b>,
    },
    {
      key: "status",
      title: t("periods.status"),
      render: (_, period) =>
        !period.hasPeriod ? (
          <Tag>{t("periods.noActivity")}</Tag>
        ) : period.recloseRequired ? (
          <Tag color="orange" icon={<TriangleAlert className="mr-1 inline size-3" />}>
            {t("periods.recloseRequired")}
          </Tag>
        ) : period.isClosed ? (
          <Tag color="green" icon={<Lock className="mr-1 inline size-3" />}>
            {t("periods.closed")}
          </Tag>
        ) : (
          <Tag color="blue" icon={<LockOpen className="mr-1 inline size-3" />}>
            {t("periods.open")}
          </Tag>
        ),
    },
    {
      dataIndex: "result",
      title: t("periods.result"),
      align: "right",
      render: (value?: number | null) =>
        value == null ? (
          "—"
        ) : (
          <span className={value >= 0 ? "text-green-600" : "text-red-600"}>{money(value)}</span>
        ),
    },
    {
      dataIndex: "closedAt",
      title: t("periods.closedAt"),
      render: (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY HH:mm") : "—"),
    },
    {
      key: "actions",
      title: t("common.actions"),
      align: "center",
      render: (_, period) => {
        if (!period.id) return null;
        if (!period.isClosed)
          return canClose && period.id === firstOpenId ? (
            <Button type="primary" size="small" icon={<Lock className="size-4" />} onClick={() => setClosing(period.id)}>
              {period.recloseRequired ? t("periods.reclose") : t("periods.close")}
            </Button>
          ) : null;
        return canReopen ? (
          <Button size="small" danger icon={<LockOpen className="size-4" />} onClick={() => setReopening(period.id)}>
            {t("periods.reopen")}
          </Button>
        ) : null;
      },
    },
  ];

  return (
    <div className="w-full space-y-3">
      <Card className="flex items-center justify-between border border-border p-3">
        <Space>
          <Button icon={<ChevronLeft className="size-4" />} onClick={() => setYear((y) => y - 1)} />
          <span className="min-w-16 text-center text-lg font-semibold">{year}</span>
          <Button icon={<ChevronRight className="size-4" />} onClick={() => setYear((y) => y + 1)} />
        </Space>
        <span className="text-sm text-secondary-text">{t("periods.hint")}</span>
      </Card>
      <EditLockCard canEdit={canClose} />
      {sequence?.boundaryDate && (
        <Alert
          type="warning"
          showIcon
          message={t("periods.check.sequenceBroken", { date: dayjs(sequence.boundaryDate).format("DD.MM.YYYY HH:mm") })}
          action={
            <Button
              size="small"
              loading={restoreSequence.isPending}
              onClick={() =>
                void restoreSequence.mutateAsync().then((result) =>
                  toast.success(
                    t("periods.check.sequenceRestored", {
                      issues: result.issueCount,
                      documents: result.documentCount,
                      difference: money(result.costAfter - result.costBefore),
                    }),
                  ),
                )
              }
            >
              {t("periods.check.restoreSequence")}
            </Button>
          }
        />
      )}
      {reclose.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={t("periods.recloseBanner", {
            from: monthLabel(reclose[0]),
            to: monthLabel(reclose[reclose.length - 1]),
            count: reclose.length,
          })}
          description={t("periods.recloseBannerHint")}
          action={
            reclose[0].year !== year ? (
              <Button size="small" onClick={() => setYear(reclose[0].year)}>
                {t("periods.recloseGo")}
              </Button>
            ) : undefined
          }
        />
      )}
      <Card className="overflow-hidden border border-border">
        <Table<AccountingPeriod>
          rowKey="month"
          onRow={(period) => ({ "data-flash": monthKey(period) }) as React.HTMLAttributes<HTMLElement>}
          rowClassName={(period) => (flashing(monthKey(period)) ? "row-flash" : "")}
          size="middle"
          loading={isLoading}
          columns={columns}
          dataSource={data}
          pagination={false}
        />
      </Card>
      {closing !== null && (
        <CloseMonthModal periodId={closing} recloseCount={reclose.length} onClose={() => setClosing(null)} />
      )}
      {reopening !== null && <ReopenMonthModal periodId={reopening} onClose={() => setReopening(null)} />}
    </div>
  );
}

/** Which months reopening one opens with it, before anything is done. */
function ReopenMonthModal({ periodId, onClose }: { periodId: number; onClose: () => void }) {
  const { t } = useTranslation();
  const monthName = (month: number) => t(`periods.monthNames.${month}`);
  const { data: months = [], isLoading } = useReopenPreview(periodId);
  const reopen = useReopenPeriod();
  const first = months[0];
  const later = months.slice(1);

  const submit = async () => {
    const reopened = await reopen.mutateAsync(periodId);
    toast.success(t("periods.reopenedCount", { count: reopened.length }));
    onClose();
  };

  return (
    <Modal
      open
      title={first ? t("periods.reopenTitle", { month: `${monthName(first.month)} ${first.year}` }) : t("periods.reopen")}
      okText={t("periods.reopen")}
      okButtonProps={{ danger: true, disabled: isLoading || !first, loading: reopen.isPending }}
      onOk={submit}
      onCancel={onClose}
    >
      <Spin spinning={isLoading}>
        <div className="space-y-3">
          <p>{t("periods.reopenExplain")}</p>
          {later.length > 0 && (
            <Alert
              type="warning"
              showIcon
              message={t("periods.reopenLater", { count: later.length })}
              description={later.map((x) => `${monthName(x.month)} ${x.year}`).join(", ")}
            />
          )}
          <p className="text-sm text-secondary-text">{t("periods.reopenAfter")}</p>
          <p className="text-sm text-secondary-text">{t("periods.check.closeStepsNote")}</p>
        </div>
      </Spin>
    </Modal>
  );
}

function CheckItem({
  ok,
  warning,
  step,
  children,
}: {
  ok: boolean;
  warning?: boolean;
  /** Done by the close itself (1C «Закрытие месяца» regulated operations). */
  step?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 py-1">
      {step ? (
        <CircleArrowRight className="mt-0.5 size-4 shrink-0 text-blue-600" />
      ) : ok ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0 text-green-600" />
      ) : warning ? (
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />
      ) : (
        <CircleX className="mt-0.5 size-4 shrink-0 text-red-600" />
      )}
      <div>{children}</div>
    </div>
  );
}

function CloseMonthModal({
  periodId,
  recloseCount,
  onClose,
}: {
  periodId: number;
  recloseCount: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const monthName = (month: number) => t(`periods.monthNames.${month}`);
  const { data: check, isLoading } = useCloseCheck(periodId);
  const close = useClosePeriod();
  const restore = useRestoreSequence();

  const submit = async () => {
    const result = await close.mutateAsync(periodId);
    const closed = result.closed.map((x) => `${monthName(x.month)} ${x.year}`).join(", ");
    if (result.stopped) {
      const reasons = result.stopReasons
        .map((reason) => (reason === "ERROR" && result.stopMessage ? result.stopMessage : t(`periods.stopReasons.${reason}`)))
        .join("; ");
      toast(
        t("periods.recloseStopped", {
          closed,
          month: `${monthName(result.stopped.month)} ${result.stopped.year}`,
          reasons,
        }),
        { icon: "⚠️", duration: 9000 },
      );
    } else {
      toast.success(result.closed.length > 1 ? t("periods.reclosedMessage", { closed }) : t("periods.closedMessage"));
    }
    onClose();
  };

  const columns: TableColumnsType<MonthCloseLine> = [
    {
      key: "account",
      title: t("periods.account"),
      render: (_, line) => (
        <div>
          <b>{line.accountNumber}</b> <span className="text-secondary-text">{line.accountName}</span>
          {line.analytics && <div className="text-xs text-secondary-text">{line.analytics}</div>}
        </div>
      ),
    },
    {
      dataIndex: "amount",
      title: t("periods.amount"),
      align: "right",
      width: 170,
      render: (value: number) => (
        <span className={value >= 0 ? "text-green-600" : "text-red-600"}>{money(value)}</span>
      ),
    },
    {
      key: "entry",
      title: t("periods.entry"),
      width: 170,
      render: (_, line) => (
        <Tag className="m-0">
          {line.amount >= 0 ? `Dt ${line.accountNumber} — Kt 9910` : `Dt 9910 — Kt ${line.accountNumber}`}
        </Tag>
      ),
    },
  ];

  const deferredColumns: TableColumnsType<MonthCloseDeferredLine> = [

    {

      key: "name",

      title: t("deferredExpenses.name"),

      render: (_, line) => `${line.deferredAccountNumber} · ${line.name}`,

    },

    {

      key: "expense",

      title: t("deferredExpenses.expenseAccount"),

      render: (_, line) =>

        [`${line.expenseAccountNumber} ${line.expenseAccountName}`, line.expenseAnalytics].filter(Boolean).join(" · "),

    },

    {

      dataIndex: "balance",

      title: t("deferredExpenses.balance"),

      align: "right",

      width: 140,

      render: (value: number) => money(value),

    },

    {

      dataIndex: "amount",

      title: t("periods.amount"),

      align: "right",

      width: 140,

      render: (value: number) => money(value),

    },

  ];


  const costColumns: TableColumnsType<MonthCloseLine> = [
    columns[0],
    {
      dataIndex: "amount",
      title: t("periods.amount"),
      align: "right",
      width: 170,
      render: (value: number) => money(Math.abs(value)),
    },
    {
      key: "entry",
      title: t("periods.entry"),
      width: 230,
      render: (_, line) => (
        <Tag className="m-0">
          {line.amount >= 0
            ? `Dt ${line.targetAccountNumber ?? "9130"} — Kt ${line.accountNumber}`
            : `Dt ${line.accountNumber} — Kt ${line.targetAccountNumber ?? "9130"}`}
        </Tag>
      ),
    },
  ];

  return (
    <Modal
      open
      width={900}
      title={check ? `${t("periods.closeTitle")}: ${monthName(check.month)} ${check.year}` : t("periods.closeTitle")}
      onCancel={onClose}
      footer={[
        <Button key="cancel" onClick={onClose}>
          {t("common.cancel")}
        </Button>,
        <Button
          key="close"
          type="primary"
          icon={<Lock className="size-4" />}
          disabled={!check?.canClose}
          loading={close.isPending}
          onClick={() => void submit()}
        >
          {t("periods.close")}
        </Button>,
      ]}
    >
      {isLoading || !check ? (
        <div className="flex justify-center p-8">
          <Spin />
        </div>
      ) : (
        <div className="space-y-3">
          {recloseCount > 1 && (
            <Alert type="info" showIcon message={t("periods.recloseChain", { count: recloseCount - 1 })} />
          )}
          {check.isOpeningMonth && <Alert type="info" showIcon message={t("periods.openingMonth")} />}
          <div className="rounded-md border border-border p-3">
            <CheckItem ok={check.monthIsOver}>{t(check.monthIsOver ? "periods.check.monthOver" : "periods.check.monthNotOver")}</CheckItem>
            <CheckItem ok={!check.previousPeriodsOpen}>
              {t(check.previousPeriodsOpen ? "periods.check.previousOpen" : "periods.check.previousClosed")}
            </CheckItem>
            {check.month === 1 && (
              <CheckItem ok={(check.priorYearAccountsLeft ?? []).length === 0}>
                {(check.priorYearAccountsLeft ?? []).length === 0
                  ? t("periods.check.priorYearReformed")
                  : t("periods.check.priorYearNotReformed", {
                      amount: money(check.priorYearResultLeft),
                      accounts: (check.priorYearAccountsLeft ?? []).join(", "),
                    })}
              </CheckItem>
            )}
            {!check.isOpeningMonth && (
            <CheckItem
              ok={!check.revaluationError}
              step={!check.revaluationError && check.revaluationLineCount > 0}
            >
              {check.revaluationError ? (
                check.revaluationError
              ) : check.revaluationLineCount > 0 ? (
                t("periods.check.revaluationOnClose", {
                  count: check.revaluationLineCount,
                  amount: money(check.revaluationDifference),
                })
              ) : (
                t("periods.check.revaluationDone")
              )}
            </CheckItem>
            )}
            <CheckItem ok={Math.abs(check.openingOffsetBalance ?? 0) < 0.01}>
              {Math.abs(check.openingOffsetBalance ?? 0) < 0.01
                ? t("periods.check.openingOffsetZero")
                : t("periods.check.openingOffsetNotZero", { amount: money(check.openingOffsetBalance) })}
            </CheckItem>
            <CheckItem ok={check.missingAccounts.length === 0}>
              {check.missingAccounts.length === 0
                ? t("periods.check.accountsPresent")
                : t("periods.check.accountsMissing", { accounts: check.missingAccounts.join(", ") })}
            </CheckItem>
            {!check.isOpeningMonth && (
              <>
            <CheckItem ok={!check.sequenceBoundary} step={Boolean(check.sequenceBoundary && check.sequenceRestoredOnClose)}>
              {check.sequenceBoundary ? (
                <>
                  {check.sequenceRestoredOnClose
                    ? t("periods.check.sequenceOnClose", { date: dayjs(check.sequenceBoundary).format("DD.MM.YYYY HH:mm") })
                    : t("periods.check.sequenceBroken", { date: dayjs(check.sequenceBoundary).format("DD.MM.YYYY HH:mm") })}{" "}
                  <Button
                    size="small"
                    type="link"
                    loading={restore.isPending}
                    onClick={() =>
                      void restore.mutateAsync().then((result) =>
                        toast.success(
                          t("periods.check.sequenceRestored", {
                            issues: result.issueCount,
                            documents: result.documentCount,
                            difference: money(result.costAfter - result.costBefore),
                          }),
                        ),
                      )
                    }
                  >
                    {t("periods.check.restoreSequence")}
                  </Button>
                </>
              ) : (
                t("periods.check.sequenceOk")
              )}
            </CheckItem>
            <CheckItem ok step={(check.assetsAwaitingDepreciation ?? 0) > 0}>
              {(check.assetsAwaitingDepreciation ?? 0) === 0
                ? t("periods.check.depreciationDone")
                : t("periods.check.depreciationOnClose", { count: check.assetsAwaitingDepreciation })}
            </CheckItem>
            <CheckItem ok={check.draftDocumentCount === 0} warning>
              {check.draftDocumentCount === 0
                ? t("periods.check.noDrafts")
                : t("periods.check.drafts", { count: check.draftDocumentCount })}
            </CheckItem>
            {check.rentAccruedOnClose ? (
              <CheckItem ok step={(check.rentAwaitingAccrual ?? 0) + (check.rentDraftCount ?? 0) > 0}>
                {(check.rentAwaitingAccrual ?? 0) + (check.rentDraftCount ?? 0) === 0
                  ? t("periods.check.rentAccrued")
                  : t("periods.check.rentOnClose", { count: check.rentAwaitingAccrual ?? 0, drafts: check.rentDraftCount ?? 0 })}
              </CheckItem>
            ) : (
              <CheckItem ok={(check.rentAwaitingAccrual ?? 0) === 0} warning>
                {(check.rentAwaitingAccrual ?? 0) === 0
                  ? t("periods.check.rentAccrued")
                  : t("periods.check.rentMissing", { count: check.rentAwaitingAccrual })}
              </CheckItem>
            )}
            <CheckItem ok={(check.deferredWithoutSchedule ?? 0) === 0} warning>
              {(check.deferredWithoutSchedule ?? 0) === 0 ? (
                t("periods.check.deferredScheduled")
              ) : (
                <>
                  {t("periods.check.deferredMissing", { count: check.deferredWithoutSchedule })}{" "}
                  <Link to="/main/accountings/deferred-expenses">{t("deferredExpenses.title")}</Link>
                </>
              )}
            </CheckItem>
              </>
            )}
            <CheckItem ok={(check.entriesMissingAnalytics ?? 0) === 0} warning>
              {(check.entriesMissingAnalytics ?? 0) === 0
                ? t("periods.check.analyticsFilled")
                : t("periods.check.analyticsMissing", { count: check.entriesMissingAnalytics })}
            </CheckItem>
          </div>

          {!check.isOpeningMonth && (
            <>
          <div className="font-semibold">{t("periods.stepVat")}</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border p-3 md:grid-cols-3">
            {check.exemptVatShare != null && (
              <>
                <span className="text-secondary-text">{t("periods.exemptVatShare")}</span>
                <b className="text-right md:col-span-2 md:text-left">{check.exemptVatShare.toFixed(2)} %</b>
                <span className="text-secondary-text">{t("periods.exemptVatYear")}</span>
                <b className="text-right md:col-span-2 md:text-left">
                  {money(check.exemptVatYear ?? 0)}
                  <span className="ml-2 font-normal text-secondary-text">
                    {t("periods.exemptVatCharged", { amount: money(check.exemptVatCharged ?? 0) })}
                  </span>
                </b>
                <span className="text-secondary-text">{t("periods.exemptVat")}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.exemptVat ?? 0)}</b>
              </>
            )}
            <span className="text-secondary-text">{t("periods.vatInput")}</span>
            <b className="text-right md:col-span-2 md:text-left">{money(check.vatInput)}</b>
            <span className="text-secondary-text">{t("periods.vatOutput")}</span>
            <b className="text-right md:col-span-2 md:text-left">{money(check.vatOutput)}</b>
            <span className="text-secondary-text">{t("periods.vatOffset")}</span>
            <b className="text-right md:col-span-2 md:text-left">{money(check.vatOffset)}</b>
            <span className="text-secondary-text">
              {check.vatOutput >= check.vatInput ? t("periods.vatPayable") : t("periods.vatCarry")}
            </span>
            <b className="text-right md:col-span-2 md:text-left">{money(Math.abs(check.vatOutput - check.vatInput))}</b>
          </div>

          <div className="font-semibold">{t("periods.stepDeferred")}</div>
          <Table<MonthCloseDeferredLine>
            rowKey={(line) => `${line.deferredAccountNumber}-${line.name}`}
            size="small"
            columns={deferredColumns}
            dataSource={check.deferredLines ?? []}
            pagination={false}
            scroll={{ y: 200 }}
            locale={{ emptyText: t("periods.noDeferred") }}
          />

          {(check.leaseLines?.length ?? 0) > 0 && (
            <>
              <div className="font-semibold">{t("periods.stepLease")}</div>
              <Table<MonthCloseLeaseLine>
                rowKey={(line) => `${line.receiptDocId}-${line.disposalDocId ?? 0}-${line.lineNo}`}
                size="small"
                dataSource={check.leaseLines}
                pagination={false}
                scroll={{ y: 200 }}
                columns={[
                  {
                    key: "receipt",
                    title: t("periods.leaseReceipt"),
                    render: (_, line) => (
                      <Link
                        to={
                          line.isLessor
                            ? `/main/fa/disposals/${line.disposalDocId}`
                            : `/main/fa/receipts/edit/${line.receiptDocId}`
                        }
                      >
                        № {line.receiptNumber}
                        {line.lessor ? ` · ${line.lessor}` : ""}
                      </Link>
                    ),
                  },
                  { key: "row", title: "№", width: 56, render: (_, line) => line.lineNo },
                  { key: "interest", title: t("periods.leaseInterest"), align: "right", render: (_, line) => money(line.interest) },
                  { key: "principal", title: t("periods.leasePrincipal"), align: "right", render: (_, line) => money(line.principal) },
                  { key: "balance", title: t("fa.lease.balance"), align: "right", render: (_, line) => money(line.balance) },
                  ...(check.leaseLines?.some((line) => Number(line.deferred ?? 0) !== 0)
                    ? [
                        {
                          key: "deferred",
                          title: t("fa.lease.deferredShare"),
                          align: "right" as const,
                          render: (_: unknown, line: MonthCloseLeaseLine) => money(line.deferred ?? 0),
                        },
                      ]
                    : []),
                ]}
              />
            </>
          )}

          <div className="font-semibold">{t("periods.stepCosts")}</div>
          <Table<MonthCloseLine>
            rowKey={(line) => `${line.accountNumber}-${line.analytics ?? ""}-${line.targetAccountNumber ?? ""}-${line.amount}`}
            size="small"
            columns={costColumns}
            dataSource={check.costLines}
            pagination={false}
            scroll={{ y: 200 }}
            locale={{ emptyText: t("periods.noCosts") }}
          />

          {check.taxRateMissing && (
            <Alert type="error" showIcon message={t("periods.taxRateMissing", { regime: check.taxRegimeName ?? "" })} />
          )}
          {!check.taxRegimeName && (
            <Alert type="warning" showIcon message={t("periods.taxRegimeNone")} />
          )}

          {check.taxBenefitTitle && (check.turnoverTax != null || check.profitTax != null) && (
            <Alert
              type="success"
              showIcon
              message={t("periods.taxBenefit", {
                title: check.taxBenefitTitle,
                rate: check.turnoverTax != null ? check.turnoverTaxRate : check.profitTaxRate,
                regimeRate: check.taxRegimeRate,
              })}
              description={check.taxBenefitLegalBasis ?? undefined}
            />
          )}

          {check.turnoverTax != null && (
            <>
              <div className="font-semibold">{t("periods.stepTurnoverTax")}</div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border p-3 md:grid-cols-3">
                <span className="text-secondary-text">{t("periods.turnoverTaxBase")}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.turnoverTaxBase ?? 0)}</b>
                {!!check.turnoverTaxExcluded && (
                  <>
                    <span className="text-secondary-text">{t("periods.turnoverTaxExcluded")}</span>
                    <span className="text-right md:col-span-2 md:text-left">{money(check.turnoverTaxExcluded)}</span>
                  </>
                )}
                <span className="text-secondary-text">{t("periods.turnoverTaxMonth", { rate: check.turnoverTaxRate })}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.turnoverTax)}</b>
              </div>
            </>
          )}

          {check.profitTax != null && (
            <>
              <div className="font-semibold">{t("periods.stepProfitTax")}</div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border p-3 md:grid-cols-3">
                <span className="text-secondary-text">{t("periods.profitTaxBase")}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.profitTaxBase ?? 0)}</b>
                <span className="text-secondary-text">{t("periods.profitTaxYear", { rate: check.profitTaxRate })}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.profitTaxYear ?? 0)}</b>
                <span className="text-secondary-text">{t("periods.profitTaxCharged")}</span>
                <b className="text-right md:col-span-2 md:text-left">{money(check.profitTaxCharged ?? 0)}</b>
                <span className="text-secondary-text">
                  {check.profitTax >= 0 ? t("periods.profitTaxMonth") : t("periods.profitTaxReturned")}
                </span>
                <b className="text-right md:col-span-2 md:text-left">{money(Math.abs(check.profitTax))}</b>
              </div>
            </>
          )}

          {(check.taxAdvanceLines?.length ?? 0) > 0 && (
            <>
              <div className="font-semibold">{t("periods.stepTaxAdvances")}</div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border p-3 md:grid-cols-3">
                {check.taxAdvanceLines!.map((line) => (
                  <Fragment key={`${line.accountNumber}-${line.targetAccountNumber}`}>
                    <span className="text-secondary-text">
                      {t("periods.taxAdvanceEntry", { debit: line.targetAccountNumber, credit: line.accountNumber })}
                    </span>
                    <b className="text-right md:col-span-2 md:text-left">{money(line.amount)}</b>
                  </Fragment>
                ))}
              </div>
            </>
          )}
            </>
          )}

          <div className="font-semibold">{t("periods.stepResult")}</div>
          <Table<MonthCloseLine>
            rowKey={(line) => `${line.accountNumber}-${line.analytics ?? ""}`}
            size="small"
            columns={columns}
            dataSource={check.lines}
            pagination={false}
            scroll={{ y: 300 }}
            locale={{ emptyText: t("periods.noLines") }}
          />

          <div className="flex justify-end gap-6 text-base">
            <span>
              {t("periods.monthResult")}:{" "}
              <b className={check.result >= 0 ? "text-green-600" : "text-red-600"}>{money(check.result)}</b>
            </span>
          </div>
          {check.isYearEnd && !!check.yearResult && (
            <Alert
              type="info"
              showIcon
              message={t(check.yearResult! >= 0 ? "periods.yearProfit" : "periods.yearLoss", {
                amount: money(Math.abs(check.yearResult!)),
              })}
            />
          )}
        </div>
      )}
    </Modal>
  );
}
