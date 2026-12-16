globalThis.addEventListener("activate", (event) => {
  event.waitUntil(globalThis.clients.claim());
});

globalThis.addEventListener("push", (event) => {
  if (!event.data) {
    return;
  }

  const { id, title, message, url } = event.data.json();

  event.waitUntil(
    globalThis.clients
      .matchAll({
        type: "window",
        includeUncontrolled: true,
      })
      .then((windows) => {
        if (windows.some((client) => client.focused)) {
          return undefined;
        }

        return globalThis.registration.showNotification(title, {
          body: message,
          tag: id,
          icon: "/favicon.ico",
          data: { url },
        });
      }),
  );
});

globalThis.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = new URL(event.notification.data?.url ?? "/notifications", globalThis.location.origin)
    .href;

  event.waitUntil(
    globalThis.clients
      .matchAll({
        type: "window",
        includeUncontrolled: true,
      })
      .then((windows) => {
        const open = windows.find(
          (client) => new URL(client.url).origin === globalThis.location.origin,
        );

        if (!open) {
          return globalThis.clients.openWindow(url);
        }

        return open
          .focus()
          .then((client) => client.navigate(url))
          .catch(() => globalThis.clients.openWindow(url));
      }),
  );
});
