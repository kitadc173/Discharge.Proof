import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Download,
  Search,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  PARAMS,
  PARAM_BY_KEY,
  type Batch,
  type BatchStatus,
  type ParamSpec,
} from '../lib/fixtures'
import { formatLitres, formatValue, paramStatus, scalePct } from '../lib/water'
import { StatusBadge } from '../components/StatusBadge'
import { listBatches, exportAllMatchingBatches } from '../lib/batches.functions'

export const Route = createFileRoute('/batches')({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    batch?: string
    status?: 'all' | 'open' | 'released' | 'on-hold'
    q?: string
    page?: number
  } => ({
    batch: typeof search.batch === 'string' ? search.batch : undefined,
    status: (['all', 'open', 'released', 'on-hold'] as const).includes(
      search.status as any,
    )
      ? (search.status as 'all' | 'open' | 'released' | 'on-hold')
      : 'all',
    q: typeof search.q === 'string' ? search.q : undefined,
    page:
      typeof search.page === 'number'
        ? search.page
        : typeof search.page === 'string' && !isNaN(Number(search.page))
          ? Math.max(1, parseInt(search.page, 10))
          : 1,
  }),
  loaderDeps: ({ search }) => ({
    batch: search.batch,
    status: search.status ?? 'all',
    q: search.q ?? '',
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => {
    return await listBatches({
      data: {
        status: deps.status,
        query: deps.q,
        page: deps.page,
        pageSize: 6,
        selectedBatchId: deps.batch,
      },
    })
  },
  head: () => ({ meta: [{ title: 'Batch records · DischargeProof' }] }),
  component: Batches,
})

const FILTERS: { key: 'all' | 'open' | BatchStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'released', label: 'Released' },
  { key: 'on-hold', label: 'On hold' },
  { key: 'open', label: 'In treatment' },
]

const fmtDate = (iso: string) =>
  // Records are stored in plant-local time; format as-is so server and browser agree.
  new Date(`${iso}Z`).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  })

function duration(b: Batch) {
  if (!b.closedAt) return 'in progress'
  const mins = Math.round(
    (+new Date(b.closedAt) - +new Date(b.startedAt)) / 60000,
  )
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`
}

function exportCsv(rows: Batch[]) {
  const head = [
    'batch',
    'started',
    'closed',
    'volume_l',
    'status',
    'trigger',
    'treatment',
    'passes',
    ...PARAMS.flatMap((p) => [`${p.key}_before`, `${p.key}_after`]),
  ]
  const lines = rows.map((b) =>
    [
      b.id,
      b.startedAt,
      b.closedAt ?? '',
      b.volumeL,
      b.status,
      b.trigger.join('|'),
      b.treatment,
      b.passes,
      ...PARAMS.flatMap((p) => [b.before[p.key], b.after?.[p.key] ?? '']),
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(','),
  )
  const blob = new Blob([[head.join(','), ...lines].join('\n')], {
    type: 'text/csv',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'dischargeproof-batches.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

function Batches() {
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/batches' })

  const [queryInput, setQueryInput] = useState(search.q ?? '')
  const [isExporting, setIsExporting] = useState(false)

  // Keep local query input synced with URL
  useEffect(() => {
    setQueryInput(search.q ?? '')
  }, [search.q])

  const rows = data.batches
  const selected = data.selectedBatch ?? rows[0]

  const kpis = [
    ['Batches captured', String(data.kpis.totalBatches), 'last 5 days'],
    [
      'Volume captured',
      formatLitres(data.kpis.totalVolumeL),
      'kept from discharge',
    ],
    [
      'First-pass release',
      `${data.kpis.firstPassPct}%`,
      `${data.kpis.firstPassCount} of ${data.kpis.closedCount} closed batches`,
    ],
    ['Open holds', String(data.kpis.openHolds), 'need operator action'],
  ]

  const handleFilterChange = (
    status: 'all' | 'open' | 'released' | 'on-hold',
  ) => {
    navigate({
      search: (prev) => ({
        ...prev,
        status,
        page: 1,
      }),
    })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    navigate({
      search: (prev) => ({
        ...prev,
        q: queryInput.trim() || undefined,
        page: 1,
      }),
    })
  }

  const handlePageChange = (newPage: number) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: newPage,
      }),
    })
  }

  const handleExport = async () => {
    try {
      setIsExporting(true)
      const allRows = await exportAllMatchingBatches({
        data: {
          status: search.status ?? 'all',
          query: search.q ?? '',
        },
      })
      exportCsv(allRows)
    } catch {
      exportCsv(rows)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="tick-label">Traceability</p>
            <h1 className="font-wide mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Batch records
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-400">
              Every diverted batch with its captured readings, treatment passes
              and retest results stored in Netlify Database.
            </p>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-sm border border-ink-600 px-4 py-2 text-sm font-semibold transition hover:border-ink-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden />{' '}
            {isExporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-ink-700 bg-ink-700 lg:grid-cols-4">
          {kpis.map(([label, value, note], i) => (
            <div key={label} className="bg-ink-850 px-5 py-4">
              <dt className="tick-label">{label}</dt>
              <dd
                className={`mt-1 font-mono text-2xl ${i === 3 && value !== '0' ? 'text-breach' : ''}`}
              >
                {value}
              </dd>
              <dd className="text-xs text-ink-400">{note}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div
            role="radiogroup"
            aria-label="Filter by status"
            className="flex flex-wrap gap-1.5"
          >
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={(search.status ?? 'all') === f.key}
                onClick={() => handleFilterChange(f.key as any)}
                className="rounded-sm border border-ink-700 px-3 py-1.5 text-sm text-ink-300 transition hover:border-ink-600 aria-checked:border-flow/60 aria-checked:bg-flow/10 aria-checked:text-flow"
              >
                {f.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative ml-auto w-full sm:w-64"
          >
            <label className="relative block">
              <span className="sr-only">Search batch ID</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
                aria-hidden
              />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onBlur={() => {
                  if (queryInput !== (search.q ?? '')) {
                    navigate({
                      search: (prev) => ({
                        ...prev,
                        q: queryInput.trim() || undefined,
                        page: 1,
                      }),
                    })
                  }
                }}
                placeholder="Search batch ID"
                className="w-full rounded-sm border border-ink-700 bg-ink-850 py-2 pr-3 pl-9 font-mono text-sm placeholder:text-ink-600 focus:border-flow focus:outline-none"
              />
            </label>
          </form>
        </div>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_420px]">
          <div className="panel overflow-x-auto">
            {rows.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-400">
                No batches match this filter.
              </p>
            ) : (
              <>
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink-700">
                      {[
                        'Batch',
                        'Captured',
                        'Volume',
                        'Trigger',
                        'Passes',
                        'Status',
                      ].map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="tick-label px-4 py-3 font-normal"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((b) => {
                      const active = selected ? b.id === selected.id : false
                      return (
                        <tr
                          key={b.id}
                          onClick={() =>
                            navigate({
                              search: (prev) => ({ ...prev, batch: b.id }),
                              replace: true,
                            })
                          }
                          className={`cursor-pointer border-b border-ink-700/60 transition-colors last:border-0 ${active ? 'bg-ink-800' : 'hover:bg-ink-800/50'}`}
                        >
                          <th scope="row" className="px-4 py-3 font-normal">
                            <button
                              type="button"
                              aria-pressed={active}
                              onClick={(e) => {
                                e.stopPropagation()
                                navigate({
                                  search: (prev) => ({ ...prev, batch: b.id }),
                                  replace: true,
                                })
                              }}
                              className={`font-mono focus-visible:outline-2 focus-visible:outline-flow ${active ? 'text-flow' : ''}`}
                            >
                              {b.id}
                            </button>
                          </th>
                          <td className="px-4 py-3 text-ink-300">
                            {fmtDate(b.startedAt)}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {formatLitres(b.volumeL)}
                          </td>
                          <td className="px-4 py-3 text-ink-300">
                            {b.trigger
                              .map((k) => PARAM_BY_KEY[k]?.label ?? k)
                              .join(', ')}
                          </td>
                          <td className="px-4 py-3 font-mono">{b.passes}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={b.status} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>

                {/* Server-side Pagination controls */}
                <div className="flex items-center justify-between border-t border-ink-700/60 bg-ink-850/50 px-4 py-3 text-xs text-ink-400">
                  <span>
                    Showing{' '}
                    {rows.length > 0 ? (data.page - 1) * data.pageSize + 1 : 0}–
                    {Math.min(data.page * data.pageSize, data.totalCount)} of{' '}
                    {data.totalCount} batches
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={data.page <= 1}
                      onClick={() => handlePageChange(data.page - 1)}
                      className="inline-flex items-center gap-1 rounded-sm border border-ink-700 px-2 py-1 transition hover:border-ink-500 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Prev
                    </button>
                    <span className="font-mono">
                      Page {data.page} of {data.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={data.page >= data.totalPages}
                      onClick={() => handlePageChange(data.page + 1)}
                      className="inline-flex items-center gap-1 rounded-sm border border-ink-700 px-2 py-1 transition hover:border-ink-500 disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {selected && <BatchDetail batch={selected} />}
        </div>
      </div>
    </main>
  )
}

function CompareBar({
  spec,
  before,
  after,
}: {
  spec: ParamSpec
  before: number
  after?: number
}) {
  const lo = scalePct(spec, spec.min ?? spec.scale[0])
  const hi = scalePct(spec, spec.max)
  const unit = spec.unit ? ` ${spec.unit}` : ''
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-ink-300">{spec.label}</span>
        <span className="font-mono text-xs">
          <span
            className={
              paramStatus(spec, before) === 'breach'
                ? 'text-breach'
                : 'text-ink-300'
            }
          >
            {formatValue(spec, before)}
          </span>
          {after !== undefined && (
            <>
              <ArrowRight
                className="mx-1.5 inline h-3 w-3 text-ink-600"
                aria-label="to"
              />
              <span
                className={
                  paramStatus(spec, after) === 'breach'
                    ? 'text-breach'
                    : 'text-flow'
                }
              >
                {formatValue(spec, after)}
              </span>
            </>
          )}
          <span className="text-ink-400">{unit}</span>
        </span>
      </div>
      <div className="relative mt-2 h-2 rounded-full bg-breach/20" aria-hidden>
        <div
          className="absolute inset-y-0 bg-ink-700"
          style={{ left: `${lo}%`, width: `${hi - lo}%` }}
        />
        <span
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-breach bg-ink-900"
          style={{ left: `${scalePct(spec, before)}%` }}
        />
        {after !== undefined && (
          <span
            className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${paramStatus(spec, after) === 'breach' ? 'bg-breach' : 'bg-flow'}`}
            style={{ left: `${scalePct(spec, after)}%` }}
          />
        )}
      </div>
    </div>
  )
}

function BatchDetail({ batch }: { batch: Batch }) {
  const meta = [
    ['Captured', fmtDate(batch.startedAt)],
    ['Duration', duration(batch)],
    ['Volume', formatLitres(batch.volumeL)],
    ['Operator', batch.operator],
  ]
  return (
    <aside
      aria-label={`Batch ${batch.id} details`}
      className="panel sticky top-20 overflow-hidden"
    >
      <div className="flex items-center justify-between border-b border-ink-700 bg-ink-800 px-5 py-4">
        <h2 className="font-mono text-lg">{batch.id}</h2>
        <StatusBadge status={batch.status} />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-ink-700 px-5 py-4">
        {meta.map(([k, v]) => (
          <div key={k}>
            <dt className="tick-label">{k}</dt>
            <dd className="mt-0.5 text-sm">{v}</dd>
          </div>
        ))}
        <div className="col-span-2">
          <dt className="tick-label">Treatment</dt>
          <dd className="mt-0.5 text-sm">
            {batch.treatment} · {batch.passes}{' '}
            {batch.passes === 1 ? 'pass' : 'passes'}
          </dd>
        </div>
      </dl>

      <div className="border-b border-ink-700 px-5 py-3">
        <div className="flex items-center justify-between">
          <h3 className="tick-label">Captured → after treatment</h3>
          <span className="flex items-center gap-3 text-[11px] text-ink-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full border-2 border-breach" />{' '}
              captured
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-flow" /> retest
            </span>
          </span>
        </div>
        <div className="divide-y divide-ink-700/60">
          {PARAMS.map((p) => (
            <CompareBar
              key={p.key}
              spec={p}
              before={batch.before[p.key]}
              after={batch.after?.[p.key]}
            />
          ))}
        </div>
        {!batch.after && (
          <p className="pb-2 text-xs text-ink-400">
            Retest pending — treatment in progress.
          </p>
        )}
      </div>

      <div className="px-5 py-4">
        <h3 className="tick-label">Timeline</h3>
        <ol className="relative mt-3 space-y-4 border-l border-ink-700 pl-5">
          {batch.stages.map((s, i) => {
            const bad = /held|failed|diverted/i.test(s.label)
            const good = /released|passed/i.test(s.label)
            return (
              <li key={i} className="relative">
                <span
                  className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-ink-850 ${good ? 'bg-flow' : bad ? 'bg-breach' : 'bg-signal'}`}
                  aria-hidden
                />
                <p className="text-sm">
                  <span className="mr-2 font-mono text-xs text-ink-400">
                    {s.at}
                  </span>
                  <strong className="font-semibold">{s.label}</strong>
                </p>
                <p className="text-xs leading-relaxed text-ink-400">
                  {s.detail}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
    </aside>
  )
}
