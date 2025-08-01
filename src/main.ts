import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Middleware para validar el API Key usando variable de entorno
  app.use((req, res, next) => {
    const apiKey = req.header('X-API-Key');
    if (apiKey !== process.env.MCP_API_KEY) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
  });

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // Elimina propiedades que no están en el DTO
    forbidNonWhitelisted: true, // Lanza un error si se reciben propiedades no esperadas
  }));
  await app.listen(3000);
}
bootstrap();
