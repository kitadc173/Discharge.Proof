import { PLANT } from '../lib/fixtures'
import type { PlantState } from '../lib/simulator'

const FLOW = 'var(--color-flow)'
const BREACH = 'var(--color-breach)'
const SIGNAL = 'var(--color-signal)'
const IDLE = 'var(--color-ink-700)'

function Pipe({
  d,
  active,
  color = FLOW,
}: {
  d: string
  active: boolean
  color?: string
}) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke="var(--color-ink-800)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke={active ? color : IDLE}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={active ? 'flowing' : ''}
      />
    </g>
  )
}

function Tank({
  x,
  y,
  w,
  h,
  level,
  label,
  litres,
  color,
}: {
  x: number
  y: number
  w: number
  h: number
  level: number
  label: string
  litres: string
  color: string
}) {
  const fill = Math.max(0, Math.min(1, level)) * (h - 6)
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="3"
        fill="var(--color-ink-900)"
        stroke="var(--color-ink-600)"
        strokeWidth="1.5"
      />
      <rect
        x={x + 3}
        y={y + h - 3 - fill}
        width={w - 6}
        height={fill}
        fill={color}
        fillOpacity="0.28"
        style={{ transition: 'y 0.8s ease, height 0.8s ease' }}
      />
      <line
        x1={x + 3}
        x2={x + w - 3}
        y1={y + h - 3 - fill}
        y2={y + h - 3 - fill}
        stroke={color}
        strokeWidth="1.5"
        style={{ transition: 'y1 0.8s, y2 0.8s' }}
      />
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={x + w - 10}
          x2={x + w - 3}
          y1={y + h * (1 - t)}
          y2={y + h * (1 - t)}
          stroke="var(--color-ink-600)"
        />
      ))}
      <text
        x={x + w / 2}
        y={y + h + 18}
        textAnchor="middle"
        className="fill-ink-300 font-mono text-[11px] tracking-widest uppercase"
      >
        {label}
      </text>
      <text
        x={x + w / 2}
        y={y + h + 33}
        textAnchor="middle"
        className="fill-ink-100 font-mono text-[12px]"
      >
        {Math.round(level * 100)}% · {litres}
      </text>
    </g>
  )
}

function Node({
  x,
  y,
  label,
  sub,
  color,
}: {
  x: number
  y: number
  label: string
  sub?: string
  color: string
}) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r="15"
        fill="var(--color-ink-900)"
        stroke={color}
        strokeWidth="2"
      />
      <circle cx={x} cy={y} r="4" fill={color} />
      <text
        x={x}
        y={y + 32}
        textAnchor="middle"
        className="fill-ink-300 font-mono text-[11px] tracking-widest uppercase"
      >
        {label}
      </text>
      {sub && (
        <text
          x={x}
          y={y + 46}
          textAnchor="middle"
          className="fill-ink-400 font-mono text-[10px]"
        >
          {sub}
        </text>
      )}
    </g>
  )
}

export function FlowSchematic({ state }: { state: PlantState }) {
  const diverting = state.valve === 'holding'
  const releasing = state.phase === 'released'
  const pumping = state.pump && state.phase === 'treating'
  const fmtL = (l: number) => `${Math.round(l).toLocaleString('en-US')} L`

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox="0 0 920 340"
        className="min-w-[720px]"
        role="img"
        aria-label={`Plant flow: inlet routed to ${diverting ? 'holding tank' : 'discharge'}; pump ${pumping ? 'running' : 'idle'}.`}
      >
        {/* Inlet to valve */}
        <Pipe d="M 20 80 L 248 80" active color={diverting ? BREACH : FLOW} />
        {/* Valve to outfall */}
        <Pipe d="M 272 80 L 900 80" active={!diverting} />
        {/* Release from treated tank */}
        <Pipe d="M 820 160 L 820 80" active={releasing} />
        {/* Valve to holding */}
        <Pipe
          d="M 260 92 L 260 120 L 355 120 L 355 160"
          active={diverting}
          color={BREACH}
        />
        {/* Holding to pump to treatment */}
        <Pipe d="M 410 262 L 465 262" active={pumping} color={SIGNAL} />
        <Pipe d="M 495 262 L 540 262" active={pumping} color={SIGNAL} />
        {/* Treatment to retest to treated */}
        <Pipe d="M 660 230 L 695 230" active={pumping} color={SIGNAL} />
        <Pipe d="M 725 230 L 770 230" active={pumping} color={SIGNAL} />

        <text
          x="20"
          y="62"
          className="fill-ink-400 font-mono text-[11px] tracking-widest uppercase"
        >
          Process inlet
        </text>
        <text
          x="900"
          y="62"
          textAnchor="end"
          className="fill-ink-400 font-mono text-[11px] tracking-widest uppercase"
        >
          Outfall
        </text>

        <Node
          x={140}
          y={80}
          label="S1 sensors"
          sub="pH · NTU · TDS · °C"
          color={diverting ? BREACH : FLOW}
        />

        {/* Valve V1 */}
        <g>
          <rect
            x="248"
            y="68"
            width="24"
            height="24"
            transform="rotate(45 260 80)"
            fill="var(--color-ink-900)"
            stroke={diverting ? BREACH : FLOW}
            strokeWidth="2"
          />
          <text
            x="260"
            y="52"
            textAnchor="middle"
            className="fill-ink-300 font-mono text-[11px] tracking-widest uppercase"
          >
            V1
          </text>
          <text
            x="300"
            y="112"
            className={`font-mono text-[10px] ${diverting ? 'fill-breach' : 'fill-ink-400'}`}
          >
            {diverting ? '→ HOLD' : '→ DISCHARGE'}
          </text>
        </g>

        <Tank
          x={300}
          y={160}
          w={110}
          h={130}
          level={state.holdingL / PLANT.holdingCapacityL}
          label="Holding tank"
          litres={fmtL(state.holdingL)}
          color={
            state.holdingL > PLANT.holdingCapacityL * 0.85 ? BREACH : SIGNAL
          }
        />

        {/* Pump P1 */}
        <g>
          <circle
            cx="480"
            cy="262"
            r="15"
            fill="var(--color-ink-900)"
            stroke={pumping ? SIGNAL : 'var(--color-ink-600)'}
            strokeWidth="2"
          />
          <g
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            className={
              pumping
                ? 'animate-spin [animation-duration:1.4s] motion-reduce:animate-none'
                : ''
            }
          >
            <path
              d="M 480 252 L 480 272 M 470 262 L 490 262"
              stroke={pumping ? SIGNAL : 'var(--color-ink-600)'}
              strokeWidth="2"
            />
          </g>
          <text
            x="480"
            y="298"
            textAnchor="middle"
            className="fill-ink-300 font-mono text-[11px] tracking-widest uppercase"
          >
            P1
          </text>
          <text
            x="480"
            y="312"
            textAnchor="middle"
            className="fill-ink-400 font-mono text-[10px]"
          >
            {pumping ? 'running' : 'idle'}
          </text>
        </g>

        {/* Treatment unit */}
        <g>
          <rect
            x="540"
            y="200"
            width="120"
            height="90"
            rx="3"
            fill="var(--color-ink-900)"
            stroke={pumping ? SIGNAL : 'var(--color-ink-600)'}
            strokeWidth="1.5"
          />
          {[0, 1, 2, 3].map((i) => (
            <line
              key={i}
              x1={555 + i * 26}
              x2={555 + i * 26}
              y1="212"
              y2="278"
              stroke="var(--color-ink-700)"
              strokeWidth="6"
            />
          ))}
          <text
            x="600"
            y="186"
            textAnchor="middle"
            className="fill-ink-300 font-mono text-[11px] tracking-widest uppercase"
          >
            Treatment
          </text>
        </g>

        <Node
          x={710}
          y={230}
          label="S2"
          sub="retest"
          color={
            state.phase === 'retesting'
              ? SIGNAL
              : state.phase === 'held'
                ? BREACH
                : state.phase === 'released'
                  ? FLOW
                  : 'var(--color-ink-600)'
          }
        />

        <Tank
          x={770}
          y={160}
          w={100}
          h={130}
          level={state.treatedL / PLANT.treatedCapacityL}
          label="Treated"
          litres={fmtL(state.treatedL)}
          color={state.phase === 'held' ? BREACH : FLOW}
        />
      </svg>
    </div>
  )
}
