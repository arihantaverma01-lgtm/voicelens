// Receives screenshots from the Android Share menu and hands them to the page.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share') {
    event.respondWith((async () => {
      const form = await event.request.formData();
      const file = form.get('screenshot');
      if (file) {
        const cache = await caches.open('shared');
        await cache.put('/shared-image', new Response(file));
      }
      return Response.redirect('/?shared=1', 303);
    })());
  }
});
