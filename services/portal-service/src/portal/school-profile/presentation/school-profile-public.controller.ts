import { Controller, Get, Header } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { PortalPublic } from '../../shared/decorators/portal-public.decorator.js'
import { PublicSchoolProfileResponseDto } from '../dto/response/school-profile-response.dto.js'
import { GetPublicSchoolProfileUseCase } from '../use-cases/get-public-school-profile.use-case.js'

@ApiTags('Portal — Public')
@Controller('portal/public/school-profile')
export class SchoolProfilePublicController {
  constructor(
    private readonly getPublicSchoolProfileUseCase: GetPublicSchoolProfileUseCase,
  ) {}

  @Get()
  @PortalPublic()
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  @ApiOperation({
    summary: 'Public school profile editorial content and live snapshots',
  })
  @ApiResponse({ status: 200, type: PublicSchoolProfileResponseDto })
  async get(): Promise<PublicSchoolProfileResponseDto> {
    return PublicSchoolProfileResponseDto.fromDomain(
      await this.getPublicSchoolProfileUseCase.execute(),
    )
  }
}
