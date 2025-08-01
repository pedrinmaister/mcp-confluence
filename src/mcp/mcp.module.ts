import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';
import { ConfluenceService } from '../confluence/confluence.service';
import { AgentService } from './agent.service';



@Module({
  imports: [ConfigModule],
  controllers: [McpController],
  providers: [McpService, ConfluenceService, AgentService],
  exports: [McpService],
})
export class McpModule { }
