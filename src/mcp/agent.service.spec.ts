import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AgentService } from './agent.service';
import { McpService } from './mcp.service';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Mock de la cadena de llamadas de la IA
const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
    generateContent: mockGenerateContent,
}));

jest.mock('@google/generative-ai', () => ({
    GoogleGenerativeAI: jest.fn(() => ({
        getGenerativeModel: mockGetGenerativeModel,
    })),
}));

describe('AgentService', () => {
    let service: AgentService;
    let mcpService: McpService;

    const mockConfigService = {
        get: jest.fn().mockReturnValue('fake-api-key'),
    };

    const mockMcpService = {
        createDocumentation: jest.fn().mockResolvedValue({ success: true }),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AgentService,
                { provide: ConfigService, useValue: mockConfigService },
                { provide: McpService, useValue: mockMcpService },
            ],
        }).compile();

        service = module.get<AgentService>(AgentService);
        mcpService = module.get<McpService>(McpService);
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('generateDocFromMarkdown', () => {
        it('should call AI, parse response, and create documentation', async () => {
            const markdownContent = '# Test Title\nSome content.';
            const aiResponse = {
                title: 'Test Title from AI',
                context: 'Some content.',
                scope: { systems: [], mvp: true, type: 'New Feature' },
                functionalDescription: { flow: '', rules: [], rolesAndPermissions: '' },
                integrations: { systems: [], dependencies: [] },
                acceptanceCriteria: [],
            };

            mockGenerateContent.mockResolvedValue({
                response: {
                    text: () => `\`\`\`json\n${JSON.stringify(aiResponse)}\n\`\`\``,
                },
            });

            const result = await service.generateDocFromMarkdown(markdownContent);

            expect(mockGetGenerativeModel).toHaveBeenCalledWith({ model: 'gemini-pro' });
            expect(mockGenerateContent).toHaveBeenCalled();
            expect(mcpService.createDocumentation).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'FUNCTIONAL',
                    payload: aiResponse,
                }),
            );
            expect(result).toEqual({ success: true });
        });

        it('should throw if AI response is not valid JSON', async () => {
            mockGenerateContent.mockResolvedValue({
                response: {
                    text: () => 'This is not JSON',
                },
            });

            await expect(service.generateDocFromMarkdown('test')).rejects.toThrow('Fallo al generar el documento desde el archivo Markdown.');
        });
    });
});