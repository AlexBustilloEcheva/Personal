import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested
} from 'class-validator';
import { ImportSource } from '../../common/money.enums';
import { TransactionType } from '../../common/money.enums';

export class ImportPreviewRequestDto {
  @IsEnum(ImportSource)
  source!: ImportSource;

  @IsString()
  accountId!: string;
}

export class ImportPreviewRowDto {
  @IsInt()
  rowNumber!: number;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @Type(() => Number)
  @IsNumber()
  amount!: number;

  @IsEnum(TransactionType)
  type!: TransactionType;

  @IsOptional()
  @IsString()
  categoryGuess?: string;

  @IsString()
  rawAmount!: string;

  @IsBoolean()
  isValid!: boolean;

  @IsArray()
  @IsString({ each: true })
  errors!: string[];

  @IsOptional()
  @IsString()
  rowHash?: string;
}

export class ConfirmImportRequestDto {
  @IsEnum(ImportSource)
  source!: ImportSource;

  @IsString()
  accountId!: string;

  @IsString()
  fileName!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImportPreviewRowDto)
  rows!: ImportPreviewRowDto[];
}
