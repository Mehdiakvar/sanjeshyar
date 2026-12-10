/**
 * Service Worker سنجش‌یار — فرم آفلاین‌مقاوم (بخش ۹.۳ PRD)
 * استراتژی:
 *  - صفحه‌های فرم مراجع (/assess/...): network-first؛ نسخه موفق در کش ذخیره می‌شود.
 *    اگر شبکه قطع بود، آخرین نسخه کش‌شده همان صفحه (مخصوص همان توکن) سرو می‌شود
 *    تا مراجع بتواند فرم را ببیند و پاسخ‌ها در localStorage بماند.
 *  - سایر مسیرها: تلاش شبکه → صفحه آفلاین.
 *  - دارایی‌های استاتیک: از کش پاسخ داده می‌شوند.
 * پاسخ‌های POST هرگز کش نمی‌شوند؛ صف ارسال آفلاین سمت کلاینت (localStorage) انجام می‌شود.
 */

const VERSION = "sanjeshyar-sw-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll([OFFLINE_URL, "/manifest.json", "/icon-192.png", "/icon-512.png"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return; // POSTها مستقیم به شبکه (خطاها سمت کلاینت صف می‌شوند)

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // صفحه‌های فرم مراجع: network-first با بازگشت به کش همان توکن
  if (url.pathname.startsWith("/assess/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches
            .open(VERSION)
            .then((c) => c.match(req))
            .then((hit) => hit || caches.match(OFFLINE_URL))
        )
    );
    return;
  }

  // دارایی‌های استاتیک: cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icon-") ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          })
      )
    );
    return;
  }

  // سایر صفحات: شبکه → کش → صفحه آفلاین
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches
          .open(VERSION)
          .then((c) => c.match(req))
          .then((hit) => hit || caches.match(OFFLINE_URL))
      )
    );
  }
});
