import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { MAX_UPLOAD_BYTES } from '@mts241alikhlash/nest-core/upload'
import type { Readable } from 'node:stream'

export type ProofFileMime = 'application/pdf' | 'image/jpeg' | 'image/png'

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]
const JPEG_MAGIC = [0xff, 0xd8, 0xff]
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47]

const EXTENSIONS: Record<ProofFileMime, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  return (
    buffer.length >= bytes.length &&
    bytes.every((byte, index) => buffer[index] === byte)
  )
}

export function detectProofFile(
  buffer: Buffer,
): { mimeType: ProofFileMime; extension: string } | null {
  const mimeType: ProofFileMime | null = startsWith(buffer, PDF_MAGIC)
    ? 'application/pdf'
    : startsWith(buffer, JPEG_MAGIC)
      ? 'image/jpeg'
      : startsWith(buffer, PNG_MAGIC)
        ? 'image/png'
        : null
  return mimeType === null
    ? null
    : { mimeType, extension: EXTENSIONS[mimeType] }
}

export function validateProofUpload(file: { buffer: Buffer; size: number }): {
  mimeType: ProofFileMime
  extension: string
} {
  if (file.size > MAX_UPLOAD_BYTES || file.buffer.length > MAX_UPLOAD_BYTES) {
    throw new PayloadTooLargeException('Ukuran berkas bukti maksimal 5 MB')
  }
  const detected = detectProofFile(file.buffer)
  if (!detected) {
    throw new BadRequestException('Berkas bukti harus PDF, JPG, atau PNG')
  }
  return detected
}

export function buildProofStorageKey(id: string): string {
  return `finance/proofs/${id}`
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private readonly client: S3Client
  private readonly signer: S3Client
  private readonly bucket: string
  private readonly signedUrlExpirySeconds: number

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('S3_BUCKET')!
    this.signedUrlExpirySeconds = this.configService.get<number>(
      'S3_SIGNED_URL_EXPIRY_SECONDS',
    )!

    const endpoint = this.configService.get<string>('S3_ENDPOINT')!
    const publicEndpoint =
      this.configService.get<string>('S3_PUBLIC_ENDPOINT') ?? endpoint

    const region = this.configService.get<string>('S3_REGION')
    const credentials = {
      accessKeyId: this.configService.get<string>('S3_ACCESS_KEY_ID')!,
      secretAccessKey: this.configService.get<string>('S3_SECRET_ACCESS_KEY')!,
    }

    this.client = new S3Client({
      endpoint,
      region,
      forcePathStyle: true,
      credentials,
    })

    this.signer =
      publicEndpoint === endpoint
        ? this.client
        : new S3Client({
            endpoint: publicEndpoint,
            region,
            forcePathStyle: true,
            credentials,
          })
  }

  async uploadFile(
    fileBuffer: Buffer,
    filePath: string,
    mimeType: string,
  ): Promise<string> {
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: filePath,
          Body: fileBuffer,
          ContentType: mimeType,
        }),
      )
    } catch (err) {
      this.logger.error(
        `Failed to upload file to ${filePath}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to upload file: ${String(err)}`,
      )
    }

    this.logger.log(`Uploaded file successfully: ${filePath}`)
    return filePath
  }

  async deleteObject(filePath: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: filePath }),
    )
  }

  async getSignedUrl(filePath: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: filePath,
    })
    return getSignedUrl(this.signer, command, {
      expiresIn: this.signedUrlExpirySeconds,
    })
  }

  async getObject(filePath: string): Promise<{
    stream: Readable
    contentType?: string
    contentLength?: number
  }> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: filePath }),
      )
      return {
        stream: response.Body as Readable,
        contentType: response.ContentType,
        contentLength: response.ContentLength,
      }
    } catch (err) {
      if (
        err instanceof Error &&
        ['NoSuchKey', 'NotFound'].includes(err.name)
      ) {
        throw new NotFoundException('Berkas tidak ditemukan di penyimpanan')
      }
      this.logger.error(
        `Failed to read file ${filePath}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to read file: ${String(err)}`,
      )
    }
  }
}
