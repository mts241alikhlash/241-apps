import { Controller, Get, UseGuards } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { SkipThrottle } from '@nestjs/throttler'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '../../../user/guards/provisioning-token.guard.js'
import { ISchoolUnitAddressRepository } from '../../domain/repositories/school-unit-address.repository.js'
import { ISchoolUnitRepository } from '../../domain/repositories/school-unit.repository.js'
import { SchoolUnitProfileResponseDto } from './dto/response/school-unit-profile-response.dto.js'

@ApiTags('School Unit')
@Public()
@SkipThrottle({ default: true, auth: true })
@UseGuards(ProvisioningTokenGuard)
@Controller('school-units')
export class SchoolUnitProfileController {
  constructor(
    private readonly schoolUnitRepository: ISchoolUnitRepository,
    private readonly addressRepository: ISchoolUnitAddressRepository,
  ) {}

  @Get('profile')
  @ApiOperation({ summary: "Resolve the school unit's own profile" })
  @ApiResponse({ status: 200, type: SchoolUnitProfileResponseDto })
  async profile(): Promise<SchoolUnitProfileResponseDto | null> {
    const schoolUnit = await this.schoolUnitRepository.findFirst()
    if (!schoolUnit) return null
    const address = await this.addressRepository.findBySchoolUnitId(
      schoolUnit.id,
    )
    return {
      name: schoolUnit.name,
      email: schoolUnit.email ?? null,
      phone: schoolUnit.phone ?? null,
      nsm: schoolUnit.nsm ?? null,
      npsn: schoolUnit.npsn ?? null,
      address: address
        ? `${address.street} RT ${address.rt} RW ${address.rw}, ${address.village}, ${address.district}, ${address.city}, ${address.province} ${address.postalCode}`
        : null,
    }
  }
}
