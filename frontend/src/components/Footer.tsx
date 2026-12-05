import { FiArrowUpRight } from "react-icons/fi";
import { Link } from "react-router";
import { useAuth } from "../context/auth";
import { Logo } from "./Logo";

const YEAR = new Date().getFullYear();

const AUTHOR = "Esan Miracle";
const stack = ["ASP.NET Core", "EF Core", "SQL Server", "React", "TypeScript", "Tailwind CSS"];

const sources = [
  { href: "https://site.financialmodelingprep.com/", label: "Financial Modeling Prep", note: "Prices, statements, ratios" },
  { href: "https://www.sec.gov/edgar", label: "SEC EDGAR", note: "10-K annual reports" },
];

export function Footer() {
  const { isAuthenticated } = useAuth();

  const product = [
    { to: "/search", label: "Explore companies" },
    ...(isAuthenticated
      ? [{ to: "/portfolio", label: "Your portfolio" }]
      : [
          { to: "/register", label: "Create an account" },
          { to: "/login", label: "Sign in" },
        ]),
  ];

  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:gap-10">
          <div className="col-span-2 max-w-xs md:col-span-1">
            <Link to="/" aria-label="MarketLens home" className="inline-block">
              <Logo />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Financial statements, ratios and filings for listed companies, laid out so you can read them for yourself.
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">MarketLens</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {product.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="text-slate-700 hover:text-slate-950 hover:underline hover:underline-offset-4">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">Data sources</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {sources.map(({ href, label, note }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-1 text-slate-700 hover:text-slate-950"
                  >
                    <span className="group-hover:underline group-hover:underline-offset-4">{label}</span>
                    <FiArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700" />
                  </a>
                  <p className="text-xs text-slate-500">{note}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-rule py-6 text-sm">
          <p className="text-slate-700">
            Designed and built by <span className="font-medium text-slate-900">{AUTHOR}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">© {YEAR} · Built with {stack.join(" · ")}</p>
        </div>
      </div>
    </footer>
  );
}
