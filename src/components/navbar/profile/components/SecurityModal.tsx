import { useState } from "react";
import { Alert, Button, Input, Modal, QRCode, Spin, Tag, Typography } from "antd";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { $axiosPrivate } from "@/services/AxiosService";
import { errorHandlers } from "@/utils/helpers/errorHandlers";

type Setup = { secret: string; uri: string };

/** The user's own two-step sign-in: optional, turned on with the first code of an authenticator app. */
export default function SecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const status = useQuery({
    queryKey: ["two-factor"],
    enabled: open,
    queryFn: () =>
      $axiosPrivate
        .get<{ enabled: boolean; recoveryCodesLeft: number }>("/auth/two-factor")
        .then((response) => response.data),
  });

  const reset = () => {
    setSetup(null);
    setRecovery(null);
    setTurningOff(false);
    setCode("");
    setPassword("");
  };

  const close = () => {
    reset();
    onClose();
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      errorHandlers(error);
    } finally {
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const { data } = await $axiosPrivate.post<Setup>("/auth/two-factor/setup");
      setCode("");
      setSetup(data);
    });

  const enable = () =>
    run(async () => {
      const { data } = await $axiosPrivate.post<{ recoveryCodes: string[] }>("/auth/two-factor/enable", { code });
      setSetup(null);
      setCode("");
      setRecovery(data.recoveryCodes);
      await status.refetch();
    });

  const disable = () =>
    run(async () => {
      await $axiosPrivate.post("/auth/two-factor/disable", { password, code });
      reset();
      await status.refetch();
      toast.success(t("twoFactor.turnedOff"));
    });

  const copyRecovery = async () => {
    try {
      await navigator.clipboard.writeText((recovery ?? []).join("\n"));
      toast.success(t("twoFactor.copied"));
    } catch {
      toast.error(t("twoFactor.copyFailed"));
    }
  };

  const body = () => {
    if (status.isLoading) return <div className="py-8 text-center"><Spin /></div>;
    if (!status.data)
      return (
        <Alert
          type="error"
          showIcon
          title={t("twoFactor.loadFailed")}
          action={<Button size="small" onClick={() => void status.refetch()}>{t("twoFactor.retry")}</Button>}
        />
      );

    if (recovery)
      return (
        <div className="space-y-4">
          <Alert type="warning" showIcon title={t("twoFactor.recoveryTitle")} description={t("twoFactor.recoveryHint")} />
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border p-3 text-center font-mono text-base">
            {recovery.map((item) => <span key={item}>{item}</span>)}
          </div>
          <div className="flex justify-end gap-2">
            <Button onClick={() => void copyRecovery()}>{t("twoFactor.copy")}</Button>
            <Button type="primary" onClick={() => setRecovery(null)}>{t("twoFactor.saved")}</Button>
          </div>
        </div>
      );

    if (setup)
      return (
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void enable(); }}>
          <p>{t("twoFactor.scan")}</p>
          <div className="flex justify-center"><QRCode value={setup.uri} size={190} color="#000000" bgColor="#ffffff" /></div>
          <div className="text-center text-xs text-muted-second">
            {t("twoFactor.manual")}
            <div><Typography.Text copyable code>{setup.secret}</Typography.Text></div>
          </div>
          <label className="block">
            <span className="mb-1 block">{t("twoFactor.enterCode")}</span>
            <Input value={code} onChange={(event) => setCode(event.target.value)} size="large" autoFocus
              inputMode="numeric" autoComplete="one-time-code" placeholder="000000" />
          </label>
          <div className="flex justify-end gap-2">
            <Button onClick={reset}>{t("twoFactor.cancel")}</Button>
            <Button type="primary" htmlType="submit" loading={busy} disabled={code.replace(/\s/g, "").length !== 6}>
              {t("twoFactor.confirm")}
            </Button>
          </div>
        </form>
      );

    if (turningOff)
      return (
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void disable(); }}>
          <p>{t("twoFactor.offHint")}</p>
          <label className="block">
            <span className="mb-1 block">{t("auth.password")}</span>
            <Input.Password value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
          </label>
          <label className="block">
            <span className="mb-1 block">{t("twoFactor.code")}</span>
            <Input value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" />
          </label>
          <div className="flex justify-end gap-2">
            <Button onClick={reset}>{t("twoFactor.cancel")}</Button>
            <Button danger type="primary" htmlType="submit" loading={busy} disabled={!password || !code.trim()}>
              {t("twoFactor.turnOff")}
            </Button>
          </div>
        </form>
      );

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">{t("twoFactor.title")}</span>
          <Tag color={status.data.enabled ? "green" : "default"}>
            {t(status.data.enabled ? "twoFactor.on" : "twoFactor.off")}
          </Tag>
        </div>
        <p className="text-muted-second">{t("twoFactor.about")}</p>
        {status.data.enabled ? (
          <>
            <p>{t("twoFactor.recoveryLeft", { count: status.data.recoveryCodesLeft })}</p>
            <Button danger onClick={() => { setCode(""); setTurningOff(true); }}>{t("twoFactor.turnOff")}</Button>
          </>
        ) : (
          <Button type="primary" loading={busy} onClick={() => void start()}>{t("twoFactor.turnOn")}</Button>
        )}
      </div>
    );
  };

  // the recovery codes are shown once: a stray click outside must not lose them
  return (
    <Modal open={open} onCancel={close} footer={null} title={t("profile.security")} width={460}
      destroyOnHidden mask={{ closable: false }}>
      {body()}
    </Modal>
  );
}
