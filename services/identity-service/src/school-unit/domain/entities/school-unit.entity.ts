import { SchoolUnitStatus } from '@mts241alikhlash/nest-core/domain'
import {
  AddressEntity,
  NamedRef,
} from '../../../shared/domain/entities/index.js'
export interface SchoolUnitEntity {
  id: string
  typeId?: string | null
  name: string
  surname?: string
  nsm?: string
  npsn?: string
  status?: `${SchoolUnitStatus}`
  npwp?: string
  phone?: string
  email?: string
  website?: string
  isActive?: boolean
  deletedAt?: Date | null
}

export interface SchoolUnitWithDetails extends SchoolUnitEntity {
  type?: NamedRef | null
  addresses?: AddressEntity[]
  socialMedias?: {
    id: string
    socialMediaId: string
    username: string | null
    deletedAt?: Date | null
    socialMedia?: NamedRef & {
      baseUrl?: string
      deletedAt?: Date | null
    }
  }[]
}
