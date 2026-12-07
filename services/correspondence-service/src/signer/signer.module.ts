import { Module } from '@nestjs/common'
import { AuditLogModule } from '@mts241alikhlash/nest-core/audit-log'
import { CreateSignerUseCase } from './application/use-cases/create-signer/create-signer.use-case.js'
import { DeleteSignerUseCase } from './application/use-cases/delete-signer/delete-signer.use-case.js'
import { DownloadSignerSignatureUseCase } from './application/use-cases/download-signer-signature/download-signer-signature.use-case.js'
import { ListSignersUseCase } from './application/use-cases/list-signers/list-signers.use-case.js'
import { UpdateSignerUseCase } from './application/use-cases/update-signer/update-signer.use-case.js'
import { UploadSignerSignatureUseCase } from './application/use-cases/upload-signer-signature/upload-signer-signature.use-case.js'
import { ICorrespondenceSignerRepository } from './domain/repositories/correspondence-signer.repository.js'
import { PrismaCorrespondenceSignerRepository } from './infrastructure/persistence/prisma-correspondence-signer.repository.js'
import { SignerController } from './presentation/http/signer.controller.js'

@Module({
  imports: [AuditLogModule],
  controllers: [SignerController],
  providers: [
    {
      provide: ICorrespondenceSignerRepository,
      useClass: PrismaCorrespondenceSignerRepository,
    },
    ListSignersUseCase,
    CreateSignerUseCase,
    UpdateSignerUseCase,
    DeleteSignerUseCase,
    UploadSignerSignatureUseCase,
    DownloadSignerSignatureUseCase,
  ],
  exports: [ICorrespondenceSignerRepository],
})
export class SignerModule {}
