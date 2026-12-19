import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  doublePrecision,
  boolean,
} from 'drizzle-orm/pg-core'

export const devices = pgTable('devices', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  site: text('site').notNull(),
  controller: text('controller').notNull(),
  apiKey: text('api_key'),
  status: text('status').notNull().default('online'),
  holdingCapacityL: integer('holding_capacity_l').notNull().default(5000),
  treatedCapacityL: integer('treated_capacity_l').notNull().default(2000),
  sampleIntervalS: integer('sample_interval_s').notNull().default(2),
  lastSeenAt: timestamp('last_seen_at'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const limits = pgTable('limits', {
  id: serial('id').primaryKey(),
  deviceId: text('device_id').references(() => devices.id),
  paramKey: text('param_key').notNull(),
  label: text('label').notNull(),
  unit: text('unit').notNull().default(''),
  min: doublePrecision('min'),
  max: doublePrecision('max').notNull(),
  decimals: integer('decimals').notNull().default(1),
  scaleMin: doublePrecision('scale_min').notNull(),
  scaleMax: doublePrecision('scale_max').notNull(),
  sensor: text('sensor').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

export const readings = pgTable('readings', {
  id: serial('id').primaryKey(),
  deviceId: text('device_id').references(() => devices.id),
  ph: doublePrecision('ph').notNull(),
  turbidity: doublePrecision('turbidity').notNull(),
  tds: doublePrecision('tds').notNull(),
  temp: doublePrecision('temp').notNull(),
  valveState: text('valve_state').notNull().default('discharge'),
  pumpState: text('pump_state').notNull().default('idle'),
  holdingLevelPct: doublePrecision('holding_level_pct').notNull().default(0),
  treatedLevelPct: doublePrecision('treated_level_pct').notNull().default(0),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
})

export const batches = pgTable('batches', {
  id: text('id').primaryKey(),
  deviceId: text('device_id').references(() => devices.id),
  startedAt: timestamp('started_at').notNull(),
  closedAt: timestamp('closed_at'),
  volumeL: integer('volume_l').notNull(),
  trigger: text('trigger').array().notNull(),
  treatment: text('treatment').notNull(),
  passes: integer('passes').notNull().default(1),
  status: text('status').notNull(),
  beforePh: doublePrecision('before_ph').notNull(),
  beforeTurbidity: doublePrecision('before_turbidity').notNull(),
  beforeTds: doublePrecision('before_tds').notNull(),
  beforeTemp: doublePrecision('before_temp').notNull(),
  afterPh: doublePrecision('after_ph'),
  afterTurbidity: doublePrecision('after_turbidity'),
  afterTds: doublePrecision('after_tds'),
  afterTemp: doublePrecision('after_temp'),
  operator: text('operator').notNull().default('Auto'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const batchStages = pgTable('batch_stages', {
  id: serial('id').primaryKey(),
  batchId: text('batch_id')
    .notNull()
    .references(() => batches.id, { onDelete: 'cascade' }),
  stageOrder: integer('stage_order').notNull().default(0),
  atTime: text('at_time').notNull(),
  label: text('label').notNull(),
  detail: text('detail').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const alerts = pgTable('alerts', {
  id: text('id').primaryKey(),
  deviceId: text('device_id').references(() => devices.id),
  atTime: text('at_time').notNull(),
  level: text('level').notNull(),
  title: text('title').notNull(),
  detail: text('detail').notNull(),
  acknowledged: boolean('acknowledged').default(false),
  createdAt: timestamp('created_at').defaultNow(),
})
