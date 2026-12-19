import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  Activity,
  GitBranch,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Cpu,
  Gauge,
  Droplets,
  Waves,
  Thermometer,
  Beaker,
} from 'lucide-react'
import { BASELINE, BATCHES, PARAMS, PARAM_BY_KEY } from '../lib/fixtures'
import { formatLimit, formatLitres, formatValue } from '../lib/water'
import { StatusBadge } from '../components/StatusBadge'

export const Route = createFileRoute('/')({ component: Landing })

const heroSrc = (w: number) =>
  `/.netlify/images?url=/img/hero-plant.png&w=${w}&fm=webp&q=72`

const STEPS = [
  {
    icon: Activity,
    title: 'Monitor',
    body: 'pH, turbidity, TDS and temperature are sampled continuously at the outlet by the ESP32 controller.',
  },
  {
    icon: GitBranch,
    title: 'Divert',
    body: 'The moment any reading crosses its limit, valve V1 swings the flow into a separate holding tank.',
  },
  {
    icon: FlaskConical,
    title: 'Treat',
    body: 'Pump P1 transfers the captured batch through the treatment unit suited to the failing parameter.',
  },
  {
    icon: RotateCcw,
    title: 'Retest',
    body: 'Treated water is measured again by a second sensor set before it is allowed anywhere near discharge.',
  },
  {
    icon: ShieldCheck,
    title: 'Release or hold',
    body: 'Only passing batches are released. Anything still out of limit stays on hold and raises an alert.',
  },
]

const PARAM_ICONS = {
  ph: Beaker,
  turbidity: Waves,
  tds: Droplets,
  temp: Thermometer,
}

const PARAM_WHY: Record<string, string> = {
  ph: 'Acidic or caustic effluent from dyeing, plating and cleaning-in-place kills aquatic life and corrodes pipework.',
  turbidity:
    'Suspended solids block light, smother riverbeds and carry adsorbed metals downstream.',
  tds: 'High dissolved salts make water unusable for irrigation and stress freshwater organisms.',
  temp: 'Hot discharge strips dissolved oxygen from the receiving water body.',
}

const HARDWARE = [
  ['Controller', 'ESP32 with Wi-Fi telemetry and local fail-safe logic'],
  ['Sensors', 'pH, turbidity, TDS and temperature at inlet and post-treatment'],
  ['Diversion', '3-way solenoid valve V1, normally routed to holding'],
  ['Transfer', 'Relay-switched pump P1 into the treatment unit'],
  ['Tank levels', 'Ultrasonic level sensors on holding and treated tanks'],
]

function Landing() {
  const sample = BATCHES.find((b) => b.id === 'B-2610-29B')!

  return (
    <main>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-ink-700">
        <img
          src={heroSrc(1600)}
          srcSet={`${heroSrc(800)} 800w, ${heroSrc(1280)} 1280w, ${heroSrc(1920)} 1920w`}
          sizes="100vw"
          alt="Holding tanks, pump skid and a sensor enclosure above an effluent channel at dusk"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
          fetchPriority="high"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-900 via-transparent to-transparent" />

        <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-20 pb-24 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:pt-28 lg:pb-32">
          <div>
            <p className="tick-label rise text-flow!">
              Intelligent industrial wastewater monitoring
            </p>
            <h1
              className="rise font-wide mt-5 text-4xl leading-[1.02] font-extrabold tracking-tight text-balance sm:text-6xl"
              style={{ animationDelay: '80ms' }}
            >
              Nothing leaves the plant until the water{' '}
              <span className="text-flow">proves it’s clean.</span>
            </h1>
            <p
              className="rise mt-6 max-w-xl text-lg leading-relaxed text-ink-300"
              style={{ animationDelay: '160ms' }}
            >
              DischargeProof watches every litre at the outlet, automatically
              diverts out-of-limit wastewater into a holding tank, verifies
              treatment with a second test and keeps a traceable record for
              every batch.
            </p>
            <div
              className="rise mt-9 flex flex-wrap gap-3"
              style={{ animationDelay: '240ms' }}
            >
              <Link
                to="/console"
                className="group inline-flex items-center gap-2 rounded-sm bg-flow px-5 py-3 font-semibold text-ink-950 transition hover:bg-[#4fd8c4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow"
              >
                Open live console
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
              <Link
                to="/batches"
                className="inline-flex items-center gap-2 rounded-sm border border-ink-600 bg-ink-900/60 px-5 py-3 font-semibold text-ink-100 transition hover:border-ink-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow"
              >
                Browse batch records
              </Link>
            </div>
          </div>

          {/* Readout card */}
          <div
            className="rise self-end lg:justify-self-end"
            style={{ animationDelay: '360ms' }}
          >
            <div className="panel w-full max-w-sm bg-ink-900/80 backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
                <span className="tick-label">Outlet · Line A</span>
                <span className="inline-flex items-center gap-2 font-mono text-xs text-flow">
                  <span className="relative flex h-2 w-2">
                    <span className="pulse-ring absolute inset-0 rounded-full bg-flow" />
                    <span className="relative h-2 w-2 rounded-full bg-flow" />
                  </span>
                  DISCHARGE OPEN
                </span>
              </div>
              <dl className="grid grid-cols-2">
                {PARAMS.map((p, i) => (
                  <div
                    key={p.key}
                    className={`px-4 py-4 ${i % 2 ? 'border-l border-ink-700' : ''} ${i > 1 ? 'border-t border-ink-700' : ''}`}
                  >
                    <dt className="tick-label">{p.label}</dt>
                    <dd className="mt-1 font-mono text-2xl font-medium">
                      {formatValue(p, BASELINE[p.key])}
                      <span className="ml-1 text-xs text-ink-400">
                        {p.unit}
                      </span>
                    </dd>
                    <dd className="font-mono text-[11px] text-ink-400">
                      limit {formatLimit(p)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Control loop */}
      <section className="blueprint border-b border-ink-700">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <p className="tick-label">The control loop</p>
            <h2 className="font-wide mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Early detection, automatic diversion, proven treatment.
            </h2>
          </div>
          <ol className="relative mt-14 grid gap-px overflow-hidden rounded-sm border border-ink-700 bg-ink-700 md:grid-cols-5">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="group relative bg-ink-900 p-6 transition-colors hover:bg-ink-850"
              >
                <div className="flex items-center justify-between">
                  <step.icon
                    className={`h-6 w-6 ${i === 4 ? 'text-flow' : i === 1 ? 'text-signal' : 'text-ink-300'}`}
                    aria-hidden
                  />
                  <span className="font-mono text-xs text-ink-600">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="font-wide mt-8 text-lg font-bold">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-400">
                  {step.body}
                </p>
                <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-flow transition-transform duration-500 group-hover:scale-x-100" />
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Parameters */}
      <section className="border-b border-ink-700">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="tick-label">What we measure</p>
              <h2 className="font-wide mt-3 text-3xl font-bold tracking-tight">
                Four parameters. Hard limits. No exceptions.
              </h2>
              <p className="mt-4 text-ink-300">
                Each parameter has a configured discharge limit. Cross any one
                of them and the batch is captured — regardless of how the other
                three look.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {PARAMS.map((p) => {
                const Icon = PARAM_ICONS[p.key]
                return (
                  <article
                    key={p.key}
                    className="panel p-6 transition hover:border-ink-600"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <Icon className="h-5 w-5 text-flow" aria-hidden />
                      <span className="rounded-sm border border-ink-600 px-2 py-0.5 font-mono text-xs text-ink-300">
                        {formatLimit(p)}
                      </span>
                    </div>
                    <h3 className="font-wide mt-5 text-xl font-bold">
                      {p.label}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-400">
                      {PARAM_WHY[p.key]}
                    </p>
                    <p className="mt-4 font-mono text-[11px] text-ink-600">
                      {p.sensor}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Hardware + traceability */}
      <section className="border-b border-ink-700">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="tick-label">Hardware</p>
            <h2 className="font-wide mt-3 text-3xl font-bold tracking-tight">
              Built around an ESP32 that fails safe.
            </h2>
            <p className="mt-4 text-ink-300">
              The controller makes the diversion decision locally, so a dropped
              network never means an unchecked discharge.
            </p>
            <dl className="mt-8 divide-y divide-ink-700 border-y border-ink-700">
              {HARDWARE.map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[8rem_1fr] gap-4 py-3.5 text-sm"
                >
                  <dt className="tick-label pt-0.5">{k}</dt>
                  <dd className="text-ink-100">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex items-center gap-3 text-sm text-ink-400">
              <Cpu className="h-4 w-4" aria-hidden /> Telemetry every 2 s
              <Gauge className="ml-4 h-4 w-4" aria-hidden /> Tank levels every
              10 s
            </div>
          </div>

          <div>
            <p className="tick-label">Traceability</p>
            <h2 className="font-wide mt-3 text-3xl font-bold tracking-tight">
              Every batch carries its own evidence.
            </h2>
            <div className="panel mt-8 overflow-hidden">
              <div className="flex items-center justify-between border-b border-ink-700 bg-ink-800 px-5 py-3">
                <span className="font-mono text-sm">{sample.id}</span>
                <StatusBadge status={sample.status} />
              </div>
              <div className="grid grid-cols-3 border-b border-ink-700 px-5 py-2 text-left">
                <span className="tick-label">Parameter</span>
                <span className="tick-label">Captured</span>
                <span className="tick-label">After treatment</span>
              </div>
              {(['ph', 'turbidity', 'tds'] as const).map((k) => {
                const spec = PARAM_BY_KEY[k]
                return (
                  <div
                    key={k}
                    className="grid grid-cols-3 border-b border-ink-700/60 px-5 py-2.5 font-mono text-sm"
                  >
                    <span className="font-sans text-ink-300">{spec.label}</span>
                    <span
                      className={
                        sample.trigger.includes(k) ? 'text-breach' : ''
                      }
                    >
                      {formatValue(spec, sample.before[k])}
                    </span>
                    <span className="text-flow">
                      {formatValue(spec, sample.after![k])}
                    </span>
                  </div>
                )
              })}
              <ol className="space-y-2 px-5 py-4 text-sm">
                {sample.stages.slice(-3).map((s) => (
                  <li key={s.at + s.label} className="flex gap-3">
                    <span className="w-12 shrink-0 font-mono text-ink-400">
                      {s.at}
                    </span>
                    <span className="text-ink-300">
                      <strong className="font-semibold text-ink-100">
                        {s.label}
                      </strong>{' '}
                      — {s.detail}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="border-t border-ink-700 px-5 py-3 text-xs text-ink-400">
                {formatLitres(sample.volumeL)} · {sample.passes} treatment
                passes · {sample.treatment}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="blueprint">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-20 sm:px-6 md:flex-row md:items-center">
          <h2 className="font-wide max-w-xl text-3xl font-bold tracking-tight">
            Watch the loop run — trigger an excursion and see it captured.
          </h2>
          <Link
            to="/console"
            className="group inline-flex items-center gap-2 rounded-sm bg-flow px-5 py-3 font-semibold text-ink-950 transition hover:bg-[#4fd8c4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow md:ml-auto"
          >
            Open live console
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </div>
      </section>
    </main>
  )
}
