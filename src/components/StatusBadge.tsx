import type { BatchStatus } from '../lib/fixtures'

export const BATCH_STATUS: Record<
  BatchStatus,
  { label: string; className: string }
> = {
  released: {
    label: 'Released',
    className: 'border-flow/40 bg-flow/10 text-flow',
  },
  'on-hold': {
    label: 'On hold',
    className: 'border-breach/40 bg-breach/10 text-breach',
  },
  treating: {
    label: 'Treating',
    className: 'border-signal/40 bg-signal/10 text-signal',
  },
  retreating: {
    label: 'Re-treating',
    className: 'border-signal/40 bg-signal/10 text-signal',
  },
}

export function StatusBadge({ status }: { status: BatchStatus }) {
  const s = BATCH_STATUS[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] tracking-wider uppercase ${s.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  )
}
