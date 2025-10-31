import { load as cheerioLoad, Cheerio } from 'cheerio';
import { Article, ScrapingSelectors } from '../types/article.js';
import { logger } from '../utils/logger.js';

type CheerioAPI = ReturnType<typeof cheerioLoad>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CheerioSelection = Cheerio<any>;

export class HtmlScraper {
  private selectors: ScrapingSelectors;

  constructor(selectors: ScrapingSelectors) {
    this.selectors = selectors;
  }

  parseArticles(html: string): Article[] {
    try {
      const $ = cheerioLoad(html);
      const articles: Article[] = [];
      const crawledAt = new Date();

      logger.debug('Starting HTML parsing', {
        htmlLength: html.length,
        selectors: this.selectors
      });

      $(this.selectors.articleContainer).each((_index, element) => {
        try {
          const article = this.extractArticleData($, element, crawledAt);
          if (article) {
            articles.push(article);
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          logger.warn('Failed to parse article', {
            error: errorMessage
          });
        }
      });

      logger.info('HTML parsing completed', {
        totalArticles: articles.length,
        validArticles: articles.filter(a => a.title && a.url).length
      });

      return articles;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to parse HTML', { error: errorMessage });
      throw new Error(`HTML parsing failed: ${errorMessage}`);
    }
  }

  private extractArticleData(
    $: CheerioAPI,
    element: unknown,
    crawledAt: Date
  ): Article | null {
    const $element = $(element as never);

    const title = this.extractText($element, this.selectors.titleSelector);
    const summary = this.extractText($element, this.selectors.summarySelector);
    const url = this.extractUrl($element, this.selectors.urlSelector);

    if (!title || !url) {
      logger.debug('Skipping article due to missing required fields', {
        hasTitle: !!title,
        hasUrl: !!url
      });
      return null;
    }

    return {
      title: title.trim(),
      summary: summary?.trim() || '',
      url: this.normalizeUrl(url),
      crawledAt
    };
  }

  private extractText($element: CheerioSelection, selector: string): string | null {
    const element = $element.find(selector).first();
    if (element.length === 0) {
      return null;
    }
    let text = element.text().trim();
    text = this.normalizeKoreanText(text);
    return text || null;
  }

  private normalizeKoreanText(text: string): string {
    if (!text) return text;
    
    return text
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\u200b/g, '')
      .replace(/\u200c/g, '')
      .replace(/\u200d/g, '')
      .replace(/\ufeff/g, '')
      .replace(/\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\t/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extractUrl($element: CheerioSelection, selector: string): string | null {
    const element = $element.find(selector).first();
    if (element.length === 0) {
      return null;
    }
    return element.attr('href') || null;
  }

  private normalizeUrl(url: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    if (url.startsWith('//')) {
      return `https:${url}`;
    }
    
    if (url.startsWith('/')) {
      return `https://example-news.com${url}`;
    }
    
    return `https://example-news.com/${url}`;
  }

  static createDefaultSelectors(): ScrapingSelectors {
    return {
      articleContainer: '.article-item',
      titleSelector: '.title',
      summarySelector: '.summary',
      urlSelector: 'a'
    };
  }
}