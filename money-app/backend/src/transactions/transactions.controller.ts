import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional, IsString, Min } from 'class-validator';
import { TransactionSource, TransactionType } from '../common/money.enums';
import { TransactionsService } from './transactions.service';

class TransactionQueryDto {
  @IsOptional()
  @IsString()
  month?: string;

  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;
}

class CreateTransactionDto {
  @IsString()
  accountId!: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsDateString()
  date!: string;

  @IsString()
  description!: string;

  @Type(() => Number)
  @Min(0)
  amount!: number;

  @IsEnum(TransactionType)
  type!: TransactionType;

  @IsOptional()
  @IsEnum(TransactionSource)
  source?: TransactionSource;

  @IsOptional()
  @IsString()
  externalId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

class UpdateTransactionDto {
  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @IsOptional()
  @IsEnum(TransactionSource)
  source?: TransactionSource;

  @IsOptional()
  @IsString()
  externalId?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  findAll(@Query() query: TransactionQueryDto) {
    return this.transactionsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.transactionsService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateTransactionDto) {
    return this.transactionsService.create({
      accountId: body.accountId,
      categoryId: body.categoryId,
      date: new Date(body.date),
      description: body.description,
      amount: body.amount,
      type: body.type,
      source: body.source,
      externalId: body.externalId,
      notes: body.notes
    });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateTransactionDto) {
    return this.transactionsService.update(id, {
      ...(body.accountId !== undefined ? { accountId: body.accountId } : {}),
      ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
      ...(body.date !== undefined ? { date: new Date(body.date) } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.amount !== undefined ? { amount: body.amount } : {}),
      ...(body.type !== undefined ? { type: body.type } : {}),
      ...(body.source !== undefined ? { source: body.source } : {}),
      ...(body.externalId !== undefined ? { externalId: body.externalId } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {})
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.transactionsService.remove(id);
  }

  @Post('recategorize')
  recategorize() {
    return this.transactionsService.recategorizeAll();
  }
}
