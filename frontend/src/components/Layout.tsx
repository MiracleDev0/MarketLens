import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { Outlet, ScrollRestoration } from "react-router";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { Spinner } from "./ui";

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="grid place-items-center py-32 text-slate-900">
              <Spinner className="h-8 w-8" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Toaster position="bottom-right" toastOptions={{ style: { borderRadius: 12, fontSize: 14 } }} />
      <ScrollRestoration />
    </div>
  );
}
