import { HttpFetcher } from './crawler/fetcher.js';
import { HtmlScraper } from './crawler/scraper.js';
import { FileWriter } from './utils/fileWriter.js';
import { logger } from './utils/logger.js';
import { CrawlerConfig, CrawlerResult, ScrapingSelectors } from './types/article.js';

class NewsCrawler {
  private fetcher: HttpFetcher;
  private scraper: HtmlScraper;

  constructor(config: CrawlerConfig, selectors?: ScrapingSelectors) {
    this.fetcher = new HttpFetcher(config);
    this.scraper = new HtmlScraper(selectors || HtmlScraper.createDefaultSelectors());
  }

  async crawl(): Promise<CrawlerResult> {
    const startTime = new Date();
    const errors: string[] = [];

    try {
      logger.info('Starting news crawling', { 
        targetUrl: this.fetcher['config'].targetUrl,
        startTime 
      });

      const html = await this.fetcher.fetchPage(this.fetcher['config'].targetUrl);
      const articles = this.scraper.parseArticles(html);

      const result: CrawlerResult = {
        articles,
        totalCount: articles.length,
        crawledAt: startTime,
        success: true
      };

      logger.info('Crawling completed successfully', {
        articleCount: articles.length,
        duration: Date.now() - startTime.getTime()
      });

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      errors.push(errorMessage);

      logger.error('Crawling failed', { 
        error: errorMessage,
        duration: Date.now() - startTime.getTime()
      });

      return {
        articles: [],
        totalCount: 0,
        crawledAt: startTime,
        success: false,
        errors
      };
    }
  }
}

async function main(): Promise<void> {
  try {
    logger.setLogLevel('info');

    const config: CrawlerConfig = {
      targetUrl: 'https://example-news.com/economy',
      timeout: 10000,
      maxRetries: 3,
      retryDelay: 1000
    };

    const crawler = new NewsCrawler(config);
    const result = await crawler.crawl();

    if (result.success && result.articles.length > 0) {
      await FileWriter.saveArticles(result.articles, './output/articles.json');
      await FileWriter.saveCrawlerResult(result, './output/crawler-result.json');
      
      console.log(`✅ Successfully crawled ${result.totalCount} articles`);
    } else {
      console.log('❌ Crawling failed or no articles found');
      if (result.errors?.length) {
        console.log('Errors:', result.errors);
      }
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Application failed', { error: errorMessage });
    console.error('❌ Application failed:', errorMessage);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}