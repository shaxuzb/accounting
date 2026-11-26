import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Input, Select, Table, Tag, Tooltip } from "antd";
import { AlertTriangle, CheckCircle2, CircleAlert, CircleHelp, QrCode, RefreshCw, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import dayjs from "@/config/dayjs";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { useAppSelector } from "@/store/hooks";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { integrationPermissions } from "../constants/permissions";
import {
  aslBelgiConnectionKey,
  fetchMarkingMonitor,
  fetchMarkingProblems,
  markingMonitorKey,
  runMarkingMonitor,
  type MarkingCount,
  type MarkingProblem,
  type MarkingRun,
} from "./api";

const number = (value: number) => new Intl.NumberFormat("ru-RU").format(value);
const dateTime = (value: string) => dayjs(value).format("DD.MM.YYYY HH:mm");
const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 350;

function Tile({ label, value, hint, icon, tone }: { label: string; value: number; hint?: string; icon: React.ReactNode; tone: string }) {
  return (
    <Card className="border border-border p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-secondary-text">
        <span>{label}</span>
        <span className={tone}>{icon}</span>
      </div>
      <div className="mt-1 text-2xl font-semibold text-heading">{number(value)}</div>
      {hint && <div className="mt-0.5 text-xs text-secondary-text">{hint}</div>}
    </Card>
  );
}

/** One breakdown: each row a label, its count and its share of the whole. */
function Breakdown({ title, rows, label, base }: { title: string; rows: MarkingCount[]; label: (key: string) => string; base: number }) {
  const { t } = useTranslation();
  return (
    <Card className="border border-border p-4">
      <div className="mb-3 font-semibold text-heading">{title}</div>
      {rows.length === 0 ? (
        <div className="text-sm text-secondary-text">{t("aslBelgi.monitor.noData")}</div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row) => {
            const share = base > 0 ? Math.min(100, Math.round((row.count / base) * 100)) : 0;
            return (
              <Tooltip key={row.key} title={`${label(row.key)}: ${number(row.count)} (${share}%)`}>
                <div>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-text">{label(row.key)}</span>
                    <span className="shrink-0 font-medium text-heading">{number(row.count)}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-(--theme-brand)" style={{ width: `${Math.max(share, 1)}%` }} />
                  </div>
                </div>
              </Tooltip>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/** What the daily check knows about every marked unit of the organization. */
export default function AslBelgiMonitor() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const organizationId = useAppSelector((state) => state.organization.id);
  const monitorKey = [...markingMonitorKey, organizationId];
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<string | undefined>();
  const [reason, setReason] = useState<string | undefined>();
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText]);

  const monitor = useQuery({ queryKey: monitorKey, queryFn: fetchMarkingMonitor });
  const problems = useQuery({
    queryKey: [...monitorKey, "problems", page, result, reason, search],
    queryFn: () => fetchMarkingProblems({ page, pageSize: PAGE_SIZE, result, reason, search: search || undefined }),
  });
  const run = useMutation({
    mutationFn: runMarkingMonitor,
    onSuccess: (next) => {
      queryClient.setQueryData(monitorKey, next);
      void queryClient.invalidateQueries({ queryKey: [...monitorKey, "problems"] });
      void queryClient.invalidateQueries({ queryKey: aslBelgiConnectionKey });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(t("aslBelgi.monitor.done"));
    },
    onError: errorHandlers,
  });

  const data = monitor.data;
  if (!data || data.connection.status === "NOT_CONNECTED") return null;

  const reasonLabel = (key: string) => t(`aslBelgi.check.reasons.${key}`);
  const statusLabel = (key: string) => t(`aslBelgi.monitor.statuses.${key}`, { defaultValue: key });
  const stockLabel = (key: string) => t(`aslBelgi.monitor.stocks.${key}`, { defaultValue: key });
  const ownerLabel = (key: string) => t(`aslBelgi.monitor.owners.${key}`, { defaultValue: key });
  const checkedUnits = data.ok + data.warning + data.error;
  const history = [...data.history].reverse();

  return (
    <div className="space-y-3">
      <Card className="border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-lg font-semibold text-heading">{t("aslBelgi.monitor.title")}</div>
            <div className="text-sm text-secondary-text">
              {data.lastRun
                ? t("aslBelgi.monitor.lastRun", { at: dateTime(data.lastRun.finishedAt) })
                : t("aslBelgi.monitor.description")}
            </div>
          </div>
          <PermissionCard permission={integrationPermissions.connect}>
            <Button type="primary" icon={<RefreshCw className="size-4" />} loading={run.isPending} onClick={() => run.mutate()}>
              {t("aslBelgi.monitor.run")}
            </Button>
          </PermissionCard>
        </div>
      </Card>

      {data.lastRun?.problem && (
        <Alert
          showIcon
          type="warning"
          message={t("aslBelgi.monitor.lastProblem")}
          description={t(`aslBelgi.check.notice.${data.lastRun.problem}`)}
        />
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile label={t("aslBelgi.monitor.total")} value={data.total} icon={<QrCode className="size-4" />} tone="text-secondary-text" />
        <Tile label={t("aslBelgi.monitor.ok")} value={data.ok} icon={<CheckCircle2 className="size-4" />} tone="text-emerald-600" />
        <Tile label={t("aslBelgi.monitor.warning")} value={data.warning} icon={<AlertTriangle className="size-4" />} tone="text-amber-600" />
        <Tile label={t("aslBelgi.monitor.error")} value={data.error} icon={<CircleAlert className="size-4" />} tone="text-rose-600" />
        <Tile label={t("aslBelgi.monitor.unchecked")} value={data.unchecked} icon={<CircleHelp className="size-4" />} tone="text-secondary-text" />
        <Tile
          label={t("aslBelgi.monitor.overrides")}
          value={data.overrides}
          hint={t("aslBelgi.monitor.overridesHint", { count: data.overridesLast30Days })}
          icon={<ShieldAlert className="size-4" />}
          tone="text-secondary-text"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Breakdown title={t("aslBelgi.monitor.byStock")} rows={data.byStock} label={stockLabel} base={data.total} />
        <Breakdown title={t("aslBelgi.monitor.byAslStatus")} rows={data.byAslStatus} label={statusLabel} base={checkedUnits} />
        <Breakdown title={t("aslBelgi.monitor.byOwner")} rows={data.byOwner} label={ownerLabel} base={checkedUnits} />
        <Breakdown title={t("aslBelgi.monitor.byReason")} rows={data.byReason} label={reasonLabel} base={checkedUnits} />
      </div>

      <Card className="border border-border p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-heading">{t("aslBelgi.monitor.problems")}</div>
          <div className="flex flex-wrap gap-2">
            <Input
              allowClear
              className="w-56"
              placeholder={t("aslBelgi.monitor.search")}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <Select
              allowClear
              className="w-40"
              placeholder={t("aslBelgi.monitor.allResults")}
              value={result}
              onChange={(value) => {
                setResult(value);
                setPage(1);
              }}
              options={[
                { value: "ERROR", label: t("aslBelgi.monitor.error") },
                { value: "WARNING", label: t("aslBelgi.monitor.warning") },
              ]}
            />
            <Select
              allowClear
              className="w-64"
              placeholder={t("aslBelgi.monitor.allReasons")}
              value={reason}
              onChange={(value) => {
                setReason(value);
                setPage(1);
              }}
              options={data.byReason.map((row) => ({ value: row.key, label: `${reasonLabel(row.key)} (${row.count})` }))}
            />
          </div>
        </div>
        <Table<MarkingProblem>
          rowKey="id"
          size="small"
          loading={problems.isFetching}
          dataSource={problems.data?.items ?? []}
          scroll={{ x: 1100 }}
          locale={{ emptyText: t("aslBelgi.monitor.noProblems") }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: problems.data?.total ?? 0,
            showSizeChanger: false,
            onChange: setPage,
          }}
          columns={[
            {
              title: t("aslBelgi.monitor.product"),
              key: "product",
              width: 260,
              render: (_, row) => (
                <div>
                  <div className="font-medium">{row.productName}</div>
                  {row.aslProductName && <div className="text-xs text-secondary-text">{row.aslProductName}</div>}
                </div>
              ),
            },
            { title: t("aslBelgi.monitor.code"), dataIndex: "code", width: 240, render: (code: string) => <span className="font-mono text-xs break-all">{code}</span> },
            {
              title: t("aslBelgi.monitor.reason"),
              key: "reason",
              width: 280,
              render: (_, row) => (
                <div className="flex items-start gap-2">
                  <Tag color={row.result === "ERROR" ? "red" : "orange"} className="m-0 shrink-0">
                    {t(`aslBelgi.check.results.${row.result}`)}
                  </Tag>
                  <span className="text-xs">{row.reasons.map(reasonLabel).join(" · ")}</span>
                </div>
              ),
            },
            { title: t("aslBelgi.monitor.stock"), key: "stock", width: 130, render: (_, row) => stockLabel(row.stockStatusId?.toString() ?? "NONE") },
            { title: t("aslBelgi.monitor.aslStatus"), key: "asl", width: 140, render: (_, row) => statusLabel(row.aslStatus ?? "NOT_FOUND") },
            { title: t("aslBelgi.monitor.owner"), dataIndex: "owner", width: 120, render: ownerLabel },
            { title: t("aslBelgi.monitor.since"), dataIndex: "problemSince", width: 130, render: (value: string | null) => (value ? dateTime(value) : "—") },
          ]}
        />
      </Card>

      <div className="grid gap-3 xl:grid-cols-2">
        <Card className="border border-border p-4">
          <div className="mb-3 font-semibold text-heading">{t("aslBelgi.monitor.products")}</div>
          <Table
            rowKey="productId"
            size="small"
            pagination={false}
            dataSource={data.products}
            scroll={{ x: 480 }}
            columns={[
              { title: t("aslBelgi.monitor.product"), dataIndex: "productName" },
              { title: t("aslBelgi.monitor.total"), dataIndex: "total", width: 90, align: "right", render: number },
              { title: t("aslBelgi.monitor.ok"), dataIndex: "ok", width: 80, align: "right", render: number },
              { title: t("aslBelgi.monitor.warning"), dataIndex: "warning", width: 110, align: "right", render: number },
              { title: t("aslBelgi.monitor.error"), dataIndex: "error", width: 80, align: "right", render: number },
            ]}
          />
        </Card>
        <Card className="border border-border p-4">
          <div className="mb-3 font-semibold text-heading">{t("aslBelgi.monitor.history")}</div>
          <Table<MarkingRun>
            rowKey="startedAt"
            size="small"
            dataSource={history}
            pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
            scroll={{ x: 560 }}
            columns={[
              { title: t("aslBelgi.monitor.date"), dataIndex: "finishedAt", width: 140, render: dateTime },
              { title: t("aslBelgi.monitor.total"), dataIndex: "total", width: 80, align: "right", render: number },
              { title: t("aslBelgi.monitor.warning"), dataIndex: "warning", width: 110, align: "right", render: number },
              { title: t("aslBelgi.monitor.error"), dataIndex: "error", width: 80, align: "right", render: number },
              { title: t("aslBelgi.monitor.newProblems"), dataIndex: "newProblems", width: 110, align: "right", render: number },
              {
                title: t("aslBelgi.monitor.runState"),
                key: "state",
                width: 110,
                render: (_, row) =>
                  row.problem ? (
                    <Tooltip title={t(`aslBelgi.check.notice.${row.problem}`)}>
                      <Tag color="orange" className="m-0">{t("aslBelgi.monitor.warning")}</Tag>
                    </Tooltip>
                  ) : (
                    <Tag color="green" className="m-0">{t("aslBelgi.monitor.runOk")}</Tag>
                  ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
