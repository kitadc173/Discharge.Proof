import type { ParamSpec } from '../lib/fixtures'
import {
  STATUS_COLOR,
  STATUS_TEXT,
  formatLimit,
  formatValue,
  paramStatus,
  scalePct,
} from '../lib/water'

const BORDER = {
  ok: 'border-ink-700',
  near: 'border-signal/60',
  breach:
    'border-breach shadow-[0_0_0_1px_var(--color-breach),0_0_32px_-8px_var(--color-breach)]',
}

export function SensorTile({
  spec,
  value,
  history,
}: {
  spec: ParamSpec
  value: number
  history: number[]
}) {
  const status = paramStatus(spec, value)
  const lo = spec.min ?? spec.scale[0]
  const safeLeft = scalePct(spec, lo)
  const safeRight = scalePct(spec, spec.max)

  const pts = history.slice(-36)
  const w = 160
  const h = 36
  const y = (v: number) => h - (scalePct(spec, v) / 100) * h
  const line = pts
    .map((v, i) => `${(i / (pts.length - 1)) * w},${y(v).toFixed(1)}`)
    .join(' ')

  return (
    <article
      aria-label={`${spec.label} sensor`}
      className={`panel relative overflow-hidden p-5 transition-[border-color,box-shadow] duration-300 ${BORDER[status]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="tick-label">{spec.label}</h3>
        <span className={`font-mono text-[11px] ${STATUS_COLOR[status]}`}>
          {STATUS_TEXT[status]}
        </span>
      </div>
      <p
        className="mt-3 font-mono text-4xl font-medium tabular-nums"
        aria-live="off"
      >
        <span className={status === 'breach' ? 'text-breach' : ''}>
          {formatValue(spec, value)}
        </span>
        <span className="ml-1.5 text-sm text-ink-400">{spec.unit}</span>
      </p>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="mt-3 h-9 w-full"
        aria-hidden
      >
        <line
          x1="0"
          x2={w}
          y1={y(spec.max)}
          y2={y(spec.max)}
          stroke="var(--color-breach)"
          strokeOpacity="0.5"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />
        {spec.min !== undefined && (
          <line
            x1="0"
            x2={w}
            y1={y(spec.min)}
            y2={y(spec.min)}
            stroke="var(--color-breach)"
            strokeOpacity="0.5"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <polyline
          points={line}
          fill="none"
          stroke={
            status === 'breach'
              ? 'var(--color-breach)'
              : status === 'near'
                ? 'var(--color-signal)'
                : 'var(--color-flow)'
          }
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>

      {/* Limit band */}
      <div className="relative mt-4 h-1.5 rounded-full bg-breach/25">
        <div
          className="absolute inset-y-0 bg-ink-600"
          style={{ left: `${safeLeft}%`, width: `${safeRight - safeLeft}%` }}
        />
        <div
          className="absolute -top-1 h-3.5 w-1 -translate-x-1/2 rounded-full bg-ink-100 transition-[left] duration-700"
          style={{ left: `${scalePct(spec, value)}%` }}
        />
      </div>
      <p className="mt-2.5 flex justify-between font-mono text-[11px] text-ink-400">
        <span>limit {formatLimit(spec)}</span>
        <span className="hidden truncate pl-2 text-ink-600 sm:inline">
          {spec.sensor.split(' · ')[1]}
        </span>
      </p>
    </article>
  )
}
