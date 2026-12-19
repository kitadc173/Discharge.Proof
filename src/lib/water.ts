import { PARAMS, type ParamKey, type ParamSpec, type Reading } from './fixtures'

export type ParamStatus = 'ok' | 'near' | 'breach'

/** Compare a single value against its configured discharge limits. */
export function paramStatus(spec: ParamSpec, value: number): ParamStatus {
  if (value > spec.max || (spec.min !== undefined && value < spec.min))
    return 'breach'
  const span = spec.scale[1] - spec.scale[0]
  const margin = span * 0.06
  if (value > spec.max - margin) return 'near'
  if (spec.min !== undefined && value < spec.min + margin) return 'near'
  return 'ok'
}

export function breachedParams(reading: Reading): ParamKey[] {
  return PARAMS.filter((p) => paramStatus(p, reading[p.key]) === 'breach').map(
    (p) => p.key,
  )
}

export function formatValue(spec: ParamSpec, value: number) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: spec.decimals,
    maximumFractionDigits: spec.decimals,
  }).format(value)
}

export function formatLimit(spec: ParamSpec) {
  const max = formatValue(
    { ...spec, decimals: spec.key === 'ph' ? 1 : 0 },
    spec.max,
  )
  const unit = spec.unit ? ` ${spec.unit}` : ''
  return spec.min !== undefined
    ? `${spec.min.toFixed(1)} – ${max}${unit}`
    : `≤ ${max}${unit}`
}

export const formatLitres = (value: number) =>
  `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} L`

/** Position of a value on its parameter scale as 0–100%. */
export function scalePct(spec: ParamSpec, value: number) {
  const [lo, hi] = spec.scale
  return Math.min(100, Math.max(0, ((value - lo) / (hi - lo)) * 100))
}

export const STATUS_TEXT: Record<ParamStatus, string> = {
  ok: 'Within limit',
  near: 'Approaching limit',
  breach: 'Limit exceeded',
}

export const STATUS_COLOR: Record<ParamStatus, string> = {
  ok: 'text-flow',
  near: 'text-signal',
  breach: 'text-breach',
}
