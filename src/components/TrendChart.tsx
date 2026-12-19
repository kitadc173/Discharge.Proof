import { useEffect, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { PARAMS, PLANT, type ParamKey, type Reading } from '../lib/fixtures'
import { formatValue } from '../lib/water'

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
)

export function TrendChart({ history }: { history: Reading[] }) {
  const [key, setKey] = useState<ParamKey>('ph')
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const spec = PARAMS.find((p) => p.key === key)!
  const labels = history.map(
    (_, i) => `−${(history.length - 1 - i) * PLANT.sampleIntervalS}s`,
  )
  const limit = (v: number) => ({
    data: history.map(() => v),
    borderColor: 'rgba(240, 82, 74, 0.7)',
    borderDash: [5, 5],
    borderWidth: 1.25,
    pointRadius: 0,
    label: 'Limit',
  })

  return (
    <section aria-label="Parameter trend" className="panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-wide text-base font-bold">
          Trend · last 2 minutes
        </h2>
        <div
          role="tablist"
          aria-label="Parameter"
          className="flex rounded-sm border border-ink-700 p-0.5"
        >
          {PARAMS.map((p) => (
            <button
              key={p.key}
              role="tab"
              type="button"
              aria-selected={p.key === key}
              onClick={() => setKey(p.key)}
              className="rounded-[2px] px-3 py-1 font-mono text-xs text-ink-400 transition hover:text-ink-100 aria-selected:bg-ink-700 aria-selected:text-ink-100"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-4 h-64">
        {mounted && (
          <Line
            role="img"
            aria-label={`${spec.label} trend with discharge limit lines`}
            data={{
              labels,
              datasets: [
                {
                  label: spec.label,
                  data: history.map((r) => r[key]),
                  borderColor: '#2cc5b0',
                  backgroundColor: 'rgba(44, 197, 176, 0.08)',
                  fill: true,
                  tension: 0.35,
                  borderWidth: 2,
                  pointRadius: 0,
                },
                limit(spec.max),
                ...(spec.min !== undefined ? [limit(spec.min)] : []),
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              animation: false,
              interaction: { mode: 'index', intersect: false },
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: (ctx) =>
                      `${ctx.dataset.label}: ${formatValue(spec, ctx.parsed.y ?? 0)} ${spec.unit}`,
                  },
                },
              },
              scales: {
                x: {
                  ticks: {
                    color: '#7b9095',
                    maxTicksLimit: 7,
                    font: { family: 'JetBrains Mono', size: 10 },
                  },
                  grid: { color: 'rgba(52, 73, 79, 0.35)' },
                },
                y: {
                  min: spec.scale[0],
                  max: spec.scale[1],
                  ticks: {
                    color: '#7b9095',
                    font: { family: 'JetBrains Mono', size: 10 },
                  },
                  grid: { color: 'rgba(52, 73, 79, 0.35)' },
                },
              },
            }}
          />
        )}
      </div>
    </section>
  )
}
