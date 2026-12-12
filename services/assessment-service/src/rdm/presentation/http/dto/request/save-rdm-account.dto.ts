import { ApiProperty } from '@nestjs/swagger'
import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

export class SaveRdmAccountDto {
  @ApiProperty({ description: 'RDM username of the teacher' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  username!: string

  @ApiProperty({
    description: 'RDM password; stored encrypted, never returned',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  password!: string
}
