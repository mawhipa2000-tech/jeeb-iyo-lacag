import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Recover users whose installed PWA is stuck on a stale cached build.
// Unregister any existing service worker and purge caches on every load.
// (The replacement /sw.js is itself a kill-switch — see src/sw.ts.)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.allSettled(regs.map((r) => r.unregister())))
    .catch(() => {});
}
if ("caches" in window) {
  caches
    .keys()
    .then((names) => Promise.allSettled(names.map((n) => caches.delete(n))))
    .catch(() => {});
}

createRoot(document.getElementById("root")!).render(<App />);
