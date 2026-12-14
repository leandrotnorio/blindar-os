import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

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

export class DecisionDto {
  @ApiProperty({ enum: ['APROVADO', 'RECUSADO'] })
  @IsIn(['APROVADO', 'RECUSADO'])
  decision!: 'APROVADO' | 'RECUSADO';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  acceptedTerms?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class SupportRequestDto {
  @ApiProperty({ enum: ['orcamento', 'projeto', 'medicao', 'privacidade', 'outro'] })
  @IsIn(['orcamento', 'projeto', 'medicao', 'privacidade', 'outro'])
  subject!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(30)
  quoteNumber?: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(10, 2000)
  message!: string;
}

export class PrivacyRequestDto {
  @ApiProperty({ enum: ['ACESSO', 'CORRECAO', 'EXCLUSAO', 'PORTABILIDADE'] })
  @IsIn(['ACESSO', 'CORRECAO', 'EXCLUSAO', 'PORTABILIDADE'])
  kind!: 'ACESSO' | 'CORRECAO' | 'EXCLUSAO' | 'PORTABILIDADE';

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  details?: string;
}
