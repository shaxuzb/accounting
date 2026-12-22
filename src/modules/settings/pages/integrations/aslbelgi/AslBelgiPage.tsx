import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Input, Popconfirm, Spin, Tag } from "antd";
import { KeyRound, PlugZap, Power, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import Card from "@/components/ui/card/Card";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { $axiosPrivate } from "@/services/AxiosService";
import { errorHandlers } from "@/utils/helpers/errorHandlers";
import { integrationPermissions } from "../constants/permissions";
import AslBelgiMonitor from "./AslBelgiMonitor";
import { aslBelgiConnectionEndpoint as endpoint, aslBelgiConnectionKey, fetchAslBelgiConnection, type AslBelgiConnection } from "./api";

const statusColor: Record<AslBelgiConnection["status"], string> = {
  NOT_CONNECTED: "default",
  ACTIVE: "green",
  EXPIRING: "orange",
  EXPIRED: "red",
  REJECTED: "red",
};

/** The organization's own ASL BELGISI API key: the operator confirms it belongs to this INN. */
export default function AslBelgiPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState("");
  const connection = useQuery({ queryKey: aslBelgiConnectionKey, queryFn: fetchAslBelgiConnection });
  const data = connection.data;
  const connected = Boolean(data && data.status !== "NOT_CONNECTED");

  const refresh = (next?: AslBelgiConnection) => {
    if (next) queryClient.setQueryData(aslBelgiConnectionKey, next);
    else void queryClient.invalidateQueries({ queryKey: aslBelgiConnectionKey });
  };
  const connect = useMutation({
    mutationFn: () => $axiosPrivate.put<AslBelgiConnection>(endpoint, { apiKey: apiKey.trim() }).then((res) => res.data),
    onSuccess: (next) => {
      setApiKey("");
      refresh(next);
      toast.success(t("aslBelgi.connection.connected"));
    },
    onError: errorHandlers,
  });
  const test = useMutation({
    mutationFn: () => $axiosPrivate.post<AslBelgiConnection>(`${endpoint}/test`).then((res) => res.data),
    onSuccess: (next) => {
      refresh(next);
      toast.success(t("aslBelgi.connection.testOk"));
    },
    onError: (error) => {
      errorHandlers(error);
      refresh();
    },
  });
  const disconnect = useMutation({
    mutationFn: () => $axiosPrivate.delete(endpoint),
    onSuccess: () => {
      refresh();
      toast.success(t("aslBelgi.connection.disconnected"));
    },
    onError: errorHandlers,
  });

  if (connection.isLoading) return <Spin className="block py-12" />;

  return (
    <div className="w-full space-y-3">
      <Card className="border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">AB</div>
            <div>
              <div className="text-lg font-semibold">{t("settings.integrations.items.aslBelgi.name")}</div>
              <div className="text-sm text-secondary-text">{t("aslBelgi.connection.subtitle")}</div>
            </div>
          </div>
          {data && <Tag color={statusColor[data.status]} className="m-0">{t(`aslBelgi.connection.statuses.${data.status}`)}</Tag>}
        </div>
      </Card>

      {data?.status === "EXPIRING" && (
        <Alert showIcon type="warning" message={t("aslBelgi.connection.expiring", { days: data.daysLeft ?? 0 })} />
      )}
      {data?.status === "EXPIRED" && <Alert showIcon type="error" message={t("aslBelgi.connection.expired")} />}
      {data?.status === "REJECTED" && <Alert showIcon type="error" message={t("aslBelgi.connection.rejected")} />}

      <Card className="border border-border p-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <div className="text-sm text-secondary-text">{t("aslBelgi.connection.tin")}</div>
            <div className="mt-1 font-semibold">{data?.organizationTin ?? "—"}</div>
          </div>
          <div>
            <div className="text-sm text-secondary-text">{t("aslBelgi.connection.key")}</div>
            <div className="mt-1 font-mono font-semibold">{data?.keyHint ?? "—"}</div>
          </div>
          <div>
            <div className="text-sm text-secondary-text">{t("aslBelgi.connection.expiresOn")}</div>
            <div className="mt-1 font-semibold">{data?.expiresOn ? dayjs(data.expiresOn).format("DD.MM.YYYY") : "—"}</div>
          </div>
        </div>
      </Card>

      <PermissionCard permission={integrationPermissions.connect}>
        <Card className="space-y-3 border border-border p-4">
          <div>
            <div className="font-semibold">{connected ? t("aslBelgi.connection.replaceKey") : t("aslBelgi.connection.enterKey")}</div>
            <div className="mt-1 text-sm text-secondary-text">{t("aslBelgi.connection.keyHelp")}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Input.Password
              className="min-w-64 flex-1"
              style={{ height: 38 }}
              autoComplete="new-password"
              prefix={<KeyRound className="size-4 text-secondary-text" />}
              placeholder={t("aslBelgi.connection.keyPlaceholder")}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
            />
            <Button
              type="primary"
              style={{ height: 38 }}
              icon={<PlugZap className="size-4" />}
              loading={connect.isPending}
              disabled={!apiKey.trim()}
              onClick={() => connect.mutate()}
            >
              {t("aslBelgi.connection.connect")}
            </Button>
            {connected && (
              <Button style={{ height: 38 }} icon={<RefreshCw className="size-4" />} loading={test.isPending} onClick={() => test.mutate()}>
                {t("aslBelgi.connection.test")}
              </Button>
            )}
            {connected && (
              <Popconfirm title={t("aslBelgi.connection.disconnectConfirm")} onConfirm={() => disconnect.mutate()}>
                <Button danger style={{ height: 38 }} icon={<Power className="size-4" />} loading={disconnect.isPending}>
                  {t("aslBelgi.connection.disconnect")}
                </Button>
              </Popconfirm>
            )}
          </div>
        </Card>
      </PermissionCard>

      <AslBelgiMonitor />
    </div>
  );
}
