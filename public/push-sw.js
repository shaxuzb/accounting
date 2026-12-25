/*
 * Runs in the browser also while the site is closed: shows the notifications the server sends (Web Push) and opens the
 * site at a click. It does nothing else: no page or file of the site is kept by it.
 */
const HOME = "/main/notifications";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const pages = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

/** Whether an open page makes the sound of its own; then the browser stays quiet, so that there is one sound. */
const pageSounds = async () => {
  const answers = (await pages()).map(
    (page) =>
      new Promise((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = (event) => resolve(event.data === true);
        page.postMessage({ type: "notification-sound" }, [channel.port2]);
        setTimeout(() => resolve(false), 400);
      }),
  );
  return (await Promise.all(answers)).some(Boolean);
};

self.addEventListener("push", (event) => {
  let sent = {};
  try {
    sent = event.data?.json() ?? {};
  } catch {
    // shown without its text
  }
  event.waitUntil(
    (async () => {
      await self.registration.showNotification(sent.title || "HisobKitob", {
        body: [sent.organization, sent.body].filter(Boolean).join("\n"),
        tag: `notification-${sent.id ?? "new"}`,
        icon: "/notification-bell.png",
        silent: Boolean(sent.silent) || (await pageSounds()),
        data: { id: sent.id, link: sent.link, organizationId: sent.organizationId },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { id, link, organizationId } = event.notification.data ?? {};
  event.waitUntil(
    (async () => {
      const open = await pages();
      const page = open.find((x) => x.focused) ?? open.find((x) => new URL(x.url).pathname.startsWith("/main"));
      if (page) {
        page.postMessage({ type: "notification-open", id, link, organizationId });
        await page.focus();
        return;
      }
      const query = new URLSearchParams();
      if (id) query.set("open", id);
      if (link) query.set("to", link);
      if (organizationId) query.set("org", organizationId);
      await self.clients.openWindow(`${HOME}?${query}`);
    })(),
  );
});
