import { Empty, Spin, Table, Tag, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Landmark, Link2, Scale } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import Card from "@/components/ui/card/Card";
import { $axiosPrivate } from "@/services/AxiosService";
import { documentRoute } from "@/shared/constants/documentRoutes";
import { numberSpacing } from "@/utils/utils";
import OpenRecordLink from "@/components/fields/OpenRecordLink";
import { selectListEndpoints } from "@/shared/constants/selectLists";

interface Settlement {
  counterpartyId: number | null;
  counterpartyName: string | null;
  accountNumber: string;
  accountName: string;
  amount: number;
  settlementDocumentTypeId: number | null;
  settlementDocumentId: number | null;
  settlementDocument: string | null;
  isAdvance: boolean;
}

interface CounterpartyDebt {
  counterpartyId: number;
  counterpartyName: string;
  before: number;
  after: number;
}

interface MoneyBalance {
  accountNumber: string;
  accountName: string;
  analytic: string | null;
  before: number;
  after: number;
}

interface DocumentContext {
  posted: boolean;
  settlements: Settlement[];
  counterparties: CounterpartyDebt[];
  money: MoneyBalance[];
}

const C = "documentContext";

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 border border-border p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2 text-base font-semibold text-heading">
        {icon}
        {title}
      </div>
      {children}
    </Card>
  );
}

/**
 * Beside a posted payment, what 1C shows around it: the documents it closed (and the part paid ahead), the
 * counterparty's debt before and after it, and the bank account's or cash box's balance — read from its entries.
 */
export default function DocumentContextPanel({
  documentTypeId,
  documentId,
}: {
  documentTypeId: number;
  documentId: string | number;
}) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ["documentContext", documentTypeId, String(documentId)],
    queryFn: async () =>
      (await $axiosPrivate.get<DocumentContext>("/document-context", { params: { documentTypeId, documentId } })).data,
  });

  if (query.isLoading) {
    return (
      <div className="flex justify-center p-4">
        <Spin />
      </div>
    );
  }
  const data = query.data;
  if (!data?.posted) return null;

  // the debt read as words: who owes whom
  const debt = (value: number) => {
    if (Math.abs(value) < 0.005) return <span className="text-secondary-text">{t(`${C}.settled`)}</span>;
    return (
      <span className={value > 0 ? "text-success" : "text-danger"}>
        {numberSpacing(Math.abs(value), undefined, true)}
        <span className="ml-1 text-xs font-normal text-secondary-text">
          {value > 0 ? t(`${C}.owesUs`) : t(`${C}.weOwe`)}
        </span>
      </span>
    );
  };

  const settlementColumns: TableColumnsType<Settlement> = [
    {
      title: t(`${C}.document`),
      render: (_, row) => {
        const route =
          row.settlementDocumentTypeId && row.settlementDocumentId
            ? documentRoute(row.settlementDocumentTypeId, row.settlementDocumentId)
            : null;
        const label = row.isAdvance && !row.settlementDocument ? t(`${C}.advance`) : (row.settlementDocument ?? t(`${C}.noDocument`));
        return (
          <div className="flex flex-wrap items-center gap-2">
            {route ? <Link to={route}>{label}</Link> : <span>{label}</span>}
            {row.isAdvance && <Tag color="gold">{t(`${C}.advance`)}</Tag>}
          </div>
        );
      },
    },
    // one counterparty is already named in the debt block: its column only when the payment has several
    ...(new Set(data.settlements.map((x) => x.counterpartyId)).size > 1
      ? [
          {
            title: t("bank.fields.counterparty"),
            dataIndex: "counterpartyName",
            ellipsis: true,
            width: 240,
            render: (value: string, row: { counterpartyId: number | null }) => (
              <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={row.counterpartyId}>
                {value}
              </OpenRecordLink>
            ),
          },
        ]
      : []),
    {
      title: t(`${C}.account`),
      width: 110,
      render: (_, row) => (
        <Tooltip title={row.accountName}>
          <span className="tabular-nums">{row.accountNumber}</span>
        </Tooltip>
      ),
    },
    {
      title: t("app.fields.amount"),
      dataIndex: "amount",
      align: "right",
      width: 160,
      render: (value: number) => <span className="tabular-nums">{numberSpacing(value, undefined, true)}</span>,
    },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Section icon={<Link2 className="size-5" />} title={t(`${C}.settlements`)}>
        {data.settlements.length > 0 ? (
          <Table<Settlement>
            rowKey={(row) => `${row.counterpartyId}-${row.accountNumber}-${row.settlementDocumentId ?? "x"}`}
            size="small"
            columns={settlementColumns}
            dataSource={data.settlements}
            pagination={false}
            scroll={{ x: "max-content" }}
          />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t(`${C}.noSettlements`)} />
        )}
      </Section>
      <div className="min-w-0 space-y-2">
        {data.counterparties.length > 0 && (
          <Section icon={<Scale className="size-5" />} title={t(`${C}.debt`)}>
            <div className="space-y-3">
              {data.counterparties.map((row) => (
                <div key={row.counterpartyId} className="rounded-lg border border-border bg-surface-muted px-3 py-2.5">
                  <div className="mb-1 text-xs text-secondary-text">
                    <OpenRecordLink path={selectListEndpoints.counterpartiesSelectList} id={row.counterpartyId}>
                      {row.counterpartyName}
                    </OpenRecordLink>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold tabular-nums">
                    <Tooltip title={t(`${C}.before`)}>{debt(row.before)}</Tooltip>
                    <ArrowRight className="size-4 text-secondary-text" />
                    <Tooltip title={t(`${C}.after`)}>{debt(row.after)}</Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}
        {data.money.length > 0 && (
          <Section icon={<Landmark className="size-5" />} title={t(`${C}.money`)}>
            <div className="space-y-3">
              {data.money.map((row) => (
                <div key={`${row.accountNumber}-${row.analytic}`} className="rounded-lg border border-border bg-surface-muted px-3 py-2.5">
                  <div className="mb-1 text-xs text-secondary-text">
                    {row.accountNumber} {row.analytic ?? row.accountName}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold tabular-nums">
                    <Tooltip title={t(`${C}.before`)}>
                      <span className={row.before < 0 ? "text-danger" : undefined}>{numberSpacing(row.before, undefined, true)}</span>
                    </Tooltip>
                    <ArrowRight className="size-4 text-secondary-text" />
                    <Tooltip title={t(`${C}.after`)}>
                      <span className={row.after < 0 ? "text-danger" : undefined}>{numberSpacing(row.after, undefined, true)}</span>
                    </Tooltip>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
