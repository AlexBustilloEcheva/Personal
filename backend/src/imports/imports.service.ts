import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Category } from '@prisma/client';
import { ImportBatchStatus, ImportSource, TransactionSource, TransactionType } from '../common/money.enums';
import { serializeTransaction } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from '../transactions/transactions.service';
import { ConfirmImportRequestDto, ImportPreviewRequestDto } from './dto/imports.dto';
import { resolveCategoryMatch } from './categorization/transaction-classifier';
import { GenericCsvParser } from './parsers/generic-csv.parser';
import { TradeRepublicCsvParser } from './parsers/trade-republic-csv.parser';
import { CsvParseResult, NormalizedImportRow } from './parsers/import.types';
import { repairMojibakeText } from './imports.utils';

type UploadedCsvFile = {
  buffer: Buffer;
  originalname: string;
};

@Injectable()
export class ImportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
    private readonly genericCsvParser: GenericCsvParser,
    private readonly tradeRepublicCsvParser: TradeRepublicCsvParser
  ) {}

  async preview(file: UploadedCsvFile, body: ImportPreviewRequestDto) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    await this.ensureAccountExists(body.accountId);
    const parser = this.getParser(body.source);
    const result = parser.parse(file.buffer, {
      accountId: body.accountId,
      source: body.source
    });

    return this.toPreviewResponse(body, repairMojibakeText(file.originalname), result);
  }

  async confirm(body: ConfirmImportRequestDto) {
    await this.ensureAccountExists(body.accountId);
    const parsed = {
      rows: body.rows as NormalizedImportRow[],
      globalErrors: []
    } satisfies CsvParseResult;
    const batch = await this.prisma.importBatch.create({
      data: {
        source: body.source,
        accountId: body.accountId,
        fileName: repairMojibakeText(body.fileName),
        status: ImportBatchStatus.PROCESSING
      }
    });

    const categoryMap = await this.loadCategoryMap();
    let importedRows = 0;
    let skippedRows = 0;
    let errorRows = 0;

    for (const row of parsed.rows) {
      if (!row.isValid || !row.date) {
        errorRows += 1;
        continue;
      }

      const rowHash = row.rowHash?.trim() || this.computeRowHash(row.date, row.description, row.rawAmount, body.accountId, body.source);
      const duplicate = await this.prisma.transaction.findUnique({
        where: {
          accountId_rowHash: {
            accountId: body.accountId,
            rowHash
          }
        }
      });

      if (duplicate) {
        skippedRows += 1;
        continue;
      }

      const categoryId = this.resolveCategoryId(categoryMap, row.categoryGuess, row.type);
      const transactionSource = this.mapTransactionSource(body.source);

      await this.transactionsService.create({
        accountId: body.accountId,
        categoryId: categoryId ?? undefined,
        date: new Date(`${row.date}T00:00:00`),
        description: row.description,
        amount: row.amount,
        type: row.type,
        source: transactionSource,
        importBatchId: batch.id,
        rawDescription: row.description,
        rowHash
      });
      importedRows += 1;
    }

    const totalRows = parsed.rows.length;
    const status = this.resolveStatus(importedRows, skippedRows, errorRows);

    const updatedBatch = await this.prisma.importBatch.update({
      where: { id: batch.id },
      data: {
        totalRows,
        importedRows,
        skippedRows,
        errorRows,
        status
      },
      include: {
        account: true,
        transactions: {
          include: {
            account: true,
            category: true
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    return {
      batchId: updatedBatch.id,
      totalRows: updatedBatch.totalRows,
      importedRows: updatedBatch.importedRows,
      skippedRows: updatedBatch.skippedRows,
      errorRows: updatedBatch.errorRows
    };
  }

  async list() {
    const batches = await this.prisma.importBatch.findMany({
      include: {
        account: true,
        _count: {
          select: {
            transactions: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return batches.map((batch) => {
      const { _count, ...rest } = batch;
      return {
        ...rest,
        fileName: repairMojibakeText(rest.fileName),
        transactionCount: _count.transactions
      };
    });
  }

  async findOne(id: string) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id },
      include: {
        account: true,
        transactions: {
          include: {
            account: true,
            category: true
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      }
    });

    if (!batch) {
      throw new NotFoundException('Import batch not found');
    }

    return {
      ...batch,
      fileName: repairMojibakeText(batch.fileName),
      transactions: batch.transactions.map(serializeTransaction)
    };
  }

  private getParser(source: ImportSource) {
    if (source === ImportSource.TRADE_REPUBLIC_CSV) {
      return this.tradeRepublicCsvParser;
    }

    return this.genericCsvParser;
  }

  private async ensureAccountExists(accountId: string) {
    const account = await this.prisma.account.findUnique({ where: { id: accountId } });
    if (!account) {
      throw new BadRequestException('Account not found');
    }
  }

  private toPreviewResponse(body: ImportPreviewRequestDto, fileName: string, result: CsvParseResult) {
    const rows = result.rows;
    const validRows = rows.filter((row) => row.isValid).length;
    const errorRows = rows.filter((row) => !row.isValid).length;

    return {
      source: body.source,
      accountId: body.accountId,
      fileName,
      totalRows: rows.length,
      validRows,
      errorRows,
      globalErrors: result.globalErrors,
      rows
    };
  }

  private async loadCategoryMap() {
    return this.prisma.category.findMany();
  }

  private resolveCategoryId(
    categories: Category[],
    guess: string | undefined,
    transactionType: TransactionType
  ) {
    if (!guess) {
      return null;
    }

    const categoryMatch = resolveCategoryMatch(categories, {
      suggestedName: guess,
      suggestedType: transactionType
    });

    return categoryMatch.categoryId;
  }

  private mapTransactionSource(source: ImportSource) {
    if (source === ImportSource.TRADE_REPUBLIC_CSV) {
      return TransactionSource.CSV_TRADE_REPUBLIC;
    }

    return TransactionSource.CSV_BANK;
  }

  private computeRowHash(date: string, description: string, rawAmount: string, accountId: string, source: string) {
    const crypto = require('crypto') as typeof import('crypto');
    return crypto.createHash('sha256').update([date, description, rawAmount, accountId, source].join('|')).digest('hex');
  }

  private resolveStatus(importedRows: number, skippedRows: number, errorRows: number) {
    if (importedRows === 0 && skippedRows > 0 && errorRows === 0) {
      return ImportBatchStatus.SKIPPED;
    }

    if (importedRows > 0 && (skippedRows > 0 || errorRows > 0)) {
      return ImportBatchStatus.PARTIAL;
    }

    if (importedRows > 0) {
      return ImportBatchStatus.COMPLETED;
    }

    return ImportBatchStatus.FAILED;
  }
}
