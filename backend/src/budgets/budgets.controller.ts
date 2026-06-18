import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Matches, Min } from 'class-validator';
import { BudgetsService } from './budgets.service';

class CreateBudgetDto {
  @IsString()
  categoryId!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}$/)
  month!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  limitAmount!: number;
}

class UpdateBudgetDto {
  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}$/)
  month?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  limitAmount?: number;
}

@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgetsService: BudgetsService) {}

  @Get()
  findAll() {
    return this.budgetsService.findAll();
  }

  @Post()
  create(@Body() body: CreateBudgetDto) {
    return this.budgetsService.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateBudgetDto) {
    return this.budgetsService.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.budgetsService.remove(id);
  }
}
