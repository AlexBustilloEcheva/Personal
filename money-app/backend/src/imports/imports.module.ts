import { Module } from '@nestjs/common';
import { ImportsController } from './imports.controller';
import { ImportsService } from './imports.service';
import { GenericCsvParser } from './parsers/generic-csv.parser';
import { TradeRepublicCsvParser } from './parsers/trade-republic-csv.parser';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [TransactionsModule],
  controllers: [ImportsController],
  providers: [ImportsService, GenericCsvParser, TradeRepublicCsvParser]
})
export class ImportsModule {}
