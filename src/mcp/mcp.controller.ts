import {
  Controller,
  Post,
  Body,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import * as path from 'path';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import { McpService } from './mcp.service';
import { DocType, DocumentDto } from './dto/document.dto';
import { MarkdownUploadDto } from './dto/markdown-upload.dto';
import { AgentService } from './agent.service';
import { TranscribeDto } from './dto/transcribe.dto';

@Controller('mcp')
export class McpController {
  constructor(
    private readonly mcpService: McpService,
    private readonly agentService: AgentService,
  ) { }

  @Post('document')
  async document(@Body() doc: DocumentDto) {
    if (!doc.type || !doc.payload) {
      throw new BadRequestException('El cuerpo de la solicitud debe contener "type" y "payload".');
    }
    return this.mcpService.createDocumentation(doc);
  }

  @Post('agent/transcribe')
  async transcribe(@Body() transcribeDto: TranscribeDto) {
    return this.agentService.generateDocFromTranscription(
      transcribeDto.transcription,
    );
  }

  @Post('agent/markdown-file')
  @UseInterceptors(FileInterceptor('file'))
  async fromMarkdownFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se ha subido ningún archivo con el campo "file".');
    }
    const markdownContent = file.buffer.toString('utf-8');
    return this.agentService.generateDocFromMarkdown(markdownContent);
  }

  @Post('markdown-direct')
  @UseInterceptors(FileInterceptor('file'))
  async fromRawMarkdown(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: MarkdownUploadDto,
  ) {
    if (!file) {
      throw new BadRequestException('No se ha subido ningún archivo con el campo "file".');
    }
    const markdownContent = file.buffer.toString('utf-8');
    // Usa el título del body o, si no existe, el nombre del archivo sin extensión.
    const title = body.title || path.parse(file.originalname).name;
    return this.mcpService.createPageFromRawMarkdown(title, markdownContent);
  }

  /**
   * @deprecated Use POST /mcp/document instead. This endpoint will be removed in a future version.
   */
  @Post('document-project')
  async documentProject(@Body() project: any) {
    const doc: DocumentDto = { type: DocType.PROJECT, payload: project };
    return this.mcpService.createDocumentation(doc);
  }
}
