/**
 * Client-side plant simulator.
 *
 * Stands in for the ESP32 controller until real telemetry is wired up: a pure
 * reducer that takes noise and a clock label from the caller (so it stays
 * deterministic and StrictMode-safe) and applies the same control rules the
 * firmware will — divert on breach, pump to treatment, retest, then release
 * or hold.
 */
import {
  BASELINE,
  EXCURSION,
  PARAMS,
  PARAM_BY_KEY,
  PLANT,
  SEED_ALERTS,
  type Alert,
  type ParamKey,
  type Reading,
} from './fixtures'
import { breachedParams, formatValue } from './water'

export type Phase = 'idle' | 'treating' | 'retesting' | 'released' | 'held'

export interface PlantState {
  tick: number
  reading: Reading
  history: Reading[]
  valve: 'discharge' | 'holding'
  holdingL: number
  treatedL: number
  pump: boolean
  auto: boolean
  phase: Phase
  phaseTicks: number
  excursionTicks: number
  retest?: Reading
  pendingBatch?: string
  activeBatch?: string
  batchSeq: number
  alerts: Alert[]
  dischargedL: number
  divertedL: number
}

export type PlantAction =
  | { type: 'tick'; noise: number[]; now: string }
  | { type: 'inject' }
  | { type: 'startTreatment'; now: string }
  | { type: 'retreat'; now: string }
  | { type: 'toggleAuto' }

const HISTORY = 60
const INFLOW_L = 45
const PUMP_L = 70
const RELEASE_L = 90
const RETEST_TICKS = 4

const JITTER: Reading = { ph: 0.05, turbidity: 0.35, tds: 16, temp: 0.12 }

function seedHistory(): Reading[] {
  // Deterministic wiggle so SSR and first client render match.
  return Array.from({ length: HISTORY }, (_, i) => ({
    ph: BASELINE.ph + Math.sin(i / 4) * 0.12,
    turbidity: BASELINE.turbidity + Math.sin(i / 3 + 1) * 0.8,
    tds: BASELINE.tds + Math.sin(i / 5 + 2) * 45,
    temp: BASELINE.temp + Math.sin(i / 6) * 0.4,
  }))
}

export function initialPlantState(): PlantState {
  const history = seedHistory()
  return {
    tick: 0,
    reading: history[history.length - 1],
    history,
    valve: 'discharge',
    holdingL: 1120,
    treatedL: 720,
    pump: true,
    auto: true,
    phase: 'treating',
    phaseTicks: 0,
    excursionTicks: 0,
    activeBatch: 'B-2610-31A',
    batchSeq: 1,
    alerts: SEED_ALERTS,
    dischargedL: 186_400,
    divertedL: 6_480,
  }
}

function alert(
  state: PlantState,
  now: string,
  level: Alert['level'],
  title: string,
  detail: string,
): Alert[] {
  return [
    {
      id: `a-${state.tick}-${state.alerts.length}`,
      at: now,
      level,
      title,
      detail,
    },
    ...state.alerts,
  ].slice(0, 30)
}

function describeBreach(reading: Reading, keys: ParamKey[]) {
  return keys
    .map((k) => {
      const spec = PARAM_BY_KEY[k]
      const v = reading[k]
      const dir = spec.min !== undefined && v < spec.min ? 'below' : 'above'
      const limit = dir === 'below' ? spec.min! : spec.max
      return `${spec.label} ${formatValue(spec, v)}${spec.unit ? ' ' + spec.unit : ''} ${dir} ${limit}`
    })
    .join(', ')
}

function startTreatment(state: PlantState, now: string): PlantState {
  if (state.holdingL <= 0 || state.phase === 'treating') return state
  const batch = state.pendingBatch ?? nextBatchId(state)
  return {
    ...state,
    phase: 'treating',
    phaseTicks: 0,
    pump: true,
    retest: undefined,
    activeBatch: batch,
    pendingBatch: undefined,
    batchSeq: state.pendingBatch ? state.batchSeq : state.batchSeq + 1,
    alerts: alert(
      state,
      now,
      'info',
      `Treatment started · ${batch}`,
      'Pump P1 transferring holding tank to treatment unit.',
    ),
  }
}

function nextBatchId(state: PlantState) {
  return `B-2610-31${String.fromCharCode(65 + state.batchSeq)}`
}

export function plantReducer(
  state: PlantState,
  action: PlantAction,
): PlantState {
  switch (action.type) {
    case 'inject':
      return { ...state, excursionTicks: 9 }
    case 'toggleAuto':
      return { ...state, auto: !state.auto }
    case 'startTreatment':
      return startTreatment(state, action.now)
    case 'retreat': {
      if (state.phase !== 'held') return state
      const moved = {
        ...state,
        holdingL: state.holdingL + state.treatedL,
        treatedL: 0,
        pendingBatch: state.activeBatch,
        phase: 'idle' as Phase,
      }
      return startTreatment(moved, action.now)
    }
    case 'tick':
      return tick(state, action.noise, action.now)
  }
}

function tick(prev: PlantState, noise: number[], now: string): PlantState {
  let s: PlantState = {
    ...prev,
    tick: prev.tick + 1,
    phaseTicks: prev.phaseTicks + 1,
  }

  // 1. Sensor readings drift toward baseline, or toward the excursion profile.
  const target = s.excursionTicks > 0 ? EXCURSION : BASELINE
  const pull = s.excursionTicks > 0 ? 0.4 : 0.22
  const reading = { ...s.reading }
  PARAMS.forEach((p, i) => {
    reading[p.key] +=
      (target[p.key] - reading[p.key]) * pull + noise[i] * JITTER[p.key]
  })
  s.reading = reading
  s.history = [...s.history.slice(-(HISTORY - 1)), reading]
  s.excursionTicks = Math.max(0, s.excursionTicks - 1)

  // 2. Diversion valve follows the limit check.
  const breached = breachedParams(reading)
  const valve = breached.length ? 'holding' : 'discharge'
  if (valve !== prev.valve) {
    if (valve === 'holding') {
      const batch = s.pendingBatch ?? nextBatchId(s)
      s.pendingBatch = batch
      s.batchSeq =
        s.pendingBatch === prev.pendingBatch ? s.batchSeq : s.batchSeq + 1
      s.alerts = alert(
        s,
        now,
        'warning',
        'Diverted to holding tank',
        `${describeBreach(reading, breached)}. Valve V1 closed to discharge, capturing as ${batch}.`,
      )
    } else {
      s.alerts = alert(
        s,
        now,
        'info',
        'Discharge resumed',
        'All monitored parameters back within limits.',
      )
    }
  }
  s.valve = valve
  if (valve === 'holding') {
    s.holdingL += INFLOW_L
    s.divertedL += INFLOW_L
  } else {
    s.dischargedL += INFLOW_L
  }

  const nearFull = PLANT.holdingCapacityL * 0.85
  if (prev.holdingL < nearFull && s.holdingL >= nearFull) {
    s.alerts = alert(
      s,
      now,
      'critical',
      'Holding tank above 85%',
      'Upstream process should be paused until capacity is restored.',
    )
  }

  // 3. Treatment cycle.
  if (s.phase === 'treating') {
    const moved = Math.min(
      PUMP_L,
      s.holdingL,
      PLANT.treatedCapacityL - s.treatedL,
    )
    s.holdingL -= moved
    s.treatedL += moved
    s.pump = moved > 0
    if (s.holdingL <= 0 || s.treatedL >= PLANT.treatedCapacityL) {
      s = { ...s, phase: 'retesting', phaseTicks: 0, pump: false }
    }
  } else if (s.phase === 'retesting') {
    if (s.phaseTicks >= RETEST_TICKS) {
      const pass = noise[4] > 0.25
      const retest: Reading = {
        ph: 7.1 + noise[0] * 0.3,
        turbidity: pass ? 4.2 + noise[1] : 11.8 + noise[1],
        tds: pass ? 1720 + noise[2] * 120 : 2290 + noise[2] * 60,
        temp: 30.2 + noise[3] * 0.6,
      }
      const batch = s.activeBatch ?? 'batch'
      s = pass
        ? {
            ...s,
            retest,
            phase: 'released',
            phaseTicks: 0,
            alerts: alert(
              s,
              now,
              'info',
              `${batch} passed retest`,
              'All parameters within limits. Releasing via treated-water line.',
            ),
          }
        : {
            ...s,
            retest,
            phase: 'held',
            phaseTicks: 0,
            alerts: alert(
              s,
              now,
              'critical',
              `${batch} held after retest`,
              `${describeBreach(retest, breachedParams(retest))}. Water kept on hold — operator action required.`,
            ),
          }
    }
  } else if (s.phase === 'released') {
    s.treatedL = Math.max(0, s.treatedL - RELEASE_L)
    if (s.treatedL === 0)
      s = { ...s, phase: 'idle', phaseTicks: 0, activeBatch: undefined }
  } else if (
    s.phase === 'idle' &&
    s.auto &&
    s.valve === 'discharge' &&
    s.holdingL > 0
  ) {
    s = startTreatment(s, now)
  }

  return s
}
