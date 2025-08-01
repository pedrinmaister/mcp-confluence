import { Test, TestingModule } from '@nestjs/testing';
import { McpService } from './mcp.service';
import { ConfluenceService } from '../confluence/confluence.service';
import { DocType, DocumentDto, ProjectPayload } from './dto/document.dto';
import { BadRequestException } from '@nestjs/common';

describe('McpService', () => {
    let service: McpService;
    let confluenceService: ConfluenceService;

    const mockConfluenceService = {
        createOrUpdateChildPage: jest.fn(),
    };

    beforeEach(async () => {
        mockConfluenceService.createOrUpdateChildPage.mockClear();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                McpService,
                {
                    provide: ConfluenceService,
                    useValue: mockConfluenceService,
                },
            ],
        }).compile();

        service = module.get<McpService>(McpService);
        confluenceService = module.get<ConfluenceService>(ConfluenceService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createDocumentation', () => {
        it('should generate project markdown and call confluence service', async () => {
            const projectPayload: ProjectPayload = {
                name: 'Test Project',
                description: 'A test project.',
                team: ['John Doe'],
                goals: ['Test goal'],
            };
            const doc: DocumentDto = { type: DocType.PROJECT, payload: projectPayload };

            await service.createDocumentation(doc);

            expect(confluenceService.createOrUpdateChildPage).toHaveBeenCalled();
            const [title, content] = mockConfluenceService.createOrUpdateChildPage.mock.calls[0];
            expect(title).toBe('Proyecto: Test Project');
            expect(content).toContain('<h1>Test Project</h1>');
            expect(content).toContain('A test project.');
        });

        it('should throw BadRequestException for unsupported doc type', async () => {
            const doc: DocumentDto = {
                type: 'INVALID_TYPE' as any,
                payload: {
                    name: '',
                    description: '',
                    team: [],
                    goals: [],
                } as ProjectPayload,
            };
            await expect(service.createDocumentation(doc)).rejects.toThrow(
                BadRequestException,
            );
        });
    });

    describe('createPageFromRawMarkdown', () => {
        it('should convert raw markdown and call confluence service', async () => {
            const title = 'Raw Markdown Test';
            const markdown = '# Hello\n- [x] Task';
            await service.createPageFromRawMarkdown(title, markdown);

            expect(confluenceService.createOrUpdateChildPage).toHaveBeenCalled();
            const [callTitle, callContent] = mockConfluenceService.createOrUpdateChildPage.mock.calls[0];
            expect(callTitle).toBe(title);
            expect(callContent).toContain('<h1>Hello</h1>');
            // Verifica que la conversión a XHTML para checklists funcionó
            expect(callContent).toContain('<input checked="" disabled="" type="checkbox" />');
        });
    });
});