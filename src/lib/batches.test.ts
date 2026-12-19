import { describe, expect, it } from 'vitest'
import {
  fetchBatchesList,
  fetchBatchById,
  fetchMatchingBatches,
  filterAndPaginateFixtures,
} from './batches.service'
import {
  devices,
  limits,
  readings,
  batches,
  batchStages,
  alerts,
} from '../../db/schema'

describe('database schema definitions', () => {
  it('defines all required milestone tables and columns', () => {
    expect(devices).toBeDefined()
    expect(limits).toBeDefined()
    expect(readings).toBeDefined()
    expect(batches).toBeDefined()
    expect(batchStages).toBeDefined()
    expect(alerts).toBeDefined()

    expect(devices.id).toBeDefined()
    expect(devices.controller).toBeDefined()
    expect(devices.holdingCapacityL).toBeDefined()

    expect(limits.paramKey).toBeDefined()
    expect(limits.max).toBeDefined()

    expect(readings.ph).toBeDefined()
    expect(readings.valveState).toBeDefined()

    expect(batches.id).toBeDefined()
    expect(batches.volumeL).toBeDefined()
    expect(batches.status).toBeDefined()

    expect(batchStages.batchId).toBeDefined()
    expect(batchStages.stageOrder).toBeDefined()

    expect(alerts.level).toBeDefined()
  })
})

describe('batches data and filtering service', () => {
  it('lists batches with KPIs and default pagination', async () => {
    const res = await fetchBatchesList({ status: 'all', page: 1, pageSize: 4 })
    expect(res).toBeDefined()
    expect(res.batches.length).toBeLessThanOrEqual(4)
    expect(res.totalCount).toBeGreaterThan(0)
    expect(res.page).toBe(1)
    expect(res.kpis.totalBatches).toBeGreaterThan(0)
    expect(res.kpis.totalVolumeL).toBeGreaterThan(0)
    expect(res.kpis.firstPassPct).toBeGreaterThanOrEqual(0)
    expect(res.selectedBatch).toBeDefined()
  })

  it('filters batches by status', async () => {
    const res = await fetchBatchesList({
      status: 'on-hold',
      page: 1,
      pageSize: 10,
    })
    expect(res.batches.every((b) => b.status === 'on-hold')).toBe(true)
    expect(res.totalCount).toBe(res.kpis.openHolds)
  })

  it('filters batches by open status (treating and retreating)', async () => {
    const res = await fetchBatchesList({
      status: 'open',
      page: 1,
      pageSize: 10,
    })
    expect(
      res.batches.every(
        (b) => b.status === 'treating' || b.status === 'retreating',
      ),
    ).toBe(true)
  })

  it('filters batches by query', async () => {
    const res = await fetchBatchesList({
      status: 'all',
      query: 'B-2610-31A',
      page: 1,
      pageSize: 10,
    })
    expect(res.batches.length).toBe(1)
    expect(res.batches[0].id).toBe('B-2610-31A')
  })

  it('fetches single batch by id', async () => {
    const batch = await fetchBatchById('B-2610-30C')
    expect(batch).toBeDefined()
    expect(batch?.id).toBe('B-2610-30C')
    expect(batch?.status).toBe('on-hold')
    expect(batch?.stages.length).toBeGreaterThan(0)
  })

  it('exports matching batches across pages', async () => {
    const rows = await fetchMatchingBatches('released')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((b) => b.status === 'released')).toBe(true)
  })

  it('handles in-memory fixture fallback pagination correctly', () => {
    const res = filterAndPaginateFixtures('all', '', 2, 3)
    expect(res.batches.length).toBe(3)
    expect(res.page).toBe(2)
    expect(res.pageSize).toBe(3)
    expect(res.totalPages).toBeGreaterThanOrEqual(2)
  })
})
