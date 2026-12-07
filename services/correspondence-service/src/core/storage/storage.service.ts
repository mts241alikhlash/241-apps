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
import type { Readable } from 'node:stream'

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private readonly client: S3Client
  private readonly bucket: string

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('S3_BUCKET')!
    const endpoint = this.configService.get<string>('S3_ENDPOINT')!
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
  }

  async uploadFile(
    buffer: Buffer,
    key: string,
    mimeType: string,
  ): Promise<string> {
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: mimeType,
        }),
      )
    } catch (err) {
      this.logger.error(
        `Failed to upload file to ${key}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to upload file: ${String(err)}`,
      )
    }

    this.logger.log(`Uploaded file successfully: ${key}`)
    return key
  }

  async getObjectStream(key: string): Promise<{
    stream: Readable
    contentType: string
    contentLength?: number
  }> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      )
      if (!response.Body) {
        throw new NotFoundException('Berkas tidak ditemukan di penyimpanan')
      }
      return {
        stream: response.Body as Readable,
        contentType: response.ContentType ?? 'application/octet-stream',
        contentLength: response.ContentLength,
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
        `Failed to read file ${key}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to read file: ${String(err)}`,
      )
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      )
    } catch (err) {
      this.logger.error(
        `Failed to delete file from ${key}`,
        err instanceof Error ? err.stack : undefined,
      )
      throw new InternalServerErrorException(
        `Failed to delete file: ${String(err)}`,
      )
    }

    this.logger.log(`Deleted file successfully: ${key}`)
  }
}
