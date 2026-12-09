/* دفتر المحل — Service Worker (النسخة 5)
   التغييرات:
   - المرحلة 4: كاش daftar-v18 (أعمار الديون والتحصيل وكشف الحساب).
   - التثبيت ميفشلش لو أيقونة أو ملف ناقص: كل ملف بيتحمّل لوحده وأي فشل بيعدّي.
   - مفيش skipWaiting أوتوماتيك، عشان التطبيق يعرض «في تحديث جديد» والزبون يقرر.
   - رسالة SKIP_WAITING من التطبيق بتخلّي النسخة الجديدة تشتغل فورًا. */

var CACHE = 'daftar-v18';
var CORE = ['./', 'index.html', 'app.js','views.js','style.css', 'acc.js', 'print.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

/* تثبيت: بنحاول نكاش كل ملف، وأي ملف بيفشل مش بيوقف التثبيت */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return fetch(u, { cache: 'reload' })
          .then(function (r) { if (r && r.ok) return c.put(u, r); })
          .catch(function () { /* ملف ناقص أو الشبكة وقعت — بنكمل */ });
      }));
    })
  );
});

/* التطبيق بيطلب التحديث لما المستخدم يدوس «حدّث» */
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* تفعيل: بنمسح الكاشات القديمة وبنسيطر على الصفحات المفتوحة */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  /* الصفحات: الشبكة الأول (عشان التحديثات توصل)، والكاش وقت الأوفلاين */
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
        return resp;
      }).catch(function () {
        return caches.match('index.html').then(function (r) {
          return r || caches.match('./') || new Response('التطبيق مش محمّل — افتحه مرة وانت واصل بالنت.', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        });
      })
    );
    return;
  }

  /* الملفات: الكاش الأول، ولو مش موجود بنجيبه ونحطه في الكاش */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (r) {
      if (r) return r;
      return fetch(e.request).then(function (resp) {
        if (resp && resp.ok) {
          var copy = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return resp;
      });
    })
  );
});
