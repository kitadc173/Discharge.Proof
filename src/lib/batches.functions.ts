import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  fetchBatchesList,
  fetchBatchById,
  fetchMatchingBatches,
  type BatchesResponse,
} from './batches.service.js'
import type { Batch } from './fixtures.js'

export type { BatchesResponse }

const listBatchesInput = z.object({
  status: z
    .enum(['all', 'open', 'released', 'on-hold', 'treating', 'retreating'])
    .optional()
    .default('all'),
  query: z.string().optional().default(''),
  page: z.number().int().min(1).optional().default(1),
  pageSize: z.number().int().min(1).max(100).optional().default(10),
  selectedBatchId: z.string().optional(),
})

const getBatchInput = z.object({
  id: z.string().min(1),
})

const exportBatchesInput = z.object({
  status: z
    .enum(['all', 'open', 'released', 'on-hold', 'treating', 'retreating'])
    .optional()
    .default('all'),
  query: z.string().optional().default(''),
})

export const listBatches = createServerFn({ method: 'GET' })
  .validator(listBatchesInput)
  .handler(async ({ data }): Promise<BatchesResponse> => {
    return await fetchBatchesList(data)
  })

export const getBatch = createServerFn({ method: 'GET' })
  .validator(getBatchInput)
  .handler(async ({ data }): Promise<Batch | null> => {
    return await fetchBatchById(data.id)
  })

export const exportAllMatchingBatches = createServerFn({ method: 'GET' })
  .validator(exportBatchesInput)
  .handler(async ({ data }): Promise<Batch[]> => {
    return await fetchMatchingBatches(data.status, data.query)
  })
