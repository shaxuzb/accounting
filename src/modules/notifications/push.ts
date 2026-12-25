import { $axiosPrivate } from "@/services/AxiosService";

const WORKER = "/push-sw.js";

/** This browser gets notifications from the server itself, so the page does not show them a second time. */
let active = false;
export const isPushActive = () => active;

const supported = () => "serviceWorker" in navigator && "PushManager" in window;

const toBytes = (base64Url: string) => {
  const text = atob(base64Url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64Url.length / 4) * 4, "="));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
};

const sameKey = (subscription: PushSubscription, key: Uint8Array) => {
  const used = new Uint8Array(subscription.options.applicationServerKey ?? new ArrayBuffer(0));
  return used.length === key.length && used.every((byte, index) => byte === key[index]);
};

/**
 * Asks the browser's push service for an address and gives it to the server. Repeated at each opening of the site: the
 * address may have changed, and it belongs to whoever is signed in now.
 */
export const startPush = async (silent: boolean) => {
  if (!supported() || Notification.permission !== "granted") return false;
  try {
    await navigator.serviceWorker.register(WORKER);
    const registration = await navigator.serviceWorker.ready;
    const { data } = await $axiosPrivate.get<{ publicKey: string }>("/notifications/push-key");
    const key = toBytes(data.publicKey);

    let subscription = await registration.pushManager.getSubscription();
    if (subscription && !sameKey(subscription, key)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

    const { endpoint, keys } = subscription.toJSON();
    await $axiosPrivate.post("/notifications/push-subscription", {
      endpoint,
      p256dh: keys?.p256dh,
      auth: keys?.auth,
      silent,
    });
    active = true;
  } catch {
    // no push service in this browser or no network: the page tells of new ones itself while it is open
    active = false;
  }
  return active;
};

export const stopPush = async () => {
  active = false;
  if (!supported()) return;
  try {
    const subscription = await (await navigator.serviceWorker.getRegistration(WORKER))?.pushManager.getSubscription();
    if (!subscription) return;
    await $axiosPrivate.post("/notifications/push-subscription/remove", { endpoint: subscription.endpoint });
    await subscription.unsubscribe();
  } catch {
    // an address the browser no longer has is dropped by the server at the next sending
  }
};
