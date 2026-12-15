import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsString, Length, Matches, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProfileDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(3, 120)
  name!: string;

  @ApiProperty()
  @Transform(trim)
  @Matches(/^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/, { message: 'Telefone inválido.' })
  phone!: string;

  @ApiProperty()
  @IsBoolean()
  isCompany!: boolean;

  @ApiProperty({ required: false })
  @ValidateIf((dto: UpdateProfileDto) => dto.isCompany)
  @Transform(trim)
  @IsString()
  @Length(3, 160)
  legalName?: string;

  @ApiProperty({ required: false })
  @ValidateIf((dto: UpdateProfileDto) => dto.isCompany)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  @Matches(/^\d{14}$/, { message: 'CNPJ deve ter 14 números.' })
  cnpj?: string;
}
