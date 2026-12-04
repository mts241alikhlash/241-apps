import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { Readable } from 'node:stream'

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

  async deleteFile(filePath: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: filePath }),
      )
    } catch (err) {
      this.logger.error(
        `Failed to delete file from ${filePath}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to delete file: ${String(err)}`,
      )
    }

    this.logger.log(`Deleted file successfully: ${filePath}`)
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
    contentType: string | null
    contentLength: number | null
  }> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: filePath }),
      )
      if (!response.Body) {
        throw new NotFoundException('Berkas tidak ditemukan di penyimpanan')
      }
      return {
        stream: response.Body as Readable,
        contentType: response.ContentType ?? null,
        contentLength: response.ContentLength ?? null,
      }
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw err
      }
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
