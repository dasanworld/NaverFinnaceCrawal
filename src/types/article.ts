export interface Article {
  title: string;
  summary: string;
  url: string;
  crawledAt: Date;
}

export interface CrawlerConfig {
  targetUrl: string;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
}

export interface CrawlerResult {
  articles: Article[];
  totalCount: number;
  crawledAt: Date;
  success: boolean;
  errors?: string[];
}

export interface ScrapingSelectors {
  articleContainer: string;
  titleSelector: string;
  summarySelector: string;
  urlSelector: string;
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface LogMessage {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: Record<string, unknown> | undefined;
}