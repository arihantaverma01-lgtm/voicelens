// Receives screenshots shared to the installed VoiceLens PWA.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share') {
    event.respondWith((async () => {
      try {
        const form = await event.request.formData();
        const file = form.get('screenshot') || form.get('files');
        if (!file || typeof file === 'string' || !file.type?.startsWith('image/')) {
          return Response.redirect('/?share-error=unsupported', 303);
        }
        if (file.size > 12 * 1024 * 1024) return Response.redirect('/?share-error=large', 303);
        const cache = await caches.open('shared');
        await cache.put('/shared-image', new Response(file, { headers: { 'Content-Type': file.type } }));
        return Response.redirect('/?shared=1', 303);
      } catch (_) {
        return Response.redirect('/?share-error=failed', 303);
      }
    })());
  }
});
