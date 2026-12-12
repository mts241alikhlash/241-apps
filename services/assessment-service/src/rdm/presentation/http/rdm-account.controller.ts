import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { GetRdmAccountUseCase } from '../../application/use-cases/get-rdm-account.use-case.js'
import { SaveRdmAccountUseCase } from '../../application/use-cases/save-rdm-account.use-case.js'
import { SaveRdmAccountDto } from './dto/request/save-rdm-account.dto.js'
import { RdmAccountResponseDto } from './dto/response/rdm-account-response.dto.js'

@ApiTags('RDM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessment-items/rdm/account')
export class RdmAccountController {
  constructor(
    private readonly getRdmAccount: GetRdmAccountUseCase,
    private readonly saveRdmAccount: SaveRdmAccountUseCase,
  ) {}

  @Get()
  @RequirePermissions('assessment-items.rdm')
  @ApiOperation({ summary: "Get the caller's RDM account status" })
  @ApiResponse({ status: 200, type: RdmAccountResponseDto })
  async get(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RdmAccountResponseDto> {
    return RdmAccountResponseDto.fromDomain(
      await this.getRdmAccount.execute(user.id),
    )
  }

  @Put()
  @RequirePermissions('assessment-items.rdm')
  @ApiOperation({
    summary: "Save the caller's RDM account after a test login",
  })
  @ApiResponse({ status: 200, type: RdmAccountResponseDto })
  async save(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveRdmAccountDto,
  ): Promise<RdmAccountResponseDto> {
    return RdmAccountResponseDto.fromDomain(
      await this.saveRdmAccount.execute({
        userId: user.id,
        username: dto.username,
        password: dto.password,
      }),
    )
  }
}
