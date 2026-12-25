import { Switch } from "antd";
import { MonitorUp, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { useAlertSettings } from "./alerts";

/** The two switches under the bell: the browser's own notifications and the sound. */
const AlertSettings = ({ settings }: { settings: ReturnType<typeof useAlertSettings> }) => {
  const { t } = useTranslation();
  const { permission } = settings;

  return (
    <div className="space-y-1.5 border-t border-t-secondary px-3 py-2 text-xs text-text">
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <MonitorUp className="size-4 text-primary-text" />
          {t("notifications.desktop")}
        </span>
        <Switch
          size="small"
          checked={settings.desktop}
          disabled={permission === "denied" || permission === "unsupported"}
          onChange={(on) => void settings.setDesktop(on)}
        />
      </label>
      {permission === "denied" && <p className="text-amber-600">{t("notifications.desktopBlocked")}</p>}
      {permission === "unsupported" && <p className="text-primary-text">{t("notifications.desktopUnsupported")}</p>}
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <Volume2 className="size-4 text-primary-text" />
          {t("notifications.sound")}
        </span>
        <Switch size="small" checked={settings.sound} onChange={settings.setSound} />
      </label>
    </div>
  );
};

export default AlertSettings;
