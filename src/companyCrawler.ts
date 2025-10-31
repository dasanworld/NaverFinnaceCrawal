import { CompanyFetcher } from './crawler/companyFetcher.js';
import { CompanyScraper } from './crawler/companyScraper.js';
import { logger } from './utils/logger.js';
import { 
  CompanyCrawlerConfig, 
  CompanyCrawlerResult, 
  CompanyScrapingSelectors,
  CompanyInfo 
} from './types/article.js';

export class CompanyCrawler {
  private fetcher: CompanyFetcher;
  private scraper: CompanyScraper;

  constructor(config?: CompanyCrawlerConfig, selectors?: CompanyScrapingSelectors) {
    this.fetcher = new CompanyFetcher(config ?? CompanyFetcher.createDefaultConfig());
    this.scraper = new CompanyScraper(selectors);
  }

  async crawlCompany(stockCode: string): Promise<CompanyCrawlerResult> {
    const startTime = new Date();
    const errors: string[] = [];

    try {
      logger.info('Starting company crawling', {
        stockCode,
        startTime
      });

      const html = await this.fetcher.fetchCompanyPage(stockCode);
      const companyInfo = this.scraper.parseCompanyInfo(html, stockCode);

      const result: CompanyCrawlerResult = {
        companyInfo,
        success: companyInfo !== null,
        crawledAt: startTime
      };

      if (companyInfo === null) {
        result.errors = ['Failed to parse company information'];
      }

      if (result.success && companyInfo) {
        logger.info('Company crawling completed successfully', {
          stockCode,
          companyName: companyInfo.companyName,
          duration: Date.now() - startTime.getTime()
        });
      } else {
        logger.warn('Company crawling completed with no data', {
          stockCode,
          duration: Date.now() - startTime.getTime()
        });
      }

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      errors.push(errorMessage);

      logger.error('Company crawling failed', {
        stockCode,
        error: errorMessage,
        duration: Date.now() - startTime.getTime()
      });

      return {
        companyInfo: null,
        success: false,
        crawledAt: startTime,
        errors
      };
    }
  }

  async crawlMultipleCompanies(stockCodes: string[]): Promise<CompanyCrawlerResult[]> {
    logger.info('Starting batch company crawling', {
      stockCodes,
      count: stockCodes.length
    });

    const results: CompanyCrawlerResult[] = [];
    const successCount = { value: 0 };

    for (const stockCode of stockCodes) {
      try {
        const result = await this.crawlCompany(stockCode);
        results.push(result);
        
        if (result.success) {
          successCount.value++;
        }

        await this.delay(1000);

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.error('Failed to crawl company in batch', {
          stockCode,
          error: errorMessage
        });

        results.push({
          companyInfo: null,
          success: false,
          crawledAt: new Date(),
          errors: [errorMessage]
        });
      }
    }

    logger.info('Batch company crawling completed', {
      total: stockCodes.length,
      successful: successCount.value,
      failed: stockCodes.length - successCount.value
    });

    return results;
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static async saveCompanyInfo(companyInfo: CompanyInfo, filePath: string): Promise<void> {
    const data = JSON.stringify(companyInfo, null, 2);
    const { writeFile, mkdir } = await import('fs/promises');
    const { dirname } = await import('path');
    
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, data, 'utf-8');
  }

  static async saveCompanyResults(results: CompanyCrawlerResult[], filePath: string): Promise<void> {
    const data = JSON.stringify(results, null, 2);
    const { writeFile, mkdir } = await import('fs/promises');
    const { dirname } = await import('path');
    
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, data, 'utf-8');
  }
}

export async function crawlCompanyMain(stockCode: string): Promise<void> {
  try {
    logger.setLogLevel('info');

    const crawler = new CompanyCrawler();
    const result = await crawler.crawlCompany(stockCode);

    if (result.success && result.companyInfo) {
      await CompanyCrawler.saveCompanyInfo(
        result.companyInfo, 
        `./output/company-${stockCode}.json`
      );
      
      console.log(`✅ Successfully crawled company info for ${stockCode}`);
      console.log(`📄 Company: ${result.companyInfo.companyName}`);
      console.log(`🏢 Market: ${result.companyInfo.market}`);
    } else {
      console.log(`❌ Failed to crawl company info for ${stockCode}`);
      if (result.errors?.length) {
        console.log('Errors:', result.errors);
      }
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Company crawler application failed', { error: errorMessage });
    console.error('❌ Application failed:', errorMessage);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const stockCode = process.argv[2] ?? '005930';
  crawlCompanyMain(stockCode);
}