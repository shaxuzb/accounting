import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import { $axiosPrivate } from "@/services/AxiosService";
import { useAppSelector } from "@/store/hooks";
import type { DashboardFilters } from "../types/type";
import type { AccountingWork, AccountingWorker, AccountingWorkers } from "./types";

const W = "dashboard.ceo.work";
const date = (value: string | null | undefined, format = "DD.MM.YYYY") => (value ? dayjs(value).format(format) : "—");

type Tone = "good" | "warn" | "bad" | "none";
const toneText: Record<Tone, string> = {
  good: "text-emerald-600",
  warn: "text-amber-600",
  bad: "text-rose-600",
  none: "text-heading",
};

/**
 * How the accountants work: the books' freshness, the months and drafts left open, how soon documents are
 * entered and errors settled; and, for those who may see the users' activity, who did how much of it.
 */
export default function AccountingWorkCard({ work, filters }: { work: AccountingWork; filters: DashboardFilters }) {
  const { t } = useTranslation();
  const organizationId = useAppSelector((state) => state.organization.id);
  const allowed = useAppSelector((state) => (state.auth.user?.user.permissions ?? []).includes("USER_ACTIVITY_VIEW"));
  const { data: workers } = useQuery({
    queryKey: ["dashboard", "accounting-work", "users", organizationId, filters.dateFrom, filters.dateTo],
    queryFn: async () =>
      (await $axiosPrivate.get<AccountingWorkers>("/dashboard/accounting-work/users", {
        params: { dateFrom: filters.dateFrom ?? undefined, dateTo: filters.dateTo ?? undefined },
      })).data,
    enabled: organizationId > 0 && allowed,
    retry: false,
  });

  const behind = work.daysBehind;
  const tiles: Array<{ key: string; value: ReactNode; note: string; tone: Tone }> = [
    {
      key: "through",
      value: date(work.enteredThrough),
      note: behind === null ? t(`${W}.noDocuments`) : behind === 0 ? t(`${W}.today`) : t(`${W}.behind`, { days: behind }),
      tone: behind === null ? "none" : behind <= work.lateAfterDays ? "good" : behind > 10 ? "bad" : "warn",
    },
    {
      key: "months",
      value: work.openMonths,
      note: work.lastClosedMonth ? t(`${W}.lastClosed`, { month: date(work.lastClosedMonth, "MM.YYYY") }) : t(`${W}.neverClosed`),
      tone: work.openMonths === 0 ? "good" : work.openMonths === 1 ? "warn" : "bad",
    },
    {
      key: "drafts",
      value: work.drafts,
      note: work.drafts ? t(`${W}.oldestDraft`, { date: date(work.oldestDraft) }) : t(`${W}.noDrafts`),
      tone: work.drafts === 0 ? "good" : "warn",
    },
    {
      key: "late",
      value: work.entered === 0 ? "—" : `${work.enteredLate} / ${work.entered}`,
      note: work.entered === 0
        ? t(`${W}.${work.keptInOneC ? "enteredInOneC" : "nothingEntered"}`)
        : t(`${W}.averageDelay`, { days: (work.averageDelayDays ?? 0).toLocaleString("ru-RU") }),
      tone: work.entered === 0 ? "none" : work.enteredLate === 0 ? "good" : work.enteredLate * 5 > work.entered ? "bad" : "warn",
    },
    {
      key: "issues",
      value: work.issuesOpen,
      note: t(`${W}.issuesNote`, { found: work.issuesFound, resolved: work.issuesResolved }),
      tone: work.issuesOpen === 0 ? "good" : "warn",
    },
  ];

  const number = (value: number) => (value ? value.toLocaleString("ru-RU") : "—");
  const columns: TableColumnsType<AccountingWorker> = [
    {
      title: t(`${W}.columns.name`), dataIndex: "name",
      render: (_, row) => (
        <span>
          <span className="block font-medium text-heading">{row.name}</span>
          {row.roleName && <span className="block text-xs text-(--theme-text-secondary)">{row.roleName}</span>}
        </span>
      ),
    },
    { title: t(`${W}.columns.lastSeen`), dataIndex: "lastSeenAt", width: 150, render: (value: string | null) => date(value, "DD.MM.YYYY HH:mm") },
    {
      title: t(`${W}.columns.worked`), dataIndex: "workedMinutes", width: 180, align: "right",
      render: (value: number) => (value ? t(`${W}.hours`, { hours: Math.floor(value / 60), minutes: value % 60 }) : "—"),
    },
    { title: t(`${W}.columns.entered`), dataIndex: "entered", width: 110, align: "right", render: number },
    {
      title: t(`${W}.columns.late`), dataIndex: "enteredLate", width: 110, align: "right",
      render: (value: number) => <span className={value ? "font-semibold text-rose-600" : ""}>{number(value)}</span>,
    },
    { title: t(`${W}.columns.posted`), dataIndex: "posted", width: 110, align: "right", render: number },
    { title: t(`${W}.columns.edited`), dataIndex: "edited", width: 110, align: "right", render: number },
    { title: t(`${W}.columns.cancelled`), dataIndex: "cancelled", width: 120, align: "right", render: number },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.key} className="rounded-xl border border-border px-3 py-2.5">
            <div className="text-xs font-medium text-(--theme-text-secondary)">{t(`${W}.tiles.${tile.key}`)}</div>
            <div className={`mt-0.5 text-xl font-bold ${toneText[tile.tone]}`}>{tile.value}</div>
            <div className="text-xs text-(--theme-text-secondary)">{tile.note}</div>
          </div>
        ))}
      </div>

      {work.keptInOneC && (
        <p className="text-sm text-(--theme-text-secondary)">
          {t(`${W}.oneC`, { count: work.oneCDocuments, at: date(work.oneCLastReadAt, "DD.MM.YYYY HH:mm") })}
        </p>
      )}
      {workers && workers.oneC.length > 0 && (
        <div>
          <div className="mb-1 text-sm font-semibold text-heading">{t(`${W}.oneCTitle`)}</div>
          <div className="flex flex-wrap gap-2">
            {workers.oneC.map((row) => (
              <span key={row.name ?? ""} className="rounded-lg border border-border px-3 py-1.5 text-sm">
                <span className={row.name ? "font-medium text-heading" : "text-amber-600"}>{row.name ?? t(`${W}.nobody`)}</span>
                {" — "}
                {t(`${W}.documents`, { count: row.documents })}
              </span>
            ))}
          </div>
        </div>
      )}
      {workers && (
        <div>
          <div className="mb-1 text-sm font-semibold text-heading">{t(`${W}.usersTitle`)}</div>
          <Table<AccountingWorker> size="small" rowKey="userId" columns={columns} dataSource={workers.users} scroll={{ x: 950 }}
            pagination={workers.users.length > 10 ? { pageSize: 10, showSizeChanger: false } : false} />
        </div>
      )}
    </div>
  );
}
