import { LogLevel, LogMessage } from '../types/article.js';

class Logger {
  private logLevel: LogLevel = 'info';

  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    return levels[level] <= levels[this.logLevel];
  }

  private formatMessage(logMessage: LogMessage): string {
    const timestamp = logMessage.timestamp.toISOString();
    const level = logMessage.level.toUpperCase().padEnd(5);
    let message = `[${timestamp}] ${level} ${logMessage.message}`;
    
    if (logMessage.context) {
      message += ` ${JSON.stringify(logMessage.context)}`;
    }
    
    return message;
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.log('error', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const logMessage: LogMessage = {
      level,
      message,
      timestamp: new Date(),
      context
    };

    const formattedMessage = this.formatMessage(logMessage);
    
    if (level === 'error') {
      console.error(formattedMessage);
    } else if (level === 'warn') {
      console.warn(formattedMessage);
    } else {
      console.log(formattedMessage);
    }
  }
}

export const logger = new Logger();