import { Controller, Get, Query } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';
import { DashboardService } from './dashboard.service';

class MonthQueryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}$/)
  month!: string;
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
}
