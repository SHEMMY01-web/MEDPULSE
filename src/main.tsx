import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./App.css";
import App from "./App";

// Recover from post-deployment chunk mismatch or stale service worker cache
window.addEventListener("vite:preloadError", () => {
  const reloadKey = "medpulse_chunk_reload";
  const lastReload = parseInt(sessionStorage.getItem(reloadKey) || "0", 10);
  const now = Date.now();
  if (now - lastReload > 8000) {
    sessionStorage.setItem(reloadKey, now.toString());
    window.location.reload();
  }
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    window.location.reload();
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
