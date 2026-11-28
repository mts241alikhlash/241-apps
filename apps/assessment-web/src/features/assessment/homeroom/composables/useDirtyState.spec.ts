import { describe, expect, it } from 'vitest'
import { useDirtyState } from './useDirtyState'

describe('useDirtyState', () => {
  it('is clean until the draft changes', () => {
    const { draft, isDirty } = useDirtyState({ sickDays: 1 })
    expect(isDirty.value).toBe(false)
    draft.value.sickDays = 2
    expect(isDirty.value).toBe(true)
  })

  it('is clean again after a reset to the saved value', () => {
    const { draft, isDirty, reset } = useDirtyState({ sickDays: 1 })
    draft.value.sickDays = 2
    reset({ sickDays: 2 })
    expect(isDirty.value).toBe(false)
  })
})
