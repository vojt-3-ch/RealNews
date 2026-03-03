/// <reference lib="webworker" />

const sw = self as unknown as ServiceWorkerGlobalScope;

sw.addEventListener("push", (event) => {
  const ev = event as PushEvent;
  const data = (() => {
    try {
      return ev.data?.json();
    } catch {
      return { title: "TheOnlyRealNews", body: "Nová dávka pravdy." };
    }
  })();

  const title = data?.title ?? "TheOnlyRealNews";
  const body = data?.body ?? "Nová dávka pravdy.";
  const url = data?.url ?? "/";

  ev.waitUntil(
    sw.registration.showNotification(title, {
      body,
      icon: "/icons/icon.svg",
      badge: "/icons/maskable.svg",
      data: { url }
    })
  );
});

sw.addEventListener("notificationclick", (event) => {
  const ev = event as NotificationEvent;
  ev.notification.close();
  const n = ev.notification as Notification & { data?: { url?: string } };
  const url = n.data?.url ?? "/";
  ev.waitUntil(sw.clients.openWindow(url));
});

