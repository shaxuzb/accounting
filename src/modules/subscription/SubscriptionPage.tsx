import { Button, Segmented, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "@/components/ui/card/Card";
import {
  useOpenInvoice,
  useSubscription,
  useSubscriptionInvoices,
  useSubscriptionPayments,
  useSubscriptionPlans,
  type SubscriptionInvoice,
  type SubscriptionPayment,
  type SubscriptionState,
} from "./api";

const colors: Record<SubscriptionState, string> = {
  TRIAL: "blue",
  ACTIVE: "green",
  GRACE: "orange",
  READ_ONLY: "red",
  SUSPENDED: "red",
};

const day = (value?: string | null) => (value ? dayjs(value).format("DD.MM.YYYY") : "—");
const money = (value: number) => new Intl.NumberFormat("ru-RU").format(value);

/** What the customer pays for the platform: until when it lasts, the price list, the payments received. */
export default function SubscriptionPage() {
  const { t } = useTranslation();
  const { data } = useSubscription();
  const { data: plans = [] } = useSubscriptionPlans();
  const { data: payments = [], isLoading } = useSubscriptionPayments();
  const { data: invoices = [] } = useSubscriptionInvoices();
  const openInvoice = useOpenInvoice();
  const [months, setMonths] = useState(1);
  if (!data) return null;

  // at the limit nobody new can be added, those already there keep working
  const used = (count: number, limit?: number | null) => (data.isUnlimited || !limit ? String(count) : `${count} / ${limit}`);
  const full =
    !data.isUnlimited &&
    ((!!data.plan.organizationLimit && data.organizationsCount >= data.plan.organizationLimit) ||
      (!!data.plan.userLimit && data.usersCount >= data.plan.userLimit));

  const facts: [string, string][] = [
    [t("subscription.plan"), data.plan.name],
    [t("subscription.until"), data.isUnlimited ? t("subscription.noEnd") : day(data.until)],
    [t("subscription.organizations"), used(data.organizationsCount, data.plan.organizationLimit)],
    [t("subscription.users"), used(data.usersCount, data.plan.userLimit)],
  ];
  if (data.discountPercent > 0) facts.push([t("subscription.discount"), `${data.discountPercent}%`]);

  const columns: TableColumnsType<SubscriptionPayment> = [
    { title: t("subscription.paidDate"), dataIndex: "paidDate", render: day },
    { title: t("subscription.plan"), dataIndex: "planName" },
    { title: t("subscription.period"), key: "period", render: (_, row) => `${day(row.periodFrom)} — ${day(row.periodTo)}` },
    { title: t("subscription.method"), dataIndex: "method", render: (value: string) => t(`subscription.methods.${value}`) },
    { title: t("subscription.number"), dataIndex: "documentNumber", render: (value?: string | null) => value || "—" },
    { title: t("subscription.amount"), dataIndex: "amount", align: "right", render: money },
  ];

  const invoiceColumns: TableColumnsType<SubscriptionInvoice> = [
    { title: t("subscription.invoice"), dataIndex: "number" },
    { title: t("subscription.issuedDate"), dataIndex: "issuedDate", render: day },
    { title: t("subscription.plan"), dataIndex: "planName" },
    { title: t("subscription.months"), dataIndex: "months", align: "right" },
    { title: t("subscription.amount"), dataIndex: "amount", align: "right", render: money },
    {
      title: t("subscription.invoiceState"),
      dataIndex: "isPaid",
      render: (paid: boolean) => <Tag color={paid ? "green" : "orange"}>{t(paid ? "subscription.paid" : "subscription.notPaid")}</Tag>,
    },
    {
      key: "actions",
      align: "right",
      render: (_, row) => (
        <Button size="small" type="link" onClick={() => openInvoice.mutate({ id: row.id })}>
          PDF
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <Card className="border border-border p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="text-base font-semibold">{t("subscription.title")}</span>
          <Tag color={colors[data.state]}>{t(`subscription.states.${data.state}`)}</Tag>
        </div>
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          {facts.map(([label, value]) => (
            <div key={label}>
              <div className="text-xs text-muted-second">{label}</div>
              <div className="font-semibold">{value}</div>
            </div>
          ))}
        </div>
        {full && <div className="mt-3 text-sm text-orange-500">{t("subscription.fullHint")}</div>}
        {!data.isUnlimited && data.state !== "SUSPENDED" && (
          <div className="mt-3 text-sm text-muted-second">
            {t(data.canWrite ? "subscription.closesHint" : "subscription.closedHint", { closes: day(data.readOnlyFrom) })}
          </div>
        )}
      </Card>

      {data.canInvoice && (
        <Segmented
          value={months}
          onChange={setMonths}
          options={[
            { value: 1, label: t("subscription.forMonth") },
            { value: 12, label: t("subscription.forYear") },
          ]}
        />
      )}
      <div className="grid gap-3 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`border p-4 ${plan.id === data.plan.id && !data.isUnlimited ? "border-primary" : "border-border"}`}
          >
            <div className="font-semibold">{plan.name}</div>
            <div className="mt-1 text-lg font-semibold">
              {money(plan.monthlyPrice)} <span className="text-xs font-normal text-muted-second">{t("subscription.perMonth")}</span>
            </div>
            <div className="text-sm text-muted-second">
              {money(plan.yearlyPrice)} {t("subscription.perYear")}
            </div>
            <div className="mt-2 text-sm">
              {t("subscription.organizations")}: {plan.organizationLimit ?? t("subscription.noLimit")}
            </div>
            <div className="text-sm">
              {t("subscription.users")}: {plan.userLimit ?? t("subscription.noLimit")}
            </div>
            {data.canInvoice && (
              <Button
                className="mt-3"
                loading={openInvoice.isPending && openInvoice.variables?.planId === plan.id}
                onClick={() => openInvoice.mutate({ planId: plan.id, months })}
              >
                {t("subscription.getInvoice")}
              </Button>
            )}
          </Card>
        ))}
      </div>
      <div className="text-sm text-muted-second">{t(data.canInvoice ? "subscription.howToPayInvoice" : "subscription.howToPay")}</div>

      {invoices.length > 0 && (
        <Card className="overflow-hidden border border-border">
          <Table<SubscriptionInvoice>
            rowKey="id"
            size="small"
            columns={invoiceColumns}
            dataSource={invoices}
            pagination={invoices.length > 5 ? { pageSize: 5, size: "small" } : false}
            scroll={{ x: "max-content" }}
          />
        </Card>
      )}

      <Card className="overflow-hidden border border-border">
        <Table<SubscriptionPayment>
          rowKey="id"
          size="small"
          loading={isLoading}
          columns={columns}
          dataSource={payments}
          pagination={false}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: t("subscription.noPayments") }}
        />
      </Card>
    </div>
  );
}
