import { describe, expect, it } from 'vitest'
import { financeClient, identityClient } from './clients'

describe('shared service clients', () => {
  it('exposes typed HTTP methods for finance and identity clients', () => {
    expect(typeof financeClient.GET).toBe('function')
    expect(typeof financeClient.POST).toBe('function')
    expect(typeof identityClient.GET).toBe('function')
    expect(typeof identityClient.POST).toBe('function')
  })
})
