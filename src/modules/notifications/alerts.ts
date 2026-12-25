import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { $axiosPrivate } from "@/services/AxiosService";
import chimeUrl from "@/assets/sounds/notification.mp3";
import { onNotificationCreated } from "@/services/presence";
import { useSwitchOrganization } from "@/shared/hooks/useSwitchOrganization";
import { useAppSelector } from "@/store/hooks";
import { notificationKeys, useMarkNotificationRead, type NotificationList } from "./api";
import { isPushActive, startPush, stopPush } from "./push";

const SOUND_KEY = "notifications:sound";
const DESKTOP_KEY = "notifications:desktop";
/** The server tells at once of a new one; this look is for what the socket has missed. */
const POLL_MS = 60_000;
/** Several created together are asked for once, after the server has finished saving them. */
const SETTLE_MS = 700;
/** Each of so many gets a window of its own; more than that are told of in one. */
const SEPARATE = 3;

export type DesktopPermission = NotificationPermission | "unsupported";

const isOn = (key: string) => localStorage.getItem(key) !== "off";
const store = (key: string, on: boolean) => localStorage.setItem(key, on ? "on" : "off");
const permissionNow = (): DesktopPermission => ("Notification" in window ? Notification.permission : "unsupported");

let audio: AudioContext | null = null;
let chime: AudioBuffer | null = null;
let chimeLoading: Promise<void> | null = null;

const loadChime = (context: AudioContext) =>
  (chimeLoading ??= fetch(chimeUrl)
    .then((response) => response.arrayBuffer())
    .then((bytes) => context.decodeAudioData(bytes))
    .then((sound) => {
      chime = sound;
    })
    .catch(() => {
      // tried again at the next touch
      chimeLoading = null;
    }));

/** Browsers let a page make a sound only after the user has touched it: the first touch prepares it. */
const prepareSound = async () => {
  try {
    audio ??= new AudioContext();
    await Promise.all([audio.state === "suspended" ? audio.resume() : undefined, loadChime(audio)]);
  } catch {
    // no sound in this browser
  }
};

const canSound = () => audio?.state === "running" && chime !== null;

/** The notification sound. False when the browser does not let the page sound yet. */
const playChime = () => {
  if (!audio || !chime || !canSound()) return false;
  const source = audio.createBufferSource();
  source.buffer = chime;
  source.connect(audio.destination);
  source.start();
  return true;
};

/** What this browser does when a notification comes: the user's own choice, kept on the device. */
export const useAlertSettings = () => {
  const [sound, setSoundState] = useState(() => isOn(SOUND_KEY));
  const [desktop, setDesktopState] = useState(() => isOn(DESKTOP_KEY));
  const [permission, setPermission] = useState<DesktopPermission>(permissionNow);

  const askPermission = async () => {
    const before = permissionNow();
    if (before === "default") await Notification.requestPermission().catch(() => undefined);
    setPermission(permissionNow());
    if (before === "default" && permissionNow() === "granted" && isOn(DESKTOP_KEY)) await startPush(!isOn(SOUND_KEY));
  };

  return {
    sound,
    desktop: desktop && permission === "granted",
    permission,
    askPermission,
    setSound: (on: boolean) => {
      store(SOUND_KEY, on);
      setSoundState(on);
      // let the user hear what they have turned on
      if (on) void prepareSound().then(playChime);
      // the browser itself has to know too, for when the site is closed
      if (isOn(DESKTOP_KEY)) void startPush(!on);
    },
    setDesktop: async (on: boolean) => {
      store(DESKTOP_KEY, on);
      setDesktopState(on);
      if (!on) return stopPush();
      const asked = permissionNow() === "default";
      await askPermission();
      if (!asked) await startPush(!isOn(SOUND_KEY));
    },
  };
};

/**
 * Tells of notifications that have come since the last look: a sound and the browser's own window. The window is shown
 * by the browser's push worker (also while the site is closed); where there is none, by the page while it is open.
 * Used once, by the navbar's bell.
 */
export const useNotificationAlerts = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutate: markRead } = useMarkNotificationRead();
  const orgId = useAppSelector((state) => state.organization.id);
  const userId = useAppSelector((state) => state.auth.user?.user?.id ?? 0);
  const switchOrganization = useSwitchOrganization();

  useEffect(() => {
    if (userId > 0 && isOn(DESKTOP_KEY)) void startPush(!isOn(SOUND_KEY));
  }, [userId]);

  /** A click on the browser's window: the organization it is about is opened first. */
  const openPushed = async (id: number, link: string | undefined, organizationId: number) => {
    if (organizationId && organizationId !== orgId && !(await switchOrganization(organizationId))) return;
    if (id) markRead(id);
    // only a page of the site
    navigate(link?.startsWith("/main/") ? link : "/main/notifications", {
      // the address that carried the click is not a page to come back to
      replace: window.location.search.includes("open="),
    });
  };

  useEffect(() => {
    const prepare = () => void prepareSound();
    window.addEventListener("pointerdown", prepare);
    window.addEventListener("keydown", prepare);
    return () => {
      window.removeEventListener("pointerdown", prepare);
      window.removeEventListener("keydown", prepare);
    };
  }, []);

  const { data } = useQuery({
    queryKey: [...notificationKeys.all, "alerts", userId, orgId],
    queryFn: async () =>
      (
        await $axiosPrivate.get<NotificationList>("/notifications", {
          params: { page: 1, pageSize: 10, isRead: false },
        })
      ).data,
    enabled: userId > 0,
    refetchInterval: POLL_MS,
    // the point is to reach someone who is looking elsewhere
    refetchIntervalInBackground: true,
    retry: false,
  });

  useEffect(() => {
    let timer = 0;
    const stop = onNotificationCreated(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
        SETTLE_MS,
      );
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [queryClient]);

  const announce = (list: NotificationList) => {
    const key = `notifications:seen:${userId}:${orgId}`;
    const stored = localStorage.getItem(key);
    const newest = Math.max(Number(stored ?? 0), ...list.items.map((item) => item.id));
    // written first, so that another open tab does not tell of the same ones
    localStorage.setItem(key, String(newest));
    // the first look in this browser: what is already there is not news
    if (stored === null) return;

    const fresh = list.items.filter((item) => item.id > Number(stored));
    if (fresh.length === 0) return;

    void queryClient.invalidateQueries({ queryKey: notificationKeys.unread(orgId) });
    const sounded = isOn(SOUND_KEY) && playChime();
    if (isPushActive() || !isOn(DESKTOP_KEY) || permissionNow() !== "granted") return;

    const show = (title: string, body: string, tag: string, open: () => void) => {
      try {
        const shown = new Notification(title, {
          body,
          tag,
          icon: "/notification-bell.png",
          // one sound, not the page's and the system's together
          silent: sounded || !isOn(SOUND_KEY),
        });
        shown.onclick = () => {
          window.focus();
          shown.close();
          open();
        };
      } catch {
        // phones allow it only to an installed site
      }
    };

    if (fresh.length > SEPARATE) {
      show(
        t("notifications.newCount", { count: fresh.length }),
        fresh
          .slice(0, SEPARATE)
          .map((item) => item.title)
          .join("\n"),
        `notifications-${orgId}`,
        () => navigate("/main/notifications"),
      );
      return;
    }
    fresh.reverse().forEach((item) =>
      show(item.title, item.body, `notification-${item.id}`, () => {
        markRead(item.id);
        navigate(item.link || "/main/notifications");
      }),
    );
  };

  const latest = useRef(announce);
  const latestOpen = useRef(openPushed);
  useEffect(() => {
    latest.current = announce;
    latestOpen.current = openPushed;
  });
  useEffect(() => {
    // the site was closed: the worker has opened it with what was clicked in the address
    const query = new URLSearchParams(window.location.search);
    if (window.location.pathname === "/main/notifications" && query.has("open"))
      void latestOpen.current(Number(query.get("open")), query.get("to") ?? undefined, Number(query.get("org")));

    if (!("serviceWorker" in navigator)) return;
    const onMessage = ({ data: sent, ports }: MessageEvent) => {
      if (sent?.type === "notification-sound") ports[0]?.postMessage(isOn(SOUND_KEY) && canSound());
      if (sent?.type === "notification-open")
        void latestOpen.current(Number(sent.id), sent.link ?? undefined, Number(sent.organizationId ?? 0));
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    if (data) latest.current(data);
  }, [data]);
};
