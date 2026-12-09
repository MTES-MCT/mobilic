self.addEventListener("push", function (event) {
  var payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (e) {
      payload = { title: "Mobilic", body: event.data.text() };
    }
  }

  var title = payload.title || "Mobilic";
  var options = {
    body: payload.body || "",
    icon: "/logos/logo192.png",
    badge: "/logos/logo48-maskable.png",
    data: payload.data || {},
    tag: payload.tag || "mobilic-notification",
    renotify: true,
    silent: false,
    requireInteraction: true,
  };
  if (options.data.preventiveReminder) {
    options.tag = "mobilic-preventive-reminder";
    options.renotify = false;
    options.requireInteraction = false;
    if (Array.isArray(options.data.actions)) {
      options.actions = options.data.actions.map(function (item) {
        return { action: item.action, title: item.title, icon: item.icon };
      });
    }
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  var data = event.notification.data || {};
  var destination = null;
  if (data.preventiveReminder) {
    var action =
      Array.isArray(data.actions) &&
      data.actions.find(function (item) {
        return item.action === event.action;
      });
    var candidate = (action && action.url) || data.url;
    if (typeof candidate === "string" && candidate.startsWith("/")) {
      var url = new URL(candidate, self.location.origin);
      if (
        url.origin === self.location.origin &&
        ["/app", "/admin/company"].includes(url.pathname)
      ) {
        destination = url.href;
      }
    }
  }
  if (data.campaignId && data.clickToken) {
    fetch(
      "/api/campaign-click?c=" + data.campaignId + "&t=" + data.clickToken,
      { keepalive: true },
    ).catch(function () {});
  }

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(function (clientList) {
        for (var client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            if (destination) {
              if (
                new URL(client.url).origin !== self.location.origin ||
                !client.navigate
              )
                continue;
              return client
                .navigate(destination)
                .then(function (updatedClient) {
                  return updatedClient
                    ? updatedClient.focus()
                    : clients.openWindow(destination);
                });
            }
            return client.focus();
          }
        }
        return clients.openWindow(destination || "/app");
      }),
  );
});
