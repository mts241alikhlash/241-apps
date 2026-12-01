import { Logger } from '@nestjs/common'
import type { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import type { IProfileLookupPort } from '../../../platform/profile-lookup/profile-lookup.port.js'

const PRINCIPAL_ROLE = 'PRINCIPAL'

export interface Signer {
  name: string | null
  numberLabel: 'NIP' | 'NUPTK'
  number: string | null
}

export interface Signers {
  principal: Signer
  homeroom: Signer
}

const BLANK: Signer = { name: null, numberLabel: 'NUPTK', number: null }

const logger = new Logger('ResolveSigners')

export async function resolveSigners(
  academic: IAcademicLookupPort,
  profiles: IProfileLookupPort,
  employees: IEmployeeIdentityReadPort,
  classroomId: string | null,
  semesterId: string | null,
): Promise<Signers> {
  const signerOf = async (
    findUserId: () => Promise<string | undefined>,
  ): Promise<Signer> => {
    try {
      const userId = await findUserId()
      if (!userId) return BLANK
      const [[profile], numbers] = await Promise.all([
        profiles.findByUserIds([userId]),
        employees.findNumbers(userId),
      ])
      const useNuptk = !numbers.nip
      return {
        name: profile?.name ?? null,
        numberLabel: useNuptk ? 'NUPTK' : 'NIP',
        number: useNuptk ? numbers.nuptk : numbers.nip,
      }
    } catch (error) {
      logger.warn(
        'Rapor signer lookup failed',
        error instanceof Error ? error.stack : undefined,
      )
      return BLANK
    }
  }

  const [principal, homeroom] = await Promise.all([
    signerOf(async () => (await profiles.findUserIdsByRole(PRINCIPAL_ROLE))[0]),
    signerOf(async () =>
      classroomId && semesterId
        ? (await academic.findHomeroomSupervisor(classroomId, semesterId))
            ?.userId
        : undefined,
    ),
  ])
  return { principal, homeroom }
}
