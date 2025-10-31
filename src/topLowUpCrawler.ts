import { TopLowUpFetcher } from './crawler/topLowUpFetcher.js';
import { TopLowUpScraper } from './crawler/topLowUpScraper.js';
import { CompanyCrawler } from './companyCrawler.js';
import { logger } from './utils/logger.js';
import {
  TopLowUpCrawlerConfig,
  StockData,
  CompanyInfo
} from './types/article.js';

export interface TopLowUpWithCompanyInfo extends StockData {
  companyInfo?: CompanyInfo | null;
}

export class TopLowUpCrawlerWithCompany {
  private fetcher: TopLowUpFetcher;
  private scraper: TopLowUpScraper;
  private companyCrawler: CompanyCrawler;

  constructor(config?: TopLowUpCrawlerConfig) {
    const defaultConfig = TopLowUpFetcher.createDefaultConfig('1');
    this.fetcher = new TopLowUpFetcher(config ?? defaultConfig);
    this.scraper = new TopLowUpScraper();
    this.companyCrawler = new CompanyCrawler();
  }

  async crawl(sosok: '0' | '1'): Promise<TopLowUpWithCompanyInfo[]> {
    const startTime = new Date();
    const errors: string[] = [];

    try {
      logger.info('Starting top low up crawling', {
        sosok,
        startTime
      });

      const config = TopLowUpFetcher.createDefaultConfig(sosok);
      this.fetcher = new TopLowUpFetcher(config);

      const html = await this.fetcher.fetchTopLowUpPage();
      const stocks = this.scraper.parseStockData(html);

      logger.info('Fetched stock list', {
        sosok,
        stockCount: stocks.length
      });

      const stocksWithCompanyInfo: TopLowUpWithCompanyInfo[] = [];

      for (const stock of stocks) {
        try {
          logger.debug('Crawling company info for stock', {
            code: stock.code,
            name: stock.name
          });

          const companyResult = await this.companyCrawler.crawlCompany(stock.code);
          const stockWithInfo: TopLowUpWithCompanyInfo = {
            ...stock,
            companyInfo: companyResult.success ? companyResult.companyInfo : null
          };
          stocksWithCompanyInfo.push(stockWithInfo);

          await this.delay(1000);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          logger.warn('Failed to crawl company info for stock', {
            code: stock.code,
            error: errorMessage
          });

          const stockWithInfo: TopLowUpWithCompanyInfo = {
            ...stock,
            companyInfo: null
          };
          stocksWithCompanyInfo.push(stockWithInfo);
        }
      }

      logger.info('Top low up crawling completed successfully', {
        sosok,
        totalStocks: stocks.length,
        duration: Date.now() - startTime.getTime()
      });

      return stocksWithCompanyInfo;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      errors.push(errorMessage);

      logger.error('Top low up crawling failed', {
        sosok,
        error: errorMessage,
        duration: Date.now() - startTime.getTime()
      });

      throw new Error(`Top low up crawling failed: ${errorMessage}`);
    }
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
