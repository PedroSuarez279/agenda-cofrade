const C = "cofrade-v22";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(C)
      .then((c) =>
        c.addAll([
          "./index.html",
          "./tema.css?v=3",
          "./turnos.js?v=1",
          "./ajustes.js?v=1",
          "./manifest.json",
          "./icon-180.png?v=3",
          "./icon-192.png?v=3",
          "./icon-512.png?v=3",
          "./manifest.json?v=3",
          "./agenda3.css?v=61",
          "./agenda3.js?v=62",
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("cofrade-") && k !== C).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET" && new URL(e.request.url).origin === location.origin)
    e.respondWith(
      fetch(e.request, { cache: "no-store" })
        .then((r) => {
          if (r.ok) {
            let copy = r.clone();
            caches.open(C).then((c) => c.put(e.request, copy));
          }
          return r;
        })
        .catch(() =>
          caches
            .match(e.request)
            .then(
              (r) => r || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()),
            ),
        ),
    );
});
self.addEventListener("push", (e) => {
  let m = { title: "Agenda Cofrade", body: "Notificación de prueba de Agenda Cofrade" };
  try {
    m = e.data.json();
  } catch {}
  e.waitUntil(
    self.registration.showNotification(m.title, {
      body: m.body,
      icon: "./icon-192.png?v=3",
      tag: m.id ? m.id + ":" + (m.at || "") : undefined,
      renotify: false,
      data: { url: "./index.html" },
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      for (const c of list) {
        if (c.url.startsWith(self.registration.scope)) {
          await c.focus();
          return;
        }
      }
      return self.clients.openWindow("./index.html");
    }),
  );
});
