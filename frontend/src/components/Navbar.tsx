import { useState } from "react";
import { FiBriefcase, FiLogOut, FiMenu, FiSearch, FiX } from "react-icons/fi";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../context/auth";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";

/** Desktop links: the active one gets an underline that sits on the header's bottom border. */
const deskLink = ({ isActive }: { isActive: boolean }) =>
  `relative flex h-16 items-center px-1 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full ${
    isActive
      ? "text-slate-900 after:bg-slate-900"
      : "text-slate-500 after:bg-transparent hover:text-slate-900"
  }`;

const mobileLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
    isActive ? "bg-slate-100 text-slate-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
  }`;

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const onSearchPage = location.pathname === "/search";

  // Close the mobile menu after navigating (adjusting state during render, per the React docs).
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  const initial = user?.username?.charAt(0).toUpperCase() ?? "?";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6">
        <Link to="/" aria-label="MarketLens home" className="mr-8 shrink-0">
          <Logo />
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <NavLink to="/search" className={deskLink}>
            Explore
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/portfolio" className={deskLink}>
              Portfolio
            </NavLink>
          )}
        </div>

        <div className="ml-auto flex items-center gap-4">
          {!onSearchPage && (
            <div className="hidden w-72 lg:block xl:w-80">
              <SearchBox tone="muted" shortcut placeholder="Search companies" />
            </div>
          )}

          <div className="hidden items-center gap-4 md:flex">
            {!onSearchPage && <span aria-hidden="true" className="hidden h-5 w-px bg-slate-200 lg:block" />}

            {isAuthenticated ? (
              <div className="flex items-center gap-1">
                <span className="flex items-center gap-2 pr-2 text-sm font-medium text-slate-700">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                    {initial}
                  </span>
                  <span className="hidden max-w-32 truncate xl:inline">{user?.username}</span>
                </span>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign out"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <FiLogOut className="h-4 w-4" />
                  <span className="sr-only">Sign out</span>
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="-mr-2 grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 pt-3 pb-4 md:hidden">
          {!onSearchPage && (
            <div className="pb-3">
              <SearchBox tone="muted" placeholder="Search companies" />
            </div>
          )}
          <div className="space-y-0.5">
            <NavLink to="/search" className={mobileLink}>
              <FiSearch className="h-4 w-4" /> Explore
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/portfolio" className={mobileLink}>
                <FiBriefcase className="h-4 w-4" /> Portfolio
              </NavLink>
            )}
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <div className="flex items-center justify-between px-3">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                    {initial}
                  </span>
                  {user?.username}
                </span>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  <FiLogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-900 text-sm font-medium text-white"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
