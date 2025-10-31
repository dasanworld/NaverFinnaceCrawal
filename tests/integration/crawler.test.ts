import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';
import { HttpFetcher } from '../../src/crawler/fetcher.js';
import { HtmlScraper } from '../../src/crawler/scraper.js';
import { CrawlerConfig, ScrapingSelectors } from '../../src/types/article.js';
import { mockNewsHtml } from '../fixtures/mockHtml.js';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('Crawler Integration', () => {
  let config: CrawlerConfig;
  let selectors: ScrapingSelectors;
  let fetcher: HttpFetcher;
  let scraper: HtmlScraper;

  beforeEach(() => {
    config = {
      targetUrl: 'https://example-news.com/economy',
      timeout: 5000,
      maxRetries: 2,
      retryDelay: 100
    };

    selectors = {
      articleContainer: '.article-item',
      titleSelector: '.title',
      summarySelector: '.summary',
      urlSelector: '.link'
    };

    fetcher = new HttpFetcher(config);
    scraper = new HtmlScraper(selectors);
    
    vi.clearAllMocks();
  });

  describe('Complete crawling workflow', () => {
    it('should successfully fetch and parse articles', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: mockNewsHtml
      });

      const html = await fetcher.fetchPage(config.targetUrl);
      const articles = scraper.parseArticles(html);

      expect(articles).toHaveLength(3);
      expect(articles[0]).toEqual(
        expect.objectContaining({
          title: '경제 성장률 3.2% 기록',
          summary: '올해 2분기 경제 성장률이 전년 동기 대비 3.2%를 기록했다고 발표했습니다.',
          url: 'https://example-news.com/economy/article/12345',
          crawledAt: expect.any(Date)
        })
      );
    });

    it('should handle fetch failure gracefully', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));
      mockedAxios.isAxiosError.mockReturnValue(false);

      await expect(fetcher.fetchPage(config.targetUrl))
        .rejects
        .toThrow('Failed to fetch');

      expect(mockedAxios.get).toHaveBeenCalledTimes(2); // maxRetries
    });

    it('should handle empty response gracefully', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: '<html><body></body></html>'
      });

      const html = await fetcher.fetchPage(config.targetUrl);
      const articles = scraper.parseArticles(html);

      expect(articles).toHaveLength(0);
    });

    it('should process articles with different selectors', async () => {
      const customSelectors: ScrapingSelectors = {
        articleContainer: '.news-item',
        titleSelector: 'h3.headline',
        summarySelector: '.excerpt',
        urlSelector: 'a.read-more'
      };

      const customHtml = `
        <div class="news-item">
          <h3 class="headline">Custom Title</h3>
          <p class="excerpt">Custom summary text</p>
          <a href="/custom/article" class="read-more">Read more</a>
        </div>
      `;

      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: customHtml
      });

      const customScraper = new HtmlScraper(customSelectors);
      const html = await fetcher.fetchPage(config.targetUrl);
      const articles = customScraper.parseArticles(html);

      expect(articles).toHaveLength(1);
      expect(articles[0]).toEqual(
        expect.objectContaining({
          title: 'Custom Title',
          summary: 'Custom summary text',
          url: 'https://example-news.com/custom/article'
        })
      );
    });

    it('should handle mixed valid and invalid articles', async () => {
      const mixedHtml = `
        <div class="article-item">
          <h2 class="title">Valid Article</h2>
          <p class="summary">Valid summary</p>
          <a href="/valid" class="link">Link</a>
        </div>
        <div class="article-item">
          <!-- Missing title -->
          <p class="summary">Invalid article</p>
          <a href="/invalid" class="link">Link</a>
        </div>
        <div class="article-item">
          <h2 class="title">Another Valid Article</h2>
          <p class="summary">Another summary</p>
          <a href="/valid2" class="link">Link</a>
        </div>
      `;

      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: mixedHtml
      });

      const html = await fetcher.fetchPage(config.targetUrl);
      const articles = scraper.parseArticles(html);

      // Should only return the 2 valid articles
      expect(articles).toHaveLength(2);
      expect(articles.every(article => article.title && article.url)).toBe(true);
    });

    it('should maintain article order from HTML', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: mockNewsHtml
      });

      const html = await fetcher.fetchPage(config.targetUrl);
      const articles = scraper.parseArticles(html);

      expect(articles[0]?.title).toBe('경제 성장률 3.2% 기록');
      expect(articles[1]?.title).toBe('코스피 2,600선 돌파');
      expect(articles[2]?.title).toBe('반도체 수출 급증');
    });
  });
});