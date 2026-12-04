import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { AuthProvider } from "./context/AuthProvider";
import { PortfolioProvider } from "./context/PortfolioProvider";
import "./index.css";
import { reloadForNewVersion } from "./lib/appVersion";
import { router } from "./router";

// Vite fires this when a code-split chunk fails to load, typically after a redeploy.
window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <PortfolioProvider>
        <RouterProvider router={router} />
      </PortfolioProvider>
    </AuthProvider>
  </StrictMode>,
);
