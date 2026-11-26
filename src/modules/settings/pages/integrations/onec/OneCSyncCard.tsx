import { Alert, Button, DatePicker, InputNumber, Radio, Switch, Tag } from "antd";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import dayjs from "@/config/dayjs";
import { formatDate } from "@/utils/utils";
import { errorText, useSyncOneCNow, useUpdateOneCSync, type OneCConnection, type OneCSyncMode } from "./api";

const S = "settings.integrations.onec.sync";

/**
 * «Avtomatik sinxron»: the agent, kept running, brings 1C's new and changed documents every so many
 * minutes; they are imported at once (nothing to settle) or left in the preview, as chosen here.
 */
export function OneCSyncCard({ connection, busy }: { connection: OneCConnection; busy: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const save = useUpdateOneCSync();
  const syncNow = useSyncOneCNow();
  const [enabled, setEnabled] = useState(connection.syncEnabled);
  const [interval, setInterval] = useState(connection.syncIntervalMinutes);
  const [mode, setMode] = useState<OneCSyncMode>(connection.syncMode ?? "AUTO");
  const [cutoff, setCutoff] = useState(connection.cutoffDate ? dayjs(connection.cutoffDate) : null);
  const changed =
    enabled !== connection.syncEnabled ||
    interval !== connection.syncIntervalMinutes ||
    mode !== connection.syncMode ||
    (cutoff?.format("YYYY-MM-DD") ?? null) !== (connection.cutoffDate ? dayjs(connection.cutoffDate).format("YYYY-MM-DD") : null);

  const submit = () =>
    save.mutate(
      {
        connectionId: connection.id,
        syncEnabled: enabled,
        syncIntervalMinutes: interval,
        cutoffDate: cutoff ? cutoff.format("YYYY-MM-DD") : null,
        syncMode: mode,
      },
      {
        onSuccess: () => toast.success(t(`${S}.saved`)),
        onError: (error) => toast.error(errorText(error, t("settings.integrations.onec.error"))),
      },
    );

  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Switch checked={enabled} onChange={setEnabled} disabled={connection.status !== "ACTIVE"} />
          <span className="font-semibold">{t(`${S}.title`)}</span>
          {connection.syncEnabled && <Tag color={connection.isOnline ? "green" : "orange"}>{t(connection.isOnline ? `${S}.on` : `${S}.agentOffline`)}</Tag>}
        </div>
        <div className="flex items-center gap-2">
          {connection.lastSyncAt && (
            <span className="text-xs text-secondary-text">
              {t(`${S}.last`, { date: formatDate(connection.lastSyncAt, "DD.MM.YYYY HH:mm") })}
              {connection.lastSyncRunId && (
                <Button type="link" size="small" onClick={() => navigate(`runs/${connection.lastSyncRunId}`)}>
                  №{connection.lastSyncRunId}
                </Button>
              )}
            </span>
          )}
          <Button
            icon={<RefreshCw className="size-4" />}
            loading={syncNow.isPending}
            disabled={busy || connection.status !== "ACTIVE"}
            onClick={() =>
              syncNow.mutate(connection.id, {
                onSuccess: () => toast.success(t(`${S}.started`)),
                onError: (error) => toast.error(errorText(error, t("settings.integrations.onec.error"))),
              })
            }
          >
            {t(`${S}.now`)}
          </Button>
        </div>
      </div>
      <div className="text-xs text-secondary-text">{t(`${S}.hint`)}</div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          {t(`${S}.every`)}
          <InputNumber min={5} max={1440} value={interval} onChange={(value) => setInterval(value ?? 15)} className="w-24" />
          {t(`${S}.minutes`)}
        </label>
        <label className="flex items-center gap-2 text-sm">
          {t(`${S}.from`)}
          <DatePicker value={cutoff} onChange={setCutoff} format="DD.MM.YYYY" placeholder={t(`${S}.fromDefault`)} />
        </label>
        <Radio.Group value={mode} onChange={(event) => setMode(event.target.value)} optionType="button">
          <Radio.Button value="AUTO">{t(`${S}.modes.AUTO`)}</Radio.Button>
          <Radio.Button value="REVIEW">{t(`${S}.modes.REVIEW`)}</Radio.Button>
        </Radio.Group>
        <Button type="primary" disabled={!changed} loading={save.isPending} onClick={submit}>
          {t(`${S}.save`)}
        </Button>
      </div>
      <Alert type="info" showIcon message={t(`${S}.modeHints.${mode}`)} />
    </div>
  );
}
