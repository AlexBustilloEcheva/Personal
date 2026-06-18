import { Body, Controller, Get, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfirmImportRequestDto, ImportPreviewRequestDto } from './dto/imports.dto';
import { ImportsService } from './imports.service';

type UploadedCsvFile = {
  buffer: Buffer;
  originalname: string;
};

@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Post('preview')
  @UseInterceptors(FileInterceptor('file'))
  preview(@UploadedFile() file: UploadedCsvFile, @Body() body: ImportPreviewRequestDto) {
    return this.importsService.preview(file, body);
  }

  @Post('confirm')
  confirm(@Body() body: ConfirmImportRequestDto) {
    return this.importsService.confirm(body);
  }

  @Get()
  list() {
    return this.importsService.list();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.importsService.findOne(id);
  }
}
