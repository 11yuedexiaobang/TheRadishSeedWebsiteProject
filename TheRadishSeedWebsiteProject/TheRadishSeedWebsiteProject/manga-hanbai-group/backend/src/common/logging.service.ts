import { LoggerService } from '@nestjs/common';
import * as winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack, context }) => {
      const ctx = context ? `[${context}] ` : '';
      const stackTrace = stack ? `\n${stack}` : '';
      return `${timestamp} ${level.toUpperCase()} ${ctx}${message}${stackTrace}`;
    }),
  ),
  transports: [new winston.transports.Console()],
});

export class LoggingService implements LoggerService {
  log(message: any, context?: string) {
    logger.info(message, { context });
  }

  error(message: any, stack?: string, context?: string) {
    logger.error(message, { stack, context });
  }

  warn(message: any, context?: string) {
    logger.warn(message, { context });
  }

  debug(message: any, context?: string) {
    logger.debug(message, { context });
  }

  verbose(message: any, context?: string) {
    logger.verbose(message, { context });
  }
}
