import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { ConfluenceService } from './confluence.service';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('ConfluenceService', () => {
    let service: ConfluenceService;

    const mockConfigService = {
        get: jest.fn((key: string) => {
            switch (key) {
                case 'CONFLUENCE_URL':
                    return 'http://fake-confluence.com';
                case 'CONFLUENCE_SPACE':
                    return 'TEST';
                case 'CONFLUENCE_TOKEN':
                    return 'fake-token';
                default:
                    return null;
            }
        }),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConfluenceService,
                {
                    provide: ConfigService,
                    useValue: mockConfigService,
                },
            ],
        }).compile();

        service = module.get<ConfluenceService>(ConfluenceService);
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('createOrUpdateChildPage', () => {
        it('should create a new page if it does not exist', async () => {
            const rootPage = { id: '123', version: { number: 1 }, title: 'Root', type: 'page' };
            mockedAxios.get
                .mockResolvedValueOnce({ data: { results: [rootPage] } }) // getRootPageId
                .mockResolvedValueOnce({ data: { results: [] } }); // findPageByTitle

            const createdPage = { id: '456', version: { number: 1 }, title: 'New Page', type: 'page' };
            mockedAxios.post.mockResolvedValue({ data: createdPage });

            const result = await service.createOrUpdateChildPage('New Page', '<p>Content</p>');

            expect(mockedAxios.get).toHaveBeenCalledTimes(2);
            expect(mockedAxios.post).toHaveBeenCalledTimes(1);
            expect(mockedAxios.put).not.toHaveBeenCalled();
            expect(result).toEqual(createdPage);
        });

        it('should update an existing page if it exists', async () => {
            const rootPage = { id: '123', version: { number: 1 }, title: 'Root', type: 'page' };
            const existingPage = { id: '789', version: { number: 2 }, title: 'Existing Page', type: 'page' };
            mockedAxios.get
                .mockResolvedValueOnce({ data: { results: [rootPage] } }) // getRootPageId
                .mockResolvedValueOnce({ data: { results: [existingPage] } }); // findPageByTitle

            const updatedPage = { ...existingPage, version: { number: 3 } };
            mockedAxios.put.mockResolvedValue({ data: updatedPage });

            const result = await service.createOrUpdateChildPage('Existing Page', '<p>New Content</p>');

            expect(mockedAxios.get).toHaveBeenCalledTimes(2);
            expect(mockedAxios.put).toHaveBeenCalledTimes(1);
            expect(mockedAxios.post).not.toHaveBeenCalled();
            expect(result).toEqual(updatedPage);
        });
    });

    describe('createPage', () => {
        it('should throw an error if axios call fails', async () => {
            const error = {
                isAxiosError: true,
                response: { data: { message: 'Invalid XHTML' } },
                message: 'Request failed with status code 400',
            };
            mockedAxios.post.mockRejectedValue(error);

            await expect(service.createPage('Error Page', '<p>Invalid</p>')).rejects.toEqual(error);
        });
    });
});