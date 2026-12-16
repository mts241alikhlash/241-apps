import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import type { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'
import { resolveSigners } from './resolve-signers.js'

function build(options: { principals?: string[]; supervisor?: string | null }) {
  return {
    academic: {
      findHomeroomSupervisor: vi
        .fn()
        .mockResolvedValue(
          options.supervisor === null
            ? null
            : { userId: options.supervisor ?? 'wali' },
        ),
    } as unknown as IAcademicLookupPort,
    profiles: {
      findUserIdsByRole: vi
        .fn()
        .mockResolvedValue(options.principals ?? ['kepala']),
      findByUserIds: vi.fn((ids: string[]) =>
        Promise.resolve(ids.map((id) => ({ userId: id, name: `Nama ${id}` }))),
      ),
    } as unknown as IProfileLookupPort,
    employees: {
      findNumbers: vi.fn((id: string) =>
        Promise.resolve(
          id === 'kepala'
            ? { nip: '1970', nuptk: '55' }
            : { nip: null, nuptk: '77' },
        ),
      ),
    } as unknown as IEmployeeIdentityReadPort,
  }
}

describe('resolveSigners', () => {
  it('signs with the kepala madrasah and the homeroom teacher using NIP only', async () => {
    const { academic, profiles, employees } = build({})

    await expect(
      resolveSigners(academic, profiles, employees, 'c1', 's1'),
    ).resolves.toEqual({
      principal: { name: 'Nama kepala', numberLabel: 'NIP', number: '1970' },
      homeroom: { name: 'Nama wali', numberLabel: 'NIP', number: null },
    })
  })

  it('leaves a signer blank with NIP label when nobody holds the position', async () => {
    const { academic, profiles, employees } = build({
      principals: [],
      supervisor: null,
    })
    const blank = { name: null, numberLabel: 'NIP', number: null }

    await expect(
      resolveSigners(academic, profiles, employees, 'c1', 's1'),
    ).resolves.toEqual({ principal: blank, homeroom: blank })
  })
})
