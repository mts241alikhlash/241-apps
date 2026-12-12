import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { PushRdmUseCase } from '../../application/use-cases/push-rdm.use-case.js'
import { PushRdmDto } from './dto/request/push-rdm.dto.js'
import { RdmPushResponseDto } from './dto/response/rdm-push-response.dto.js'

@ApiTags('RDM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessment-items/rdm/push')
export class RdmPushController {
  constructor(private readonly pushRdm: PushRdmUseCase) {}

  @Post(':teachingAssignmentId')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('assessment-items.rdm')
  @ApiOperation({
    summary:
      "Push a class-subject's scores sent to the homeroom teacher into RDM",
  })
  @ApiResponse({ status: 200, type: RdmPushResponseDto })
  @ApiResponse({
    status: 409,
    description:
      'Already sent in RDM without confirmResend, or another push runs',
  })
  async push(
    @CurrentUser() user: AuthenticatedUser,
    @Param('teachingAssignmentId', ParseUUIDPipe) teachingAssignmentId: string,
    @Body() dto: PushRdmDto,
  ): Promise<RdmPushResponseDto> {
    return RdmPushResponseDto.fromDomain(
      await this.pushRdm.execute({
        userId: user.id,
        teachingAssignmentId,
        confirmResend: dto.confirmResend ?? false,
        actingAs: 'teacher',
      }),
    )
  }
}
