import {
    Injectable,
    Logger,
    InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { McpService } from './mcp.service';
import {
    DocType,
    DocumentDto,
    FunctionalPayload,
} from './dto/document.dto';

@Injectable()
export class AgentService {
    private readonly logger = new Logger(AgentService.name);
    private genAI: GoogleGenerativeAI;

    constructor(
        private readonly configService: ConfigService,
        private readonly mcpService: McpService,
    ) {
        const apiKey = this.configService.get<string>('GOOGLE_API_KEY');
        if (!apiKey) {
            throw new Error('GOOGLE_API_KEY no está configurada en .env');
        }
        this.genAI = new GoogleGenerativeAI(apiKey);
    }

    private cleanJsonFromAiResponse(responseText: string): string {
        // La IA a veces envuelve la respuesta en ```json ... ```. Esto lo limpia.
        const match = responseText.match(/```json\s*([\s\S]*?)\s*```/);
        if (match && match[1]) {
            return match[1].trim();
        }
        return responseText.trim();
    }

    async generateDocFromTranscription(transcription: string): Promise<any> {
        this.logger.log('Iniciando generación de documento desde transcripción...');

        const model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
      Analiza la siguiente transcripción de una reunión de requerimientos y extrae la información para llenar una plantilla de Requerimiento Funcional.
      Tu respuesta DEBE ser únicamente un objeto JSON válido, sin texto adicional antes o después.
      El JSON debe seguir esta estructura TypeScript:

      interface FunctionalPayload {
        title: string; context: string; scope: { systems: string[]; mvp: boolean; type: 'Adaptation' | 'New Feature' | 'Improvement'; };
        functionalDescription: { flow: string; rules: string[]; rolesAndPermissions: string; messages?: string; };
        integrations: { systems: string[]; contracts?: string; dependencies: string[]; };
        acceptanceCriteria: string[]; technicalConsiderations?: string[]; pendingIssues?: string[]; additionalObservations?: string;
      }

      Aquí está la transcripción:
      ---
      ${transcription}
      ---
    `;

        try {
            const result = await model.generateContent(prompt);
            const responseText = result.response.text();
            const cleanJsonText = this.cleanJsonFromAiResponse(responseText);
            const payload: FunctionalPayload = JSON.parse(cleanJsonText);

            const doc: DocumentDto = {
                type: DocType.FUNCTIONAL,
                payload: { ...payload, transcriptionVtt: transcription },
            };

            this.logger.log('Payload generado por IA, creando documento en Confluence...');
            return this.mcpService.createDocumentation(doc);
        } catch (error) {
            this.logger.error('Error al procesar con IA o crear documento', error.stack);
            if (error instanceof SyntaxError) {
                this.logger.error('La respuesta de la IA no fue un JSON válido.');
            }
            throw new InternalServerErrorException('Fallo al generar el documento desde la transcripción.');
        }
    }

    async generateDocFromMarkdown(markdownContent: string): Promise<any> {
        this.logger.log('Iniciando generación de documento desde archivo Markdown...');

        const model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `
      Analiza el siguiente contenido de un archivo Markdown que describe un requerimiento y extrae la información para llenar una plantilla de Requerimiento Funcional.
      El Markdown puede no seguir una estructura estricta. Tu tarea es interpretar el contenido y mapearlo a los campos del JSON de la mejor manera posible.
      Tu respuesta DEBE ser únicamente un objeto JSON válido, sin texto adicional antes o después.
      El JSON debe seguir esta estructura TypeScript:

      interface FunctionalPayload {
        title: string; context: string; scope: { systems: string[]; mvp: boolean; type: 'Adaptation' | 'New Feature' | 'Improvement'; };
        functionalDescription: { flow: string; rules: string[]; rolesAndPermissions: string; messages?: string; };
        integrations: { systems: string[]; contracts?: string; dependencies: string[]; };
        acceptanceCriteria: string[]; technicalConsiderations?: string[]; pendingIssues?: string[]; additionalObservations?: string;
      }

      Aquí está el contenido del archivo Markdown:
      ---
      ${markdownContent}
      ---
    `;

        try {
            const result = await model.generateContent(prompt);
            const responseText = result.response.text();
            const cleanJsonText = this.cleanJsonFromAiResponse(responseText);
            const payload: FunctionalPayload = JSON.parse(cleanJsonText);

            const doc: DocumentDto = { type: DocType.FUNCTIONAL, payload };

            this.logger.log('Payload generado por IA desde Markdown, creando documento en Confluence...');
            return this.mcpService.createDocumentation(doc);
        } catch (error) {
            this.logger.error('Error al procesar Markdown con IA o crear documento', error.stack);
            if (error instanceof SyntaxError) {
                this.logger.error('La respuesta de la IA no fue un JSON válido.');
            }
            throw new InternalServerErrorException('Fallo al generar el documento desde el archivo Markdown.');
        }
    }
}
