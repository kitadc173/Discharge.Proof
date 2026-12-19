import { db } from './index.js'
import {
  devices,
  limits,
  batches,
  batchStages,
  alerts,
  readings,
} from './schema.js'
import {
  PARAMS,
  PLANT,
  BASELINE,
  BATCHES,
  SEED_ALERTS,
} from '../src/lib/fixtures.js'
import { eq } from 'drizzle-orm'

export async function seedDatabase(database = db) {
  // Check if already seeded
  try {
    const existing = await database
      .select()
      .from(devices)
      .where(eq(devices.id, 'esp32-line-a'))
    if (existing.length > 0) {
      return { seeded: false, reason: 'already seeded' }
    }
  } catch (err) {
    // If query fails (e.g. table not created yet), rethrow so caller handles it
    throw err
  }

  // 1. Insert device
  await database
    .insert(devices)
    .values({
      id: 'esp32-line-a',
      name: PLANT.name,
      site: PLANT.site,
      controller: PLANT.controller,
      holdingCapacityL: PLANT.holdingCapacityL,
      treatedCapacityL: PLANT.treatedCapacityL,
      sampleIntervalS: PLANT.sampleIntervalS,
      status: 'online',
      lastSeenAt: new Date(),
    })
    .onConflictDoNothing()

  // 2. Insert limits
  await database.insert(limits).values(
    PARAMS.map((p) => ({
      deviceId: 'esp32-line-a',
      paramKey: p.key,
      label: p.label,
      unit: p.unit,
      min: p.min ?? null,
      max: p.max,
      decimals: p.decimals,
      scaleMin: p.scale[0],
      scaleMax: p.scale[1],
      sensor: p.sensor,
    })),
  )

  // 3. Insert batches and batch stages
  for (const b of BATCHES) {
    await database
      .insert(batches)
      .values({
        id: b.id,
        deviceId: 'esp32-line-a',
        startedAt: new Date(`${b.startedAt}Z`),
        closedAt: b.closedAt ? new Date(`${b.closedAt}Z`) : null,
        volumeL: b.volumeL,
        trigger: b.trigger,
        treatment: b.treatment,
        passes: b.passes,
        status: b.status,
        beforePh: b.before.ph,
        beforeTurbidity: b.before.turbidity,
        beforeTds: b.before.tds,
        beforeTemp: b.before.temp,
        afterPh: b.after ? b.after.ph : null,
        afterTurbidity: b.after ? b.after.turbidity : null,
        afterTds: b.after ? b.after.tds : null,
        afterTemp: b.after ? b.after.temp : null,
        operator: b.operator,
      })
      .onConflictDoNothing()

    if (b.stages.length > 0) {
      await database.insert(batchStages).values(
        b.stages.map((s, idx) => ({
          batchId: b.id,
          stageOrder: idx,
          atTime: s.at,
          label: s.label,
          detail: s.detail,
        })),
      )
    }
  }

  // 4. Insert seed alerts
  await database
    .insert(alerts)
    .values(
      SEED_ALERTS.map((a) => ({
        id: a.id,
        deviceId: 'esp32-line-a',
        atTime: a.at,
        level: a.level,
        title: a.title,
        detail: a.detail,
      })),
    )
    .onConflictDoNothing()

  // 5. Insert initial reading
  await database.insert(readings).values({
    deviceId: 'esp32-line-a',
    ph: BASELINE.ph,
    turbidity: BASELINE.turbidity,
    tds: BASELINE.tds,
    temp: BASELINE.temp,
    valveState: 'discharge',
    pumpState: 'idle',
    holdingLevelPct: 0,
    treatedLevelPct: 0,
  })

  return { seeded: true }
}
