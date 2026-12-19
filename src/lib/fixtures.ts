/**
 * Stubbed plant data for the DischargeProof product surface.
 *
 * Everything the UI shows comes from this module (directly, or via the
 * simulator in `simulator.ts`). A later milestone replaces these exports with
 * readings posted by the ESP32 controller and batch records stored in
 * Netlify Database — keep the shapes stable so the screens don't change.
 */

export type ParamKey = 'ph' | 'turbidity' | 'tds' | 'temp'

export interface Reading {
  ph: number
  turbidity: number
  tds: number
  temp: number
}

export interface ParamSpec {
  key: ParamKey
  label: string
  unit: string
  /** Lower discharge limit, if the parameter has one */
  min?: number
  /** Upper discharge limit */
  max: number
  decimals: number
  /** Chart axis range */
  scale: [number, number]
  sensor: string
}

/** Configured discharge limits (prototype values, editable per site later). */
export const PARAMS: ParamSpec[] = [
  {
    key: 'ph',
    label: 'pH',
    unit: '',
    min: 5.5,
    max: 9.0,
    decimals: 2,
    scale: [2, 12],
    sensor: 'Analog pH probe · PH-4502C',
  },
  {
    key: 'turbidity',
    label: 'Turbidity',
    unit: 'NTU',
    max: 10,
    decimals: 1,
    scale: [0, 50],
    sensor: 'Optical turbidity · SEN0189',
  },
  {
    key: 'tds',
    label: 'TDS',
    unit: 'mg/L',
    max: 2100,
    decimals: 0,
    scale: [0, 3200],
    sensor: 'Conductivity TDS · SEN0244',
  },
  {
    key: 'temp',
    label: 'Temperature',
    unit: '°C',
    max: 40,
    decimals: 1,
    scale: [15, 55],
    sensor: 'Waterproof DS18B20',
  },
]

export const PARAM_BY_KEY = Object.fromEntries(
  PARAMS.map((p) => [p.key, p]),
) as Record<ParamKey, ParamSpec>

export const PLANT = {
  name: 'Unit 2 · Effluent Line A',
  site: 'Riverside Dye & Finishing Works',
  controller: 'ESP32-WROOM-32 · fw 0.9.4',
  holdingCapacityL: 5000,
  treatedCapacityL: 2000,
  sampleIntervalS: 2,
}

/** Typical in-limit effluent the simulator drifts around. */
export const BASELINE: Reading = {
  ph: 7.2,
  turbidity: 4.6,
  tds: 1240,
  temp: 29.4,
}

/** Composition of the demo excursion (acidic, high-solids dye-bath dump). */
export const EXCURSION: Reading = {
  ph: 3.9,
  turbidity: 31,
  tds: 2780,
  temp: 43.5,
}

export type BatchStatus = 'released' | 'on-hold' | 'treating' | 'retreating'

export interface BatchStage {
  at: string
  label: string
  detail: string
}

export interface Batch {
  id: string
  startedAt: string
  closedAt?: string
  volumeL: number
  trigger: ParamKey[]
  treatment: string
  passes: number
  status: BatchStatus
  before: Reading
  after?: Reading
  operator: string
  stages: BatchStage[]
}

export const TREATMENTS = [
  'Neutralisation (NaOH dosing)',
  'Coagulation + sand filter',
  'Activated carbon column',
  'Cooling + settling',
]

export const BATCHES: Batch[] = [
  {
    id: 'B-2610-31A',
    startedAt: '2026-10-31T14:12:00',
    volumeL: 1840,
    trigger: ['ph', 'turbidity'],
    treatment: 'Neutralisation (NaOH dosing)',
    passes: 1,
    status: 'treating',
    before: { ph: 4.1, turbidity: 22.4, tds: 1980, temp: 33.1 },
    operator: 'Auto',
    stages: [
      {
        at: '14:12',
        label: 'Diverted',
        detail: 'pH 4.1 below 5.5 limit — valve V1 to holding tank',
      },
      {
        at: '14:31',
        label: 'Hold closed',
        detail: '1,840 L captured, inflow back to discharge',
      },
      {
        at: '14:36',
        label: 'Treatment started',
        detail: 'Pump P1 → neutralisation unit',
      },
    ],
  },
  {
    id: 'B-2610-30C',
    startedAt: '2026-10-30T21:48:00',
    closedAt: '2026-10-31T01:05:00',
    volumeL: 2260,
    trigger: ['tds'],
    treatment: 'Activated carbon column',
    passes: 2,
    status: 'on-hold',
    before: { ph: 7.6, turbidity: 8.9, tds: 2940, temp: 31.2 },
    after: { ph: 7.4, turbidity: 3.1, tds: 2320, temp: 29.8 },
    operator: 'Auto',
    stages: [
      {
        at: '21:48',
        label: 'Diverted',
        detail: 'TDS 2,940 mg/L above 2,100 limit',
      },
      {
        at: '22:20',
        label: 'Treatment pass 1',
        detail: 'Activated carbon column',
      },
      {
        at: '23:02',
        label: 'Retest failed',
        detail: 'TDS 2,510 mg/L — re-treating',
      },
      {
        at: '23:40',
        label: 'Treatment pass 2',
        detail: 'Activated carbon column',
      },
      {
        at: '01:05',
        label: 'Held + alert',
        detail: 'TDS 2,320 mg/L still above limit — operator action required',
      },
    ],
  },
  {
    id: 'B-2610-30B',
    startedAt: '2026-10-30T15:03:00',
    closedAt: '2026-10-30T16:41:00',
    volumeL: 1310,
    trigger: ['temp'],
    treatment: 'Cooling + settling',
    passes: 1,
    status: 'released',
    before: { ph: 7.9, turbidity: 6.2, tds: 1410, temp: 46.8 },
    after: { ph: 7.8, turbidity: 4.0, tds: 1390, temp: 34.2 },
    operator: 'Auto',
    stages: [
      {
        at: '15:03',
        label: 'Diverted',
        detail: 'Temperature 46.8 °C above 40 °C limit',
      },
      { at: '15:22', label: 'Treatment started', detail: 'Cooling + settling' },
      {
        at: '16:30',
        label: 'Retest passed',
        detail: 'All parameters within limits',
      },
      {
        at: '16:41',
        label: 'Released',
        detail: 'Discharged via treated-water line',
      },
    ],
  },
  {
    id: 'B-2610-30A',
    startedAt: '2026-10-30T08:27:00',
    closedAt: '2026-10-30T10:02:00',
    volumeL: 2780,
    trigger: ['ph', 'tds'],
    treatment: 'Neutralisation (NaOH dosing)',
    passes: 1,
    status: 'released',
    before: { ph: 3.6, turbidity: 9.4, tds: 2390, temp: 30.5 },
    after: { ph: 7.1, turbidity: 5.2, tds: 1860, temp: 29.9 },
    operator: 'Auto',
    stages: [
      { at: '08:27', label: 'Diverted', detail: 'pH 3.6 below 5.5 limit' },
      {
        at: '08:51',
        label: 'Treatment started',
        detail: 'Neutralisation (NaOH dosing)',
      },
      {
        at: '09:49',
        label: 'Retest passed',
        detail: 'All parameters within limits',
      },
      {
        at: '10:02',
        label: 'Released',
        detail: 'Discharged via treated-water line',
      },
    ],
  },
  {
    id: 'B-2610-29B',
    startedAt: '2026-10-29T19:15:00',
    closedAt: '2026-10-29T22:40:00',
    volumeL: 3120,
    trigger: ['turbidity', 'tds'],
    treatment: 'Coagulation + sand filter',
    passes: 2,
    status: 'released',
    before: { ph: 8.1, turbidity: 41.0, tds: 2250, temp: 32.0 },
    after: { ph: 7.7, turbidity: 6.8, tds: 1950, temp: 30.1 },
    operator: 'R. Menon',
    stages: [
      {
        at: '19:15',
        label: 'Diverted',
        detail: 'Turbidity 41 NTU above 10 NTU limit',
      },
      {
        at: '19:40',
        label: 'Treatment pass 1',
        detail: 'Coagulation + sand filter',
      },
      {
        at: '20:44',
        label: 'Retest failed',
        detail: 'Turbidity 13.2 NTU — re-treating',
      },
      {
        at: '21:10',
        label: 'Treatment pass 2',
        detail: 'Coagulation + sand filter',
      },
      {
        at: '22:28',
        label: 'Retest passed',
        detail: 'All parameters within limits',
      },
      { at: '22:40', label: 'Released', detail: 'Approved by R. Menon' },
    ],
  },
  {
    id: 'B-2610-29A',
    startedAt: '2026-10-29T06:02:00',
    closedAt: '2026-10-29T07:18:00',
    volumeL: 960,
    trigger: ['ph'],
    treatment: 'Neutralisation (NaOH dosing)',
    passes: 1,
    status: 'released',
    before: { ph: 10.2, turbidity: 3.8, tds: 1180, temp: 28.4 },
    after: { ph: 8.3, turbidity: 3.5, tds: 1210, temp: 28.1 },
    operator: 'Auto',
    stages: [
      { at: '06:02', label: 'Diverted', detail: 'pH 10.2 above 9.0 limit' },
      {
        at: '06:18',
        label: 'Treatment started',
        detail: 'Neutralisation (acid dosing)',
      },
      {
        at: '07:09',
        label: 'Retest passed',
        detail: 'All parameters within limits',
      },
      {
        at: '07:18',
        label: 'Released',
        detail: 'Discharged via treated-water line',
      },
    ],
  },
  {
    id: 'B-2610-28A',
    startedAt: '2026-10-28T13:36:00',
    closedAt: '2026-10-28T18:55:00',
    volumeL: 2040,
    trigger: ['tds', 'temp'],
    treatment: 'Activated carbon column',
    passes: 3,
    status: 'retreating',
    before: { ph: 6.8, turbidity: 7.7, tds: 3010, temp: 44.0 },
    after: { ph: 6.9, turbidity: 2.9, tds: 2180, temp: 31.5 },
    operator: 'S. Iyer',
    stages: [
      {
        at: '13:36',
        label: 'Diverted',
        detail: 'TDS 3,010 mg/L and 44 °C above limits',
      },
      { at: '14:10', label: 'Treatment pass 1', detail: 'Cooling + settling' },
      {
        at: '15:30',
        label: 'Treatment pass 2',
        detail: 'Activated carbon column',
      },
      {
        at: '17:05',
        label: 'Held + alert',
        detail: 'TDS 2,180 mg/L marginally above limit',
      },
      {
        at: '18:55',
        label: 'Re-treatment ordered',
        detail: 'S. Iyer queued pass 3',
      },
    ],
  },
  {
    id: 'B-2610-27A',
    startedAt: '2026-10-27T10:44:00',
    closedAt: '2026-10-27T11:52:00',
    volumeL: 1450,
    trigger: ['turbidity'],
    treatment: 'Coagulation + sand filter',
    passes: 1,
    status: 'released',
    before: { ph: 7.4, turbidity: 18.6, tds: 1520, temp: 30.0 },
    after: { ph: 7.3, turbidity: 4.4, tds: 1490, temp: 29.6 },
    operator: 'Auto',
    stages: [
      {
        at: '10:44',
        label: 'Diverted',
        detail: 'Turbidity 18.6 NTU above 10 NTU limit',
      },
      {
        at: '11:02',
        label: 'Treatment started',
        detail: 'Coagulation + sand filter',
      },
      {
        at: '11:45',
        label: 'Retest passed',
        detail: 'All parameters within limits',
      },
      {
        at: '11:52',
        label: 'Released',
        detail: 'Discharged via treated-water line',
      },
    ],
  },
]

export interface Alert {
  id: string
  at: string
  level: 'critical' | 'warning' | 'info'
  title: string
  detail: string
}

export const SEED_ALERTS: Alert[] = [
  {
    id: 'seed-1',
    at: '14:36',
    level: 'info',
    title: 'Treatment started · B-2610-31A',
    detail: 'Pump P1 transferring holding tank to neutralisation unit.',
  },
  {
    id: 'seed-2',
    at: '14:12',
    level: 'warning',
    title: 'Diverted to holding tank',
    detail: 'pH 4.1 below 5.5 limit on Effluent Line A.',
  },
  {
    id: 'seed-3',
    at: '01:05',
    level: 'critical',
    title: 'Batch B-2610-30C held',
    detail:
      'TDS 2,320 mg/L after 2 treatment passes. Operator action required.',
  },
]
