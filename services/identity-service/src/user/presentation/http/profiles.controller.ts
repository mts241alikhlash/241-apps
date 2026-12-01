import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'
import { SkipThrottle } from '@nestjs/throttler'
import { Public } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '../../guards/provisioning-token.guard.js'
import { BatchProfileLookupDto } from './dto/request/batch-profile-lookup.dto.js'
import { RoleUserIdsResponseDto } from './dto/response/role-user-ids-response.dto.js'
import { BatchProfileLookupResponseDto } from './dto/response/profile-summary-response.dto.js'
import { IUserRepository } from '../../domain/repositories/user.repository.js'
import { GetProfilesByIdsUseCase } from '../../application/use-cases/get-profiles-by-ids/get-profiles-by-ids.use-case.js'

@ApiTags('Profiles')
@Public()
@SkipThrottle({ default: true, auth: true })
@UseGuards(ProvisioningTokenGuard)
@Controller('profiles')
export class ProfilesController {
  constructor(
    private readonly getProfilesByIdsUseCase: GetProfilesByIdsUseCase,
    private readonly userRepository: IUserRepository,
  ) {}

  @Get('by-role/:roleCode')
  @ApiOperation({ summary: 'User ids of the active accounts holding a role' })
  @ApiResponse({ status: 200, type: RoleUserIdsResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async byRole(
    @Param('roleCode') roleCode: string,
  ): Promise<RoleUserIdsResponseDto> {
    return { data: await this.userRepository.findUserIdsByRole(roleCode) }
  }

  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resolve the profile behind a batch of user ids',
  })
  @ApiResponse({ status: 200, type: BatchProfileLookupResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Missing or invalid provisioning token',
  })
  async batch(
    @Body() dto: BatchProfileLookupDto,
  ): Promise<BatchProfileLookupResponseDto> {
    const data = await this.getProfilesByIdsUseCase.execute(dto.userIds)
    return { data }
  }
}
