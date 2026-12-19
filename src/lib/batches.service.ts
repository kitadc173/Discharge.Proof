import { desc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db/index.js'
import {
  batches as batchesTable,
  batchStages as batchStagesTable,
} from '../../db/schema.js'
import { seedDatabase } from '../../db/seed.js'
import {
  BATCHES,
  type Batch,
  type BatchStatus,
  type ParamKey,
} from './fixtures.js'

export interface BatchesResponse {
  batches: Batch[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  selectedBatch: Batch | null
  kpis: {
    totalBatches: number
    totalVolumeL: number
    firstPassPct: number
    closedCount: number
    firstPassCount: number
    openHolds: number
  }
}

export interface ListBatchesOptions {
  status?: 'all' | 'open' | 'released' | 'on-hold' | 'treating' | 'retreating'
  query?: string
  page?: number
  pageSize?: number
  selectedBatchId?: string
}

function formatIso(d: Date | null | undefined): string | undefined {
  if (!d) return undefined
  return d.toISOString().slice(0, 19)
}

function mapRowToBatch(
  row: typeof batchesTable.$inferSelect,
  stages: Array<{ atTime: string; label: string; detail: string }>,
): Batch {
  return {
    id: row.id,
    startedAt: formatIso(row.startedAt) ?? '',
    closedAt: formatIso(row.closedAt),
    volumeL: row.volumeL,
    trigger: row.trigger as ParamKey[],
    treatment: row.treatment,
    passes: row.passes,
    status: row.status as BatchStatus,
    before: {
      ph: row.beforePh,
      turbidity: row.beforeTurbidity,
      tds: row.beforeTds,
      temp: row.beforeTemp,
    },
    after:
      row.afterPh !== null &&
      row.afterTurbidity !== null &&
      row.afterTds !== null &&
      row.afterTemp !== null
        ? {
            ph: row.afterPh,
            turbidity: row.afterTurbidity,
            tds: row.afterTds,
            temp: row.afterTemp,
          }
        : undefined,
    operator: row.operator,
    stages: stages.map((s) => ({
      at: s.atTime,
      label: s.label,
      detail: s.detail,
    })),
  }
}

export function filterAndPaginateFixtures(
  status = 'all',
  query = '',
  page = 1,
  pageSize = 10,
  selectedBatchId?: string,
): BatchesResponse {
  const q = query.trim().toLowerCase()
  const all = BATCHES

  const closed = all.filter((b) => b.closedAt)
  const firstPass = closed.filter(
    (b) => b.status === 'released' && b.passes === 1,
  ).length
  const kpis = {
    totalBatches: all.length,
    totalVolumeL: all.reduce((sum, b) => sum + b.volumeL, 0),
    firstPassPct:
      closed.length > 0 ? Math.round((firstPass / closed.length) * 100) : 0,
    closedCount: closed.length,
    firstPassCount: firstPass,
    openHolds: all.filter((b) => b.status === 'on-hold').length,
  }

  const filtered = all
    .filter((b) =>
      status === 'all'
        ? true
        : status === 'open'
          ? b.status === 'treating' || b.status === 'retreating'
          : b.status === status,
    )
    .filter((b) =>
      q
        ? b.id.toLowerCase().includes(q) ||
          b.treatment.toLowerCase().includes(q)
        : true,
    )

  const totalCount = filtered.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const offset = (safePage - 1) * pageSize
  const paged = filtered.slice(offset, offset + pageSize)

  const selected =
    (selectedBatchId ? all.find((b) => b.id === selectedBatchId) : null) ??
    paged[0] ??
    all[0] ??
    null

  return {
    batches: paged,
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
    selectedBatch: selected,
    kpis,
  }
}

export async function fetchBatchesList(
  options: ListBatchesOptions = {},
): Promise<BatchesResponse> {
  const status = options.status ?? 'all'
  const query = options.query ?? ''
  const page = options.page ?? 1
  const pageSize = options.pageSize ?? 10
  const selectedBatchId = options.selectedBatchId

  try {
    // Ensure seed data exists
    await seedDatabase(db).catch(() => {})

    // Fetch all batches to compute KPIs and match filters
    const allRows = await db
      .select()
      .from(batchesTable)
      .orderBy(desc(batchesTable.startedAt))

    if (allRows.length === 0) {
      return filterAndPaginateFixtures(
        status,
        query,
        page,
        pageSize,
        selectedBatchId,
      )
    }

    // Compute KPIs
    const closedRows = allRows.filter((r) => r.closedAt !== null)
    const firstPassCount = closedRows.filter(
      (r) => r.status === 'released' && r.passes === 1,
    ).length
    const kpis = {
      totalBatches: allRows.length,
      totalVolumeL: allRows.reduce((sum, r) => sum + r.volumeL, 0),
      firstPassPct:
        closedRows.length > 0
          ? Math.round((firstPassCount / closedRows.length) * 100)
          : 0,
      closedCount: closedRows.length,
      firstPassCount,
      openHolds: allRows.filter((r) => r.status === 'on-hold').length,
    }

    // Filter rows
    const q = query.trim().toLowerCase()
    const filteredRows = allRows.filter((r) => {
      const matchesStatus =
        status === 'all'
          ? true
          : status === 'open'
            ? r.status === 'treating' || r.status === 'retreating'
            : r.status === status
      const matchesQuery = q
        ? r.id.toLowerCase().includes(q) ||
          r.treatment.toLowerCase().includes(q)
        : true
      return matchesStatus && matchesQuery
    })

    const totalCount = filteredRows.length
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
    const safePage = Math.min(Math.max(1, page), totalPages)
    const offset = (safePage - 1) * pageSize
    const pagedRows = filteredRows.slice(offset, offset + pageSize)

    // Fetch stages for the displayed batch IDs and selected batch ID
    const neededIds = new Set<string>(pagedRows.map((r) => r.id))
    if (selectedBatchId) neededIds.add(selectedBatchId)

    const stageRows =
      neededIds.size > 0
        ? await db
            .select()
            .from(batchStagesTable)
            .where(inArray(batchStagesTable.batchId, Array.from(neededIds)))
            .orderBy(batchStagesTable.stageOrder)
        : []

    const stagesByBatch = new Map<
      string,
      Array<{ atTime: string; label: string; detail: string }>
    >()
    for (const s of stageRows) {
      const list = stagesByBatch.get(s.batchId) ?? []
      list.push({ atTime: s.atTime, label: s.label, detail: s.detail })
      stagesByBatch.set(s.batchId, list)
    }

    const pagedBatches = pagedRows.map((r) =>
      mapRowToBatch(r, stagesByBatch.get(r.id) ?? []),
    )

    let selected: Batch | null = null
    if (selectedBatchId) {
      const selRow = allRows.find((r) => r.id === selectedBatchId)
      if (selRow) {
        selected = mapRowToBatch(selRow, stagesByBatch.get(selRow.id) ?? [])
      }
    }
    if (!selected) {
      selected =
        pagedBatches[0] ??
        (allRows[0]
          ? mapRowToBatch(allRows[0], stagesByBatch.get(allRows[0].id) ?? [])
          : null)
    }

    return {
      batches: pagedBatches,
      totalCount,
      page: safePage,
      pageSize,
      totalPages,
      selectedBatch: selected,
      kpis,
    }
  } catch (err) {
    // Fallback if database is not reachable yet
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Database query failed; falling back to fixtures:', err)
    }
    return filterAndPaginateFixtures(
      status,
      query,
      page,
      pageSize,
      selectedBatchId,
    )
  }
}

export async function fetchBatchById(id: string): Promise<Batch | null> {
  try {
    const rows = await db
      .select()
      .from(batchesTable)
      .where(eq(batchesTable.id, id))
      .limit(1)
    if (rows.length === 0) {
      return BATCHES.find((b) => b.id === id) ?? null
    }
    const stages = await db
      .select()
      .from(batchStagesTable)
      .where(eq(batchStagesTable.batchId, id))
      .orderBy(batchStagesTable.stageOrder)

    return mapRowToBatch(rows[0], stages)
  } catch {
    return BATCHES.find((b) => b.id === id) ?? null
  }
}

export async function fetchMatchingBatches(
  status = 'all',
  query = '',
): Promise<Batch[]> {
  try {
    const allRows = await db
      .select()
      .from(batchesTable)
      .orderBy(desc(batchesTable.startedAt))
    if (allRows.length === 0) {
      return BATCHES.filter((b) =>
        status === 'all'
          ? true
          : status === 'open'
            ? b.status === 'treating' || b.status === 'retreating'
            : b.status === status,
      ).filter((b) =>
        query ? b.id.toLowerCase().includes(query.toLowerCase()) : true,
      )
    }

    const q = query.trim().toLowerCase()
    const filtered = allRows.filter((r) => {
      const matchesStatus =
        status === 'all'
          ? true
          : status === 'open'
            ? r.status === 'treating' || r.status === 'retreating'
            : r.status === status
      const matchesQuery = q
        ? r.id.toLowerCase().includes(q) ||
          r.treatment.toLowerCase().includes(q)
        : true
      return matchesStatus && matchesQuery
    })

    const batchIds = filtered.map((r) => r.id)
    const stageRows =
      batchIds.length > 0
        ? await db
            .select()
            .from(batchStagesTable)
            .where(inArray(batchStagesTable.batchId, batchIds))
            .orderBy(batchStagesTable.stageOrder)
        : []

    const stagesByBatch = new Map<
      string,
      Array<{ atTime: string; label: string; detail: string }>
    >()
    for (const s of stageRows) {
      const list = stagesByBatch.get(s.batchId) ?? []
      list.push({ atTime: s.atTime, label: s.label, detail: s.detail })
      stagesByBatch.set(s.batchId, list)
    }

    return filtered.map((r) => mapRowToBatch(r, stagesByBatch.get(r.id) ?? []))
  } catch {
    return BATCHES.filter((b) =>
      status === 'all'
        ? true
        : status === 'open'
          ? b.status === 'treating' || b.status === 'retreating'
          : b.status === status,
    ).filter((b) =>
      query ? b.id.toLowerCase().includes(query.toLowerCase()) : true,
    )
  }
}
