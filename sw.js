/* Invatek service worker: keeps the app working offline after the first visit. */
var VERSION = "invatek-v13";
var SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "calculator", "age-calculator", "gst-calculator", "emi-calculator", "stock-average-calculator", "love-calculator", "sip-calculator", "resume-maker", "resignation-letter-generator", "joining-letter-generator", "offer-letter-generator", "experience-letter-generator", "resume", "invoice-generator", "scan-to-pdf"];
var CDN = ["cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "tessdata.projectnaptha.com"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    /* pages: show the saved copy at once and refresh it in the background; other files: network first */
    if (req.mode === "navigate") {
      e.respondWith(caches.open(VERSION).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; });
          if (hit) { net.catch(function () {}); return hit; }
          return net.catch(function () { return c.match("index.html"); });
        });
      }));
      return;
    }
    e.respondWith(fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req); }));
    return;
  }
  if (CDN.indexOf(url.hostname) > -1) {
    /* libraries and fonts: use the saved copy at once, refresh it in the background */
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
  }
});
