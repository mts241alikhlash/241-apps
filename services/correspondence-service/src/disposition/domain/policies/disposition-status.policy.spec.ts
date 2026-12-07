import { BadRequestException } from '@nestjs/common'
import {
  parseDispositionDueDate,
  resolveDispositionCompletedAt,
} from './disposition-status.policy.js'

describe('disposition-status.policy', () => {
  it('parses valid due dates and rejects invalid ones with 400', () => {
    expect(parseDispositionDueDate('2026-12-15')).toEqual(
      new Date('2026-12-15T00:00:00.000Z'),
    )
    expect(() => parseDispositionDueDate('not-a-date')).toThrow(
      BadRequestException,
    )
  })

  it('sets completedAt when transitioning to DONE, resets to null when reopened, and leaves untouched when status is omitted', () => {
    const previous = new Date('2026-12-07T08:00:00.000Z')

    expect(
      resolveDispositionCompletedAt('PENDING', null, undefined),
    ).toBeUndefined()
    expect(
      resolveDispositionCompletedAt('DONE', previous, undefined),
    ).toBeUndefined()

    const doneFromPending = resolveDispositionCompletedAt(
      'PENDING',
      null,
      'DONE',
    )
    expect(doneFromPending).toBeInstanceOf(Date)

    const doneFromInProgress = resolveDispositionCompletedAt(
      'IN_PROGRESS',
      null,
      'DONE',
    )
    expect(doneFromInProgress).toBeInstanceOf(Date)

    expect(resolveDispositionCompletedAt('DONE', previous, 'DONE')).toEqual(
      previous,
    )
    expect(
      resolveDispositionCompletedAt('DONE', previous, 'IN_PROGRESS'),
    ).toBeNull()
    expect(
      resolveDispositionCompletedAt('DONE', previous, 'PENDING'),
    ).toBeNull()
    expect(
      resolveDispositionCompletedAt('IN_PROGRESS', null, 'PENDING'),
    ).toBeNull()
  })
})
