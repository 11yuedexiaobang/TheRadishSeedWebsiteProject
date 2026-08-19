import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import * as cookieParser from 'cookie-parser';
import { HttpExceptionFilter } from './common/exceptions/http-exception.filter';
import { XssPipe } from './common/xss.pipe';
import { XssService } from './common/xss.service';
import { LoggingService } from './common/logging.service';
import { join } from 'path';
import * as fs from 'fs';
import * as express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new LoggingService(),
  });
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3001;
  
  const uploadsDir = join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  }));

  app.use(cookieParser());

  const corsOrigins = configService.get<string>('CORS_ORIGIN', '').split(',').map(o => o.trim()).filter(o => o);
  if (corsOrigins.length === 0) {
    console.warn('[CORS] CORS_ORIGIN 未配置，已拒绝所有跨域请求（fail-closed）。生产环境请通过环境变量显式配置允许的前端来源。');
  }
  app.enableCors({
    // fail-closed：未配置 CORS_ORIGIN 时拒绝跨域（false），而非回退为允许任意来源
    origin: corsOrigins.length > 0 ? corsOrigins : false,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  });
  
  app.use('/uploads', express.static(uploadsDir));
  
  app.useGlobalPipes(new XssPipe(app.get(XssService)));
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));
  
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger 仅开发/测试环境暴露，生产环境关闭（防止 API 结构泄露）
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('萝卜子汉化组管理系统 API')
      .setDescription('Manga Distribution Group Backend API 文档')
      .setVersion('1.0.0')
      .addBearerAuth()
      .addServer(`http://localhost:${port}`)
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api-docs', app, document);
  }

  await app.listen(port);
  console.log(`🚀 Manga Distribution Group Backend is running on: http://localhost:${port}`);
  if (!isProduction) {
    console.log(`📚 Swagger 文档: http://localhost:${port}/api-docs`);
  }
}

bootstrap();