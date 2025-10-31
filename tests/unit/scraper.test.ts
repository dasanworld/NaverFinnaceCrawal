import { describe, it, expect, beforeEach } from 'vitest';
import { HtmlScraper } from '../../src/crawler/scraper.js';
import { ScrapingSelectors } from '../../src/types/article.js';
import { mockNewsHtml, mockEmptyHtml, mockMalformedHtml, expectedArticles } from '../fixtures/mockHtml.js';

describe('HtmlScraper', () => {
  let scraper: HtmlScraper;
  let selectors: ScrapingSelectors;

  beforeEach(() => {
    selectors = {
      articleContainer: '.article-item',
      titleSelector: '.title',
      summarySelector: '.summary',
      urlSelector: '.link'
    };
    scraper = new HtmlScraper(selectors);
  });

  describe('parseArticles', () => {
    it('should parse valid articles from HTML', () => {
      const articles = scraper.parseArticles(mockNewsHtml);

      expect(articles).toHaveLength(3);
      
      articles.forEach((article, index) => {
        expect(article.title).toBe(expectedArticles[index]?.title);
        expect(article.summary).toBe(expectedArticles[index]?.summary);
        expect(article.url).toBe(expectedArticles[index]?.url);
        expect(article.crawledAt).toBeInstanceOf(Date);
      });
    });

    it('should return empty array for HTML with no articles', () => {
      const articles = scraper.parseArticles(mockEmptyHtml);
      expect(articles).toHaveLength(0);
    });

    it('should handle malformed HTML gracefully', () => {
      expect(() => {
        const articles = scraper.parseArticles(mockMalformedHtml);
        expect(Array.isArray(articles)).toBe(true);
      }).not.toThrow();
    });

    it('should skip articles with missing required fields', () => {
      const articles = scraper.parseArticles(mockNewsHtml);
      
      // Should only return 3 valid articles, skipping the 2 invalid ones
      expect(articles).toHaveLength(3);
      articles.forEach(article => {
        expect(article.title).toBeTruthy();
        expect(article.url).toBeTruthy();
      });
    });

    it('should normalize relative URLs correctly', () => {
      const articles = scraper.parseArticles(mockNewsHtml);
      
      articles.forEach(article => {
        expect(article.url).toMatch(/^https:\/\/example-news\.com\//);
      });
    });

    it('should handle empty summary gracefully', () => {
      const htmlWithoutSummary = `
        <div class="article-item">
          <h2 class="title">Test Title</h2>
          <a href="/test" class="link">Link</a>
        </div>
      `;
      
      const articles = scraper.parseArticles(htmlWithoutSummary);
      expect(articles).toHaveLength(1);
      expect(articles[0]?.summary).toBe('');
    });
  });

  describe('createDefaultSelectors', () => {
    it('should return default selectors', () => {
      const defaultSelectors = HtmlScraper.createDefaultSelectors();
      
      expect(defaultSelectors.articleContainer).toBe('.article-item');
      expect(defaultSelectors.titleSelector).toBe('.title');
      expect(defaultSelectors.summarySelector).toBe('.summary');
      expect(defaultSelectors.urlSelector).toBe('a');
    });
  });

  describe('URL normalization', () => {
    const testCases = [
      {
        input: 'https://example.com/article',
        expected: 'https://example.com/article',
        description: 'absolute HTTPS URL'
      },
      {
        input: 'http://example.com/article',
        expected: 'http://example.com/article',
        description: 'absolute HTTP URL'
      },
      {
        input: '//example.com/article',
        expected: 'https://example.com/article',
        description: 'protocol-relative URL'
      },
      {
        input: '/article/123',
        expected: 'https://example-news.com/article/123',
        description: 'root-relative URL'
      },
      {
        input: 'article/123',
        expected: 'https://example-news.com/article/123',
        description: 'relative URL'
      }
    ];

    testCases.forEach(({ input, expected, description }) => {
      it(`should normalize ${description}`, () => {
        const html = `
          <div class="article-item">
            <h2 class="title">Test Title</h2>
            <p class="summary">Test Summary</p>
            <a href="${input}" class="link">Link</a>
          </div>
        `;
        
        const articles = scraper.parseArticles(html);
        expect(articles[0]?.url).toBe(expected);
      });
    });
  });
});