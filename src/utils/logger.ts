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
    
    // MCP 통신은 stdout을 통해 JSON을 송수신하므로, 모든 로그는 stderr로만 출력한다.
    // process.stderr.write를 사용하면 버퍼링 없이 즉시 기록된다.
    const output = `${formattedMessage}\n`;
    if (level === 'debug') {
      // 디버그 로그는 기본적으로 비활성화되어 있지만, 동일하게 stderr로 보낸다.
      process.stderr.write(output);
      return;
    }

    // warn, info, error 로그도 동일하게 stderr로 출력하여 MCP 프로토콜 메시지를 보호한다.
    process.stderr.write(output);
  }
}

export const logger = new Logger();