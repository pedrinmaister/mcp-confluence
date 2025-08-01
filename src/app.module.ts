import { Module } from '@nestjs/common';
import { McpModule } from './mcp/mcp.module';
import { ConfigModule } from '@nestjs/config';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true, // disponible en todos los módulos
    }),
    McpModule,
  ],
})
export class AppModule { }
