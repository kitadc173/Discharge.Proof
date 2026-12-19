import { useEffect, useReducer, type Dispatch } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  RotateCcw,
  Play,
  Zap,
  Wifi,
} from 'lucide-react'
import { PARAMS, PLANT, PARAM_BY_KEY } from '../lib/fixtures'
import {
  initialPlantState,
  plantReducer,
  type Phase,
  type PlantAction,
  type PlantState,
} from '../lib/simulator'
import {
  breachedParams,
  formatLitres,
  formatValue,
  paramStatus,
} from '../lib/water'
import { SensorTile } from '../components/SensorTile'
import { FlowSchematic } from '../components/FlowSchematic'
import { TrendChart } from '../components/TrendChart'

export const Route = createFileRoute('/console')({
  head: () => ({ meta: [{ title: 'Live console · DischargeProof' }] }),
  component: Console,
})

const clock = () =>
  new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

function Console() {
  const [state, dispatch] = useReducer(
    plantReducer,
    undefined,
    initialPlantState,
  )

  useEffect(() => {
    const id = setInterval(() => {
      const r = () => Math.random() * 2 - 1
      dispatch({
        type: 'tick',
        noise: [r(), r(), r(), r(), Math.random()],
        now: clock(),
      })
    }, PLANT.sampleIntervalS * 1000)
    return () => clearInterval(id)
  }, [])

  const diverting = state.valve === 'holding'
  const breached = breachedParams(state.reading)

  return (
    <main className="blueprint min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Plant header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="tick-label">{PLANT.site}</p>
            <h1 className="font-wide mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {PLANT.name}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-ink-400">
            <span className="inline-flex items-center gap-1.5">
              <Wifi className="h-3.5 w-3.5 text-flow" aria-hidden />{' '}
              {PLANT.controller}
            </span>
            <span>sample every {PLANT.sampleIntervalS}s</span>
            <span className="rounded-sm border border-signal/40 bg-signal/10 px-2 py-0.5 text-signal">
              Simulated feed
            </span>
          </div>
        </div>

        {/* Valve status banner */}
        <div
          role="status"
          className={`mt-6 flex flex-col gap-3 rounded-sm border px-5 py-4 transition-colors duration-500 sm:flex-row sm:items-center ${
            diverting
              ? 'border-breach/60 bg-breach/10'
              : 'border-flow/40 bg-flow/[0.07]'
          }`}
        >
          <span className="relative flex h-3 w-3 shrink-0">
            <span
              className={`pulse-ring absolute inset-0 rounded-full ${diverting ? 'bg-breach' : 'bg-flow'}`}
            />
            <span
              className={`relative h-3 w-3 rounded-full ${diverting ? 'bg-breach' : 'bg-flow'}`}
            />
          </span>
          <p className="font-wide text-lg font-bold tracking-wide uppercase">
            {diverting
              ? 'Diverting to holding tank'
              : 'Discharging · all parameters within limits'}
          </p>
          <p className="text-sm text-ink-300 sm:ml-auto">
            {diverting
              ? `Out of limit: ${breached.map((k) => PARAM_BY_KEY[k].label).join(', ')}`
              : `${formatLitres(state.dischargedL)} discharged today · ${formatLitres(state.divertedL)} diverted`}
          </p>
        </div>

        {/* Sensors */}
        <section
          aria-label="Live sensor readings"
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {PARAMS.map((p) => (
            <SensorTile
              key={p.key}
              spec={p}
              value={state.reading[p.key]}
              history={state.history.map((r) => r[p.key])}
            />
          ))}
        </section>

        {/* Schematic + treatment */}
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
          <section aria-label="Plant schematic" className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-wide text-base font-bold">Flow path</h2>
              <Legend />
            </div>
            <div className="mt-2">
              <FlowSchematic state={state} />
            </div>
          </section>
          <TreatmentPanel state={state} dispatch={dispatch} />
        </div>

        {/* Trend + alerts */}
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
          <TrendChart history={state.history} />
          <AlertFeed state={state} />
        </div>
      </div>
    </main>
  )
}

function Legend() {
  const items = [
    ['bg-flow', 'Discharge'],
    ['bg-breach', 'Diverted'],
    ['bg-signal', 'Treatment'],
  ]
  return (
    <ul className="hidden gap-4 font-mono text-[11px] text-ink-400 sm:flex">
      {items.map(([c, l]) => (
        <li key={l} className="inline-flex items-center gap-1.5">
          <span className={`h-0.5 w-4 ${c}`} aria-hidden /> {l}
        </li>
      ))}
    </ul>
  )
}

const STEPS: { label: string; phases: Phase[] }[] = [
  { label: 'Captured', phases: ['idle'] },
  { label: 'Treating', phases: ['treating'] },
  { label: 'Retesting', phases: ['retesting'] },
  { label: 'Outcome', phases: ['released', 'held'] },
]

const PHASE_COPY: Record<Phase, string> = {
  idle: 'Holding tank is waiting for treatment.',
  treating: 'Pump P1 is transferring the batch through the treatment unit.',
  retesting: 'Sensor set S2 is measuring the treated water.',
  released: 'Retest passed. Treated water is being released.',
  held: 'Retest failed. Water is kept on hold until an operator acts.',
}

function TreatmentPanel({
  state,
  dispatch,
}: {
  state: PlantState
  dispatch: Dispatch<PlantAction>
}) {
  const current = STEPS.findIndex((s) => s.phases.includes(state.phase))
  const idleEmpty = state.phase === 'idle' && state.holdingL <= 0
  const batch = state.activeBatch ?? state.pendingBatch

  return (
    <section aria-label="Treatment control" className="panel flex flex-col p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-wide text-base font-bold">Treatment</h2>
        <span className="font-mono text-xs text-ink-400">
          {batch ?? 'no active batch'}
        </span>
      </div>

      {idleEmpty ? (
        <div className="mt-5 flex items-center gap-3 rounded-sm border border-ink-700 bg-ink-900 p-4 text-sm text-ink-300">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-flow" aria-hidden />
          Holding tank empty. Nothing awaiting treatment.
        </div>
      ) : (
        <>
          <ol className="mt-5 grid grid-cols-4 gap-1">
            {STEPS.map((s, i) => {
              const done = i < current
              const active = i === current
              const color =
                active && state.phase === 'held'
                  ? 'bg-breach'
                  : active && state.phase === 'released'
                    ? 'bg-flow'
                    : active
                      ? 'bg-signal'
                      : done
                        ? 'bg-ink-400'
                        : 'bg-ink-700'
              return (
                <li key={s.label}>
                  <span
                    className={`block h-1 rounded-full ${color} transition-colors`}
                  />
                  <span
                    className={`mt-2 block font-mono text-[10px] uppercase tracking-wider ${active ? 'text-ink-100' : 'text-ink-400'}`}
                  >
                    {s.label}
                  </span>
                </li>
              )
            })}
          </ol>
          <p className="mt-4 text-sm text-ink-300">{PHASE_COPY[state.phase]}</p>
        </>
      )}

      {state.retest &&
        (state.phase === 'released' || state.phase === 'held') && (
          <dl className="mt-4 grid grid-cols-2 gap-2">
            {PARAMS.map((p) => {
              const st = paramStatus(p, state.retest![p.key])
              return (
                <div
                  key={p.key}
                  className="rounded-sm border border-ink-700 bg-ink-900 px-3 py-2"
                >
                  <dt className="tick-label">{p.label}</dt>
                  <dd
                    className={`font-mono text-sm ${st === 'breach' ? 'text-breach' : 'text-flow'}`}
                  >
                    {formatValue(p, state.retest![p.key])} {p.unit}
                  </dd>
                </div>
              )
            })}
          </dl>
        )}

      <div className="mt-5 flex flex-col gap-2">
        {state.phase === 'held' ? (
          <button
            type="button"
            onClick={() => dispatch({ type: 'retreat', now: clock() })}
            className="inline-flex items-center justify-center gap-2 rounded-sm bg-signal px-4 py-2.5 text-sm font-semibold text-ink-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Re-treat batch
          </button>
        ) : (
          <button
            type="button"
            disabled={state.phase !== 'idle' || state.holdingL <= 0}
            onClick={() => dispatch({ type: 'startTreatment', now: clock() })}
            className="inline-flex items-center justify-center gap-2 rounded-sm border border-ink-600 px-4 py-2.5 text-sm font-semibold transition enabled:hover:border-ink-400 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow"
          >
            <Play className="h-4 w-4" aria-hidden /> Start treatment
          </button>
        )}

        <label className="flex cursor-pointer items-center justify-between rounded-sm border border-ink-700 px-4 py-2.5 text-sm">
          <span>
            Automatic control
            <span className="block text-xs text-ink-400">
              Start treatment once inflow is back in limit
            </span>
          </span>
          <input
            type="checkbox"
            checked={state.auto}
            onChange={() => dispatch({ type: 'toggleAuto' })}
            className="peer sr-only"
          />
          <span className="relative h-5 w-9 shrink-0 rounded-full bg-ink-700 transition peer-checked:bg-flow peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-flow after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-ink-100 after:transition-transform peer-checked:after:translate-x-4" />
        </label>

        <div className="mt-3 border-t border-dashed border-ink-700 pt-4">
          <p className="tick-label mb-2">Demo</p>
          <button
            type="button"
            disabled={state.excursionTicks > 0}
            onClick={() => dispatch({ type: 'inject' })}
            className="inline-flex w-full items-center justify-center gap-2 rounded-sm border border-breach/50 bg-breach/10 px-4 py-2.5 text-sm font-semibold text-breach transition enabled:hover:bg-breach/20 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-breach"
          >
            <Zap className="h-4 w-4" aria-hidden />
            {state.excursionTicks > 0
              ? 'Excursion in progress…'
              : 'Simulate acidic dye-bath dump'}
          </button>
        </div>
      </div>
    </section>
  )
}

const ALERT_ICON = { critical: AlertTriangle, warning: Bell, info: Info }
const ALERT_COLOR = {
  critical: 'text-breach',
  warning: 'text-signal',
  info: 'text-ink-400',
}

function AlertFeed({ state }: { state: PlantState }) {
  return (
    <section
      aria-label="Alerts and events"
      className="panel flex max-h-[23rem] flex-col p-5"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-wide text-base font-bold">Alerts &amp; events</h2>
        <Link to="/batches" className="text-xs text-flow hover:underline">
          Batch records →
        </Link>
      </div>
      <ol
        aria-live="polite"
        className="mt-3 -mr-2 space-y-1 overflow-y-auto pr-2"
      >
        {state.alerts.map((a) => {
          const Icon = ALERT_ICON[a.level]
          return (
            <li
              key={a.id}
              className="rise flex gap-3 border-b border-ink-700/60 py-2.5 last:border-0"
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${ALERT_COLOR[a.level]}`}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="text-xs leading-relaxed text-ink-400">
                  {a.detail}
                </p>
              </div>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-ink-600">
                {a.at}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
