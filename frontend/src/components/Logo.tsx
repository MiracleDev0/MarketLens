export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden="true">
        <rect width="28" height="28" rx="6" fill={inverted ? "#fff" : "#0f172a"} />
        <circle cx="12.5" cy="12.5" r="6" fill="none" stroke={inverted ? "#0f172a" : "#fff"} strokeWidth="2" />
        <path d="M17 17l5 5" stroke={inverted ? "#0f172a" : "#fff"} strokeWidth="2" strokeLinecap="round" />
        <path
          d="M9.5 14.2l2-2.1 1.7 1.3 2.4-3"
          fill="none"
          stroke="#34d399"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`text-[17px] font-semibold tracking-tight ${inverted ? "text-white" : "text-slate-900"}`}>
        MarketLens
      </span>
    </span>
  );
}
