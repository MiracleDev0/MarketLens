/**
 * After a redeploy, code-split chunks get new hashed names and the old ones disappear.
 * A tab that was open before the deploy then fails to load a page it hasn't visited yet.
 * Reloading picks up the new build; the timestamp guard stops a reload loop if the
 * failure has another cause.
 */
const RELOAD_KEY = "marketlens.reloadedForNewVersion";
const RELOAD_GUARD_MS = 10_000;

/** Reloads the page unless it was already reloaded for this reason a moment ago. */
export function reloadForNewVersion(): boolean {
  const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
  if (Date.now() - last < RELOAD_GUARD_MS) return false;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
  return true;
}

/** Browsers word this differently: Chrome, Safari and Firefox respectively. */
export function isChunkLoadError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      error.message,
    )
  );
}
