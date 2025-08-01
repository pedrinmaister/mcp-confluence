
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';
import { BadRequestException } from '@nestjs/common';
import { DocType } from './dto/document.dto';
import { AgentService } from './agent.service';
import { Test, TestingModule } from '@nestjs/testing';

describe('McpController', () => {
    let controller: McpController;
    let mcpService: McpService;
    let agentService: AgentService;

    const mockMcpService = {
        createDocumentation: jest.fn(),
        createPageFromRawMarkdown: jest.fn(),
    };

    const mockAgentService = {
        generateDocFromTranscription: jest.fn(),
        generateDocFromMarkdown: jest.fn(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [McpController],
            providers: [
                { provide: McpService, useValue: mockMcpService },
                { provide: AgentService, useValue: mockAgentService },
            ],
        }).compile();

        controller = module.get<McpController>(McpController);
        mcpService = module.get<McpService>(McpService);
        agentService = module.get<AgentService>(AgentService);
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('document', () => {
        it('should call mcpService.createDocumentation', async () => {
            const doc = { type: DocType.PROJECT, payload: { name: 'test' } };
            await controller.document(doc as any);
            expect(mcpService.createDocumentation).toHaveBeenCalledWith(doc);
        });

        it('should throw BadRequestException if payload is missing', async () => {
            await expect(controller.document({ type: DocType.PROJECT } as any)).rejects.toThrow(
                BadRequestException,
            );
        });
    });

    describe('fromRawMarkdown', () => {
        it('should call mcpService.createPageFromRawMarkdown with provided title', async () => {
            const file = {
                buffer: Buffer.from('# Test'),
                originalname: 'test.md',
            } as any;
            const body = { title: 'Custom Title' };
            await controller.fromRawMarkdown(file, body);
            expect(mcpService.createPageFromRawMarkdown).toHaveBeenCalledWith(
                'Custom Title',
                '# Test',
            );
        });

        it('should use filename as title if not provided', async () => {
            const file = {
                buffer: Buffer.from('# Test'),
                originalname: 'test-file.md',
            } as any;
            const body = {};
            await controller.fromRawMarkdown(file, body);
            expect(mcpService.createPageFromRawMarkdown).toHaveBeenCalledWith(
                'test-file',
                '# Test',
            );
        });

        it('should throw BadRequestException if no file is uploaded', async () => {
            await expect(controller.fromRawMarkdown(null, {})).rejects.toThrow(
                BadRequestException,
            );
        });
    });
});