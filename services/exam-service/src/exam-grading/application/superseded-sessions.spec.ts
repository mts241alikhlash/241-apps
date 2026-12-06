import { withoutSupersededSessions } from './superseded-sessions.js'

const session = (id: string, studentId: string, scheduleId: string) => ({
  id,
  studentId,
  scheduleId,
})

describe('withoutSupersededSessions', () => {
  it('drops the original session of a student who sat the makeup', () => {
    const kept = withoutSupersededSessions(
      [
        session('orig-a', 'a', 'reg'),
        session('orig-b', 'b', 'reg'),
        session('mk-a', 'a', 'mk1'),
      ],
      'reg',
    )

    expect(kept.map((s) => s.id)).toEqual(['orig-b', 'mk-a'])
  })

  it('keeps every session of a makeup schedule read on its own', () => {
    const sessions = [session('mk-a', 'a', 'mk1')]

    expect(withoutSupersededSessions(sessions, 'mk1')).toEqual(sessions)
  })
})
