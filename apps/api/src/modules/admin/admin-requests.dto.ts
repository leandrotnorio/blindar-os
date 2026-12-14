import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { QUOTE_STATUS, REQUEST_INBOX_FILTERS, type QuoteStatus } from '@blindar/contracts';
import { CATEGORY_IDS } from '@blindar/quote-rules';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListRequestsQueryDto {
  @ApiProperty({ required: false, enum: Object.keys(REQUEST_INBOX_FILTERS) })
  @IsOptional()
  @IsIn(Object.keys(REQUEST_INBOX_FILTERS))
  filter?: keyof typeof REQUEST_INBOX_FILTERS;

  @ApiProperty({ required: false, enum: CATEGORY_IDS })
  @IsOptional()
  @IsIn(CATEGORY_IDS)
  category?: string;

  @ApiProperty({ required: false, description: 'Número, nome ou e-mail do cliente' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  q?: string;

  @ApiProperty({ required: false, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}

export class ChangeStatusDto {
  @ApiProperty({
    description: 'Estado que a pessoa viu na tela, para evitar sobrescrever outra mudança',
  })
  @IsIn(Object.values(QUOTE_STATUS))
  from!: QuoteStatus;

  @ApiProperty({ enum: Object.values(QUOTE_STATUS) })
  @IsIn(Object.values(QUOTE_STATUS))
  to!: QuoteStatus;

  @ApiProperty({ required: false, maxLength: 1000 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  note?: string;
}
