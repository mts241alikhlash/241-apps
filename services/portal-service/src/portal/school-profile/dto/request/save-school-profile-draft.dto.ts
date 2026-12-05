import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'
import type { SchoolProfileEditorialInput } from '../../domain/policies/school-profile-editorial.schema.js'

export class SaveSchoolProfileHeroSlideDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  fileId: string | null = null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  builtInSrc: string | null = null

  @ApiProperty({ type: String, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string

  @ApiProperty({ type: String, maxLength: 240 })
  @IsString()
  @MaxLength(240)
  caption!: string

  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  alt!: string
}

export class SaveSchoolProfileHeroDto {
  @ApiProperty({ type: String, maxLength: 160 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  headline!: string

  @ApiProperty({ type: String, maxLength: 400 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(400)
  description!: string

  @ApiProperty({ type: String, maxLength: 60 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  primaryCtaLabel!: string

  @ApiProperty({ type: String, maxLength: 300 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  primaryCtaUrl!: string

  @ApiProperty({ type: () => SaveSchoolProfileHeroSlideDto, isArray: true })
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => SaveSchoolProfileHeroSlideDto)
  slides!: SaveSchoolProfileHeroSlideDto[]
}

export class SaveSchoolProfileAccreditationDto {
  @ApiProperty({ type: String, maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  grade!: string

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  certificateNumber: string | null = null

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 1950,
    maximum: 2100,
  })
  @IsOptional()
  @IsInt()
  @Min(1950)
  @Max(2100)
  year: number | null = null
}

export class SaveSchoolProfileAboutDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  principalGreetingTitle: string | null = null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 4000 })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  principalGreetingBody: string | null = null

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  principalPhotoFileId: string | null = null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  history: string | null = null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  vision: string | null = null

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(400, { each: true })
  missions?: string[]

  @ApiPropertyOptional({
    type: () => SaveSchoolProfileAccreditationDto,
    nullable: true,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SaveSchoolProfileAccreditationDto)
  accreditation: SaveSchoolProfileAccreditationDto | null = null

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  serviceHours: string | null = null
}

export class SaveSchoolProfileHighlightDto {
  @ApiProperty({ type: String, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string

  @ApiProperty({ type: String, maxLength: 400 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(400)
  description!: string
}

export class SaveSchoolProfileDraftDto {
  @ApiProperty({ type: () => SaveSchoolProfileHeroDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => SaveSchoolProfileHeroDto)
  hero!: SaveSchoolProfileHeroDto

  @ApiProperty({ type: () => SaveSchoolProfileAboutDto })
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => SaveSchoolProfileAboutDto)
  about!: SaveSchoolProfileAboutDto

  @ApiPropertyOptional({
    type: () => SaveSchoolProfileHighlightDto,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => SaveSchoolProfileHighlightDto)
  highlights?: SaveSchoolProfileHighlightDto[]

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(16)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  gravityPills?: string[]

  toInput(): SchoolProfileEditorialInput {
    return {
      hero: {
        headline: this.hero.headline,
        description: this.hero.description,
        primaryCtaLabel: this.hero.primaryCtaLabel,
        primaryCtaUrl: this.hero.primaryCtaUrl,
        slides: this.hero.slides.map((slide) => ({
          fileId: slide.fileId ?? null,
          builtInSrc: slide.builtInSrc ?? null,
          title: slide.title,
          caption: slide.caption,
          alt: slide.alt,
        })),
      },
      about: {
        principalGreetingTitle: this.about.principalGreetingTitle ?? null,
        principalGreetingBody: this.about.principalGreetingBody ?? null,
        principalPhotoFileId: this.about.principalPhotoFileId ?? null,
        history: this.about.history ?? null,
        vision: this.about.vision ?? null,
        missions: this.about.missions ?? [],
        accreditation: this.about.accreditation
          ? {
              grade: this.about.accreditation.grade,
              certificateNumber:
                this.about.accreditation.certificateNumber ?? null,
              year: this.about.accreditation.year ?? null,
            }
          : null,
        serviceHours: this.about.serviceHours ?? null,
      },
      highlights: (this.highlights ?? []).map((item) => ({
        title: item.title,
        description: item.description,
      })),
      gravityPills: this.gravityPills ?? [],
    }
  }
}
