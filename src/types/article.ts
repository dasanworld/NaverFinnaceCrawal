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

export interface CompanyInfo {
  companyName: string;
  stockCode: string;
  market: string;
  businessSummary: string;
  mainProducts: string[];
  corporateGovernance: {
    ceo: string | null;
    employees: number | null;
    establishedDate: string | null;
    headquarters: string | null;
  };
  financialHighlights: {
    revenue: number | null;
    operatingProfit: number | null;
    netProfit: number | null;
    totalAssets: number | null;
  };
  crawledAt: Date;
}

export interface CompanyCrawlerConfig {
  baseUrl: string;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
}

export interface CompanyCrawlerResult {
  companyInfo: CompanyInfo | null;
  success: boolean;
  crawledAt: Date;
  errors?: string[];
}

export interface CompanyScrapingSelectors {
  companyName: string;
  market: string;
  businessSummary: string;
  mainProducts: string;
  ceo: string;
  employees: string;
  establishedDate: string;
  headquarters: string;
  revenue: string;
  operatingProfit: string;
  netProfit: string;
  totalAssets: string;
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface LogMessage {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: Record<string, unknown> | undefined;
}