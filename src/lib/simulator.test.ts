import { describe, expect, it } from 'vitest'
import { PARAM_BY_KEY } from './fixtures'
import { initialPlantState, plantReducer, type PlantState } from './simulator'
import { breachedParams, paramStatus } from './water'

const calm = [0, 0, 0, 0, 0.9]
const run = (state: PlantState, ticks: number, noise = calm) => {
  for (let i = 0; i < ticks; i++)
    state = plantReducer(state, { type: 'tick', noise, now: '12:00:00' })
  return state
}

describe('limits', () => {
  it('flags values outside min/max as breaches', () => {
    expect(paramStatus(PARAM_BY_KEY.ph, 4.2)).toBe('breach')
    expect(paramStatus(PARAM_BY_KEY.ph, 7)).toBe('ok')
    expect(paramStatus(PARAM_BY_KEY.tds, 2300)).toBe('breach')
    expect(
      breachedParams({ ph: 7, turbidity: 3, tds: 1000, temp: 45 }),
    ).toEqual(['temp'])
  })
})

describe('plant control loop', () => {
  it('diverts to the holding tank during an excursion and resumes afterwards', () => {
    let s = plantReducer(initialPlantState(), { type: 'inject' })
    s = run(s, 4)
    expect(s.valve).toBe('holding')
    expect(s.pendingBatch).toBeDefined()
    s = run(s, 30)
    expect(s.valve).toBe('discharge')
  })

  it('treats, retests and releases a passing batch', () => {
    let s = run(initialPlantState(), 60)
    expect(s.holdingL).toBe(0)
    expect(s.alerts[0].title).toMatch(
      /passed retest|Discharge resumed|Treatment/,
    )
    expect(['released', 'idle']).toContain(s.phase)
  })

  it('holds a failing batch until an operator re-treats it', () => {
    let s = run(initialPlantState(), 40, [0, 0, 0, 0, 0])
    expect(s.phase).toBe('held')
    expect(s.alerts[0].level).toBe('critical')
    s = plantReducer(s, { type: 'retreat', now: '12:01:00' })
    expect(s.phase).toBe('treating')
    expect(s.treatedL).toBe(0)
  })
})
