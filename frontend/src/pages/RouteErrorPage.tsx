import { useEffect } from "react";
import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import { isChunkLoadError, reloadForNewVersion } from "../lib/appVersion";

/** Shown in place of a page that failed to render, instead of the router's default screen. */
export default function RouteErrorPage() {
  const error = useRouteError();
  const outdated = isChunkLoadError(error);

  // A newer version of the site was deployed while this tab was open: load it.
  useEffect(() => {
    if (outdated) reloadForNewVersion();
  }, [outdated]);

  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <ErrorLayout code="Error 404" title="Page not found" message="The page you're looking for doesn't exist or has moved." />
    );
  }

  return outdated ? (
    <ErrorLayout
      code="Update available"
      title="MarketLens has been updated"
      message="A newer version was released while this tab was open. Reload to continue."
    />
  ) : (
    <ErrorLayout
      code="Unexpected error"
      title="Something went wrong"
      message="This page ran into a problem. Reloading usually fixes it."
    />
  );
}

function ErrorLayout({ code, title, message }: { code: string; title: string; message: string }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-28 text-center">
      <p className="font-mono text-sm text-slate-500">{code}</p>
      <h1 className="page-title mt-3">{title}</h1>
      <p className="mt-3 text-slate-500">{message}</p>
      <div className="mt-8 flex gap-3">
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
        <Link to="/" className="btn-secondary">
          Go home
        </Link>
      </div>
    </div>
  );
}
