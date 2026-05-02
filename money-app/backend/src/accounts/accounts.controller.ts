import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { AccountType } from '../common/money.enums';
import { AccountsService } from './accounts.service';

class CreateAccountDto {
  @IsString()
  name!: string;

  @IsEnum(AccountType)
  type!: AccountType;

  @IsOptional()
  @IsString()
  currency?: string;

  @Type(() => Number)
  @IsNumber()
  initialBalance!: number;
}

class UpdateAccountDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(AccountType)
  type?: AccountType;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  initialBalance?: number;
}

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  findAll() {
    return this.accountsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.accountsService.findOne(id);
  }

  @Post()
  create(@Body() body: CreateAccountDto) {
    return this.accountsService.create({
      name: body.name,
      type: body.type,
      currency: body.currency ?? 'EUR',
      initialBalance: body.initialBalance
    });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateAccountDto) {
    return this.accountsService.update(id, {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.type !== undefined ? { type: body.type } : {}),
      ...(body.currency !== undefined ? { currency: body.currency } : {}),
      ...(body.initialBalance !== undefined ? { initialBalance: body.initialBalance } : {})
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.accountsService.remove(id);
  }
}
