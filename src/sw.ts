/// <reference lib="webworker" />
// Kill-switch service worker.
// Previous versions of this app shipped a Workbox-based SW that precached HTML
// and asset chunks. After deploys, returning installed PWAs were served stale
// HTML that referenced deleted JS bundles, producing a blank white screen.
//
// This replacement worker installs at the same path (/sw.js), clears its own
// caches, claims open clients, reloads them, then unregisters itself.
// Cache Storage is origin-scoped, so we only delete caches that look like
// they belonged to this app's previous Workbox SW — never blanket-delete.

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: unknown[] };

// workbox-build's injectManifest strategy requires this token to be present in
// the emitted worker so it can splice in the generated precache manifest. This
// worker precaches nothing, so the injected value is read once and discarded.
// Assigned to a global so the bundler cannot strip it as dead code.
(self as unknown as { __precacheList: unknown }).__precacheList = self.__WB_MANIFEST;

function isOurOldCache(name: string): boolean {
  // Workbox bucket name patterns from the previous SW.
  return /(^|-)precache-v\d+-|(^|-)runtime-|google-fonts-cache|gstatic-fonts-cache|shared-receipt-cache/.test(
    name,
  );
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(
    (async () => {
      try {
        const names = await caches.keys();
        await Promise.allSettled(
          names.filter(isOurOldCache).map((n) => caches.delete(n)),
        );
        await self.clients.claim();
        const wins = await self.clients.matchAll({ type: "window" });
        await Promise.allSettled(
          wins.map((c) => (c as WindowClient).navigate((c as WindowClient).url)),
        );
      } finally {
        await self.registration.unregister();
      }
    })(),
  );
});

// Don't intercept anything — let the network handle every request.
