import { Button, Popconfirm, Segmented, Table, Tag, Tooltip } from "antd";
import type { TableColumnsType } from "antd";
import { BadgeCheck, RefreshCw } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router";
import { formatDate } from "@/utils/utils";
import { errorText, useCheckOneCNames, useDecideOneCNames, useOneCNameCheck, useOneCNames, type OneCNameSuggestion } from "./api";

const CounterpartyCardModal = lazy(
  () => import("@/modules/settings/pages/counterparty/screens/CounterpartyCardModal"),
);

const N = "settings.integrations.onec.names";

/**
 * «Nomlarni tekshirish»: what 1C named its own way («банк», «ООО DOWNTOWN GROUP», a STIR glued into the
 * name) checked by its code — a counterparty by the STIR in the tax register, an account by its bank's MFO
 * in the Central Bank's classifier — and offered as the official name; the accountant applies or dismisses.
 */
export function OneCNamesCard() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState<"PENDING" | "ALL">("PENDING");
  const [selected, setSelected] = useState<number[]>([]);
  const queryClient = useQueryClient();
  // the wrong-STIR row being settled in the counterparty's card
  const [card, setCard] = useState<OneCNameSuggestion | null>(null);
  const names = useOneCNames();
  const check = useCheckOneCNames();
  const decide = useDecideOneCNames();
  // the check runs on the server (the register answers a STIR in seconds): its state is asked every few seconds
  // the check this card started (its start time, as the server gave it): only its own end is told
  const [run, setRun] = useState<string | null>(null);
  const state = useOneCNameCheck(run !== null);
  const current = state.data;
  // over when the server has none (restarted) or this check (or a later one) has ended — never by an earlier one's end
  const over =
    run !== null &&
    !state.isFetching &&
    current !== undefined &&
    (current === null || (!current.checking && Date.parse(current.startedAt) >= Date.parse(run)));
  const checking = check.isPending || (run !== null && !over);
  const [seenFinish, setSeenFinish] = useState<string | null>(null);
  if (over) {
    setSeenFinish(current?.finishedAt ?? run);
    setRun(null);
  }

  // a finished check: its offers are read and told
  const refetchNames = names.refetch;
  useEffect(() => {
    if (!seenFinish) return;
    void refetchNames();
    if (!state.data) return;
    if (state.data.failed) toast.error(t(`${N}.checkFailed`));
    else toast.success(state.data.suggested > 0 ? t(`${N}.found`, { count: state.data.suggested }) : t(`${N}.nothingNew`));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- told once per finished check
  }, [seenFinish]);

  // while it runs, the offers saved so far show up
  useEffect(() => {
    if (!checking) return;
    const timer = window.setInterval(() => void refetchNames(), 4000);
    return () => window.clearInterval(timer);
  }, [checking, refetchNames]);

  // opened from the notification: the card is brought into view
  const fromLink = params.get("names") === "1";
  useEffect(() => {
    if (fromLink) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [fromLink, names.isSuccess]);

  const rows = useMemo(
    () => (names.data ?? []).filter((row) => show === "ALL" || row.status === "PENDING" || row.status === "MISMATCH"),
    [names.data, show],
  );
  const pending = (names.data ?? []).filter((row) => row.status === "PENDING" || row.status === "MISMATCH").length;
  const chosen = selected.filter((id) => rows.some((row) => row.id === id && row.status === "PENDING"));

  const runCheck = (force: boolean) =>
    check.mutate(force, {
      onSuccess: (started) => {
        if (started) setRun(started.startedAt);
        else void names.refetch();
      },
      onError: (error) => toast.error(errorText(error, t(`${N}.checkFailed`))),
    });

  const onDecide = (apply: boolean, ids: number[]) =>
    decide.mutate(
      { ids, apply },
      {
        onSuccess: (count) => {
          toast.success(t(apply ? `${N}.applied` : `${N}.dismissed`, { count }));
          setSelected([]);
          setCard(null);
          // the name is shown in many places: each takes the new one
          if (apply) void queryClient.invalidateQueries();
        },
        onError: (error) => toast.error(errorText(error, t(`${N}.decideFailed`))),
      },
    );

  const columns: TableColumnsType<OneCNameSuggestion> = [
    {
      title: t(`${N}.kind`),
      dataIndex: "entityType",
      width: 130,
      render: (type: string) => <Tag>{t(`${N}.kinds.${type}`, { defaultValue: type })}</Tag>,
    },
    {
      title: t(`${N}.current`),
      width: 300,
      render: (_, row) => (
        <div className="min-w-0">
          {/* struck out only where the official name would take its place: a wrong STIR changes no name */}
          <div
            className={`break-words ${row.status === "MISMATCH" ? "font-medium text-heading" : "text-secondary-text line-through decoration-danger/60"}`}
          >{row.currentName ?? "—"}</div>
          {row.currentFullName && row.currentFullName !== row.currentName && (
            <div className="text-xs text-muted">{row.currentFullName}</div>
          )}
        </div>
      ),
    },
    {
      title: t(`${N}.official`),
      width: 380,
      render: (_, row) => (
        <div className="min-w-0">
          {row.status === "MISMATCH" && (
            <div className="mb-1 rounded bg-warning-soft px-2 py-1 text-xs text-warning">{t(`${N}.mismatch`)}</div>
          )}
          <div className={`break-words ${row.status === "MISMATCH" ? "text-secondary-text" : "font-medium text-heading"}`}>{row.suggestedName ?? "—"}</div>
          {row.suggestedFullName && row.suggestedFullName !== row.suggestedName && (
            <div className="text-xs text-secondary-text">{row.suggestedFullName}</div>
          )}
        </div>
      ),
    },
    {
      title: t(`${N}.source`),
      width: 220,
      render: (_, row) => (
        <Tooltip title={t(`${N}.checkedAt`, { date: formatDate(row.checkedAt) })}>
          <div className="text-xs">
            <div>{t(`${N}.sources.${row.source}`, { defaultValue: row.source })}</div>
            {row.code && (
              <div className="text-secondary-text">
                {row.source === "BANK_CLASSIFIER" ? "MFO" : "STIR"} {row.code}
              </div>
            )}
          </div>
        </Tooltip>
      ),
    },
    {
      title: t(`${N}.status`),
      width: 290,
      render: (_, row) =>
        row.status === "MISMATCH" ? (
          <div className="flex flex-wrap gap-1">
            {row.entityType === "counterparty" && (
              <Button size="small" type="primary" onClick={() => setCard(row)}>
                {t(`${N}.openCard`)}
              </Button>
            )}
            <Popconfirm
              title={t(`${N}.applyMismatch`, { from: row.currentName, to: row.suggestedName })}
              description={t(`${N}.applyMismatchHint`)}
              overlayStyle={{ maxWidth: 420 }}
              onConfirm={() => onDecide(true, [row.id])}
            >
              <Button size="small" disabled={!row.suggestedName} loading={decide.isPending}>
                {t(`${N}.apply`)}
              </Button>
            </Popconfirm>
            <Tooltip title={t(`${N}.keepHint`)}>
              <Button size="small" loading={decide.isPending} onClick={() => onDecide(false, [row.id])}>
                {t(`${N}.keep`)}
              </Button>
            </Tooltip>
          </div>
        ) : row.status === "PENDING" ? (
          <div className="flex gap-1">
            <Button size="small" type="primary" loading={decide.isPending} onClick={() => onDecide(true, [row.id])}>
              {t(`${N}.apply`)}
            </Button>
            <Button size="small" loading={decide.isPending} onClick={() => onDecide(false, [row.id])}>
              {t(`${N}.dismiss`)}
            </Button>
          </div>
        ) : (
          <Tag color={row.status === "APPLIED" ? "green" : "default"}>{t(`${N}.statuses.${row.status}`)}</Tag>
        ),
    },
  ];

  return (
    <div ref={ref} className={`space-y-3 rounded-lg border p-3 ${fromLink ? "flash-block border-brand" : "border-border"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BadgeCheck size={16} className="text-brand" />
          <span className="font-semibold">{t(`${N}.title`)}</span>
          {pending > 0 && <Tag color="blue">{t(`${N}.pendingCount`, { count: pending })}</Tag>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<"PENDING" | "ALL">
            size="small"
            value={show}
            onChange={setShow}
            options={[
              { value: "PENDING", label: t(`${N}.showPending`) },
              { value: "ALL", label: t(`${N}.showAll`) },
            ]}
          />
          <Button size="small" icon={<RefreshCw size={14} />} loading={checking} onClick={() => runCheck(false)}>
            {checking ? t(`${N}.checking`, { count: state.data?.checked ?? 0 }) : t(`${N}.check`)}
          </Button>
        </div>
      </div>
      <div className="text-sm text-secondary-text">{t(`${N}.hint`)}</div>
      {chosen.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-sm">{t(`${N}.selected`, { count: chosen.length })}</span>
          <Button size="small" type="primary" loading={decide.isPending} onClick={() => onDecide(true, chosen)}>
            {t(`${N}.applySelected`)}
          </Button>
          <Button size="small" loading={decide.isPending} onClick={() => onDecide(false, chosen)}>
            {t(`${N}.dismissSelected`)}
          </Button>
        </div>
      )}
      <Table<OneCNameSuggestion>
        size="small"
        rowKey="id"
        loading={names.isLoading}
        dataSource={rows}
        columns={columns}
        pagination={rows.length > 20 ? { pageSize: 20, showSizeChanger: false } : false}
        // fixed widths: inside the connection's expanded row a free table grows with the longest name
        tableLayout="fixed"
        scroll={{ x: 1350 }}
        locale={{ emptyText: show === "PENDING" ? t(`${N}.emptyPending`) : t(`${N}.empty`) }}
        rowSelection={{
          selectedRowKeys: chosen,
          onChange: (keys) => setSelected(keys as number[]),
          getCheckboxProps: (row) => ({ disabled: row.status !== "PENDING" }),
        }}
      />
      {card !== null && (
        <Suspense fallback={null}>
          <CounterpartyCardModal
            open
            id={card.entityId}
            onClose={() => setCard(null)}
            notice={
              <div className="mb-2 space-y-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm">
                <div>{t(`${N}.cardNotice`, { code: card.code })}</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex flex-col justify-between gap-2 rounded border border-border bg-surface p-2">
                    <div>
                      <div className="text-xs text-secondary-text">{t(`${N}.inCard`)}</div>
                      <div className="font-medium">{card.currentName ?? "—"}</div>
                    </div>
                    <Button size="small" loading={decide.isPending} onClick={() => onDecide(false, [card.id])}>
                      {t(`${N}.keepCard`)}
                    </Button>
                  </div>
                  <div className="flex flex-col justify-between gap-2 rounded border border-border bg-surface p-2">
                    <div>
                      <div className="text-xs text-secondary-text">{t(`${N}.inRegister`)}</div>
                      <div className="font-medium">{card.suggestedName ?? "—"}</div>
                    </div>
                    <Button size="small" type="primary" disabled={!card.suggestedName} loading={decide.isPending} onClick={() => onDecide(true, [card.id])}>
                      {t(`${N}.applyRegister`)}
                    </Button>
                  </div>
                </div>
                <div className="text-xs text-secondary-text">{t(`${N}.fixCodeHint`)}</div>
              </div>
            }
          />
        </Suspense>
      )}
    </div>
  );
}
