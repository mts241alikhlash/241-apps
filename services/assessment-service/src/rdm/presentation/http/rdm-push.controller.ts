import { RequirePermissions } from '@mts241alikhlash/nest-core/access-control'
import { JwtAuthGuard } from '@mts241alikhlash/nest-core/auth'
import { CurrentUser } from '@mts241alikhlash/nest-core/decorators'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'
import { ListRdmPushStatusUseCase } from '../../application/use-cases/list-rdm-push-status.use-case.js'
import { PushRdmAllUseCase } from '../../application/use-cases/push-rdm-all.use-case.js'
import { PushRdmUseCase } from '../../application/use-cases/push-rdm.use-case.js'
import { PushRdmAllDto } from './dto/request/push-rdm-all.dto.js'
import { PushRdmDto } from './dto/request/push-rdm.dto.js'
import { RdmPushStatusQueryDto } from './dto/request/rdm-push-status-query.dto.js'
import { RdmPushBatchResponseDto } from './dto/response/rdm-push-batch-response.dto.js'
import { RdmPushResponseDto } from './dto/response/rdm-push-response.dto.js'
import { RdmPushStatusRowDto } from './dto/response/rdm-push-status-response.dto.js'

@ApiTags('RDM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('assessment-items/rdm')
export class RdmPushController {
  constructor(
    private readonly pushRdm: PushRdmUseCase,
    private readonly pushRdmAll: PushRdmAllUseCase,
    private readonly listStatus: ListRdmPushStatusUseCase,
  ) {}

  @Get('push-status')
  @RequirePermissions('assessment-items.rdm-push-all')
  @ApiOperation({
    summary: 'List class-subjects of a semester with their last RDM push',
  })
  @ApiResponse({ status: 200, type: [RdmPushStatusRowDto] })
  async status(
    @Query() query: RdmPushStatusQueryDto,
  ): Promise<RdmPushStatusRowDto[]> {
    return (await this.listStatus.execute(query.semesterId)).map((row) =>
      RdmPushStatusRowDto.fromDomain(row),
    )
  }

  @Post('push-all')
  @HttpCode(HttpStatus.ACCEPTED)
  @RequirePermissions('assessment-items.rdm-push-all')
  @ApiOperation({
    summary:
      'Push every class-subject of a semester to RDM, one by one, in the background',
  })
  @ApiResponse({ status: 202, type: RdmPushBatchResponseDto })
  pushAll(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PushRdmAllDto,
  ): RdmPushBatchResponseDto {
    return Object.assign(
      new RdmPushBatchResponseDto(),
      this.pushRdmAll.start({
        userId: user.id,
        semesterId: dto.semesterId,
        confirmResend: dto.confirmResend,
      }),
    )
  }

  @Post('push/:teachingAssignmentId')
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
