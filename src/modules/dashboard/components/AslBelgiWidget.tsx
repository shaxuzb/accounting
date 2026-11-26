import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Tag } from "antd";
import { AlertTriangle, CheckCircle2, ChevronRight, CircleAlert, CircleHelp, QrCode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import dayjs from "@/config/dayjs";
import PermissionCard from "@/components/ui/card/PermissionCard";
import { useAppSelector } from "@/store/hooks";
import { fetchMarkingMonitor, markingMonitorKey } from "@/modules/settings/pages/integrations/aslbelgi/api";
import { integrationPermissions } from "@/modules/settings/pages/integrations/constants/permissions";
import DashboardSection from "./DashboardSection";

const number = (value: number) => new Intl.NumberFormat("ru-RU").format(value);

function Content() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const organizationId = useAppSelector((state) => state.organization.id);
  const { data } = useQuery({
    queryKey: [...markingMonitorKey, organizationId],
    queryFn: fetchMarkingMonitor,
    enabled: Boolean(organizationId),
    retry: false,
  });

  // an organization without marked goods or a key has nothing to see here
  if (!data || (data.connection.status === "NOT_CONNECTED" && data.total === 0)) return null;

  const open = () => navigate("/main/settings/integrations/asl-belgi");
  const tiles = [
    { key: "total", value: data.total, icon: QrCode, tone: "text-(--theme-text-secondary)" },
    { key: "ok", value: data.ok, icon: CheckCircle2, tone: "text-emerald-600" },
    { key: "warning", value: data.warning, icon: AlertTriangle, tone: "text-amber-600" },
    { key: "error", value: data.error, icon: CircleAlert, tone: "text-rose-600" },
    { key: "unchecked", value: data.unchecked, icon: CircleHelp, tone: "text-(--theme-text-secondary)" },
  ];
  const topReasons = data.byReason.slice(0, 4);
  const keyDays = data.connection.daysLeft;

  return (
    <DashboardSection
      title={t("aslBelgi.monitor.title")}
      description={
        data.lastRun
          ? t("aslBelgi.monitor.lastRun", { at: dayjs(data.lastRun.finishedAt).format("DD.MM.YYYY HH:mm") })
          : t("aslBelgi.monitor.neverRun")
      }
      icon={<QrCode className="size-5" />}
      extra={
        <div className="flex items-center gap-2">
          {keyDays != null && (
            <Tag color={keyDays <= 14 ? "orange" : "default"} className="m-0">
              {t("aslBelgi.monitor.keyDays", { days: keyDays })}
            </Tag>
          )}
          <Button size="small" onClick={open} icon={<ChevronRight className="size-4" />} iconPosition="end">
            {t("aslBelgi.monitor.open")}
          </Button>
        </div>
      }
    >
      {data.connection.status === "NOT_CONNECTED" && (
        <Alert className="mb-3" showIcon type="info" message={t("aslBelgi.monitor.notConnected")} />
      )}
      {data.lastRun?.problem && (
        <Alert className="mb-3" showIcon type="warning" message={t(`aslBelgi.check.notice.${data.lastRun.problem}`)} />
      )}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {tiles.map(({ key, value, icon: Icon, tone }) => (
          <button
            key={key}
            type="button"
            onClick={open}
            className="rounded-xl border border-border bg-(--theme-bg-muted) px-3 py-2.5 text-left hover:border-(--theme-brand)"
          >
            <span className="flex items-center justify-between gap-2 text-xs text-(--theme-text-secondary)">
              {t(`aslBelgi.monitor.${key}`)}
              <Icon className={`size-4 ${tone}`} />
            </span>
            <span className="mt-1 block text-xl font-semibold text-heading">{number(value)}</span>
          </button>
        ))}
      </div>
      {topReasons.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {topReasons.map((row) => (
            <Tag key={row.key} className="m-0">
              {t(`aslBelgi.check.reasons.${row.key}`)}: {number(row.count)}
            </Tag>
          ))}
        </div>
      )}
    </DashboardSection>
  );
}

/** The organization's marked goods at ASL BELGISI, as the morning check left them. */
export default function AslBelgiWidget() {
  return (
    <PermissionCard permission={integrationPermissions.view}>
      <Content />
    </PermissionCard>
  );
}
