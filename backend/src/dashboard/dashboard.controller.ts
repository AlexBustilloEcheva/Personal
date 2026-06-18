import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { IsDateString, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { DashboardService } from './dashboard.service';

class MonthQueryDto {
  @Matches(/^\d{4}-\d{2}$/)
  month!: string;
}

class DateRangeQueryDto {
  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;
}

class TopExpensesQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('monthly-summary')
  monthlySummary(@Query() query: MonthQueryDto) {
    return this.dashboardService.monthlySummary(query.month);
  }

  @Get('category-breakdown')
  categoryBreakdown(@Query() query: MonthQueryDto) {
    return this.dashboardService.categoryBreakdown(query.month);
  }

  @Get('summary')
  summaryRange(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.summaryForRange(query);
  }

  @Get('category-breakdown-range')
  categoryBreakdownRange(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.categoryBreakdownRange(query);
  }

  @Get('monthly-evolution')
  monthlyEvolution(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.monthlyEvolution(query);
  }

  @Get('top-expenses')
  topExpenses(@Query() query: TopExpensesQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.topExpenses(query, query.limit ?? 10);
  }

  @Get('uncategorized')
  uncategorized(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.uncategorized(query);
  }

  @Get('cash-flow-by-account')
  cashFlowByAccount(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.cashFlowByAccount(query);
  }

  @Get('account-balances')
  accountBalances(@Query() query: DateRangeQueryDto) {
    this.ensureValidDateRange(query.startDate, query.endDate);
    return this.dashboardService.accountBalances(query);
  }

  private ensureValidDateRange(startDate: string, endDate: string) {
    if (startDate > endDate) {
      throw new BadRequestException('startDate must be before or equal to endDate');
    }
  }
}
