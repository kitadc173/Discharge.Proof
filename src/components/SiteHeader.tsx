import { Link } from '@tanstack/react-router'

const NAV = [
  { to: '/', label: 'Overview' },
  { to: '/console', label: 'Live console' },
  { to: '/batches', label: 'Batch records' },
] as const

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect width="32" height="32" rx="4" fill="#172427" />
        <path
          d="M16 5c4.5 6 7.5 10.2 7.5 13.8A7.5 7.5 0 0 1 8.5 18.8C8.5 15.2 11.5 11 16 5z"
          fill="#2cc5b0"
        />
        <path
          d="M12.5 19l2.5 2.5 5-5"
          stroke="#0c1416"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-wide text-[15px] font-extrabold tracking-[0.06em] uppercase">
        Discharge<span className="text-flow">Proof</span>
      </span>
    </span>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/80 bg-ink-900/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label="DischargeProof home">
          <Logo />
        </Link>
        <nav
          aria-label="Main"
          className="ml-auto flex items-center gap-1 overflow-x-auto"
        >
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="whitespace-nowrap rounded-sm px-3 py-1.5 text-sm text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100 focus-visible:outline-2 focus-visible:outline-flow data-[status=active]:bg-ink-800 data-[status=active]:text-flow"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-ink-700/80">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-ink-400 sm:flex-row sm:items-center sm:px-6">
        <Logo className="text-ink-100" />
        <p className="sm:ml-auto">
          Prototype concept for responsible industrial wastewater management.
        </p>
      </div>
    </footer>
  )
}
