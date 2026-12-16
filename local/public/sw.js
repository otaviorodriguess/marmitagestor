const cache = "marmita-static-v1";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll([
          "/meal.png",
          "/logo.svg",
          "/manrope.woff2",
          "/192.png",
          "/512.png",
        ]),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin === location.origin && /\.(png|svg|woff2)$/.test(url.pathname))
    event.respondWith(
      caches.match(event.request).then((r) => r || fetch(event.request)),
    );
});
