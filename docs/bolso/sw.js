'use strict';
// Service worker do Foco de bolso: guarda o app para funcionar sem internet.
// Estratégia: responde do cache na hora e atualiza o cache em segundo plano.
// Ao mudar qualquer arquivo do app, suba a versão abaixo.
const VERSION = 'bolso-v1';
const SHELL = [
  './', 'index.html', 'bolso.css', 'bolso.js', 'codec.js', 'manifest.webmanifest',
  'vendor/qrcode.js', 'vendor/jsQR.js',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  '../assets/mascots.js',
  '../assets/fonts/bricolage.woff2', '../assets/fonts/inter.woff2', '../assets/fonts/jetbrains-mono.woff2', '../assets/fonts/instrument-serif-italic.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('bolso-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : req;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && res.ok && res.type === 'basic') cache.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Sem internet e sem cópia guardada.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
