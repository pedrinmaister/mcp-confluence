import { IsOptional, IsString } from 'class-validator';

export class MarkdownUploadDto {
    @IsOptional()
    @IsString()
    title?: string;
}
