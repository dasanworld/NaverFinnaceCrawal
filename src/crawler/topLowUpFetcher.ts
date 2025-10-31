import axios, { AxiosError } from 'axios';
import pkg from 'iconv-lite';
const { decode } = pkg;
import { TopLowUpCrawlerConfig } from '../types/article.js';
import { logger } from '../utils/logger.js';

export class TopLowUpFetcher {
  private config: TopLowUpCrawlerConfig;

  constructor(config: TopLowUpCrawlerConfig) {
    this.config = config;
  }

  async fetchTopLowUpPage(): Promise<string> {
    const url = this.buildUrl();
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        logger.debug('Fetching top low up page', { url, sosok: this.config.sosok, attempt });

        const response = await axios.get(url, {
          timeout: this.config.timeout,
          responseType: 'arraybuffer',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
          },
          validateStatus: (status) => status >= 200 && status < 300
        });

        const decodedData = decode(Buffer.from(response.data), 'euc-kr');

        logger.info('Top low up page fetched successfully', {
          url,
          sosok: this.config.sosok,
          statusCode: response.status,
          contentLength: decodedData.length,
          attempt
        });

        return decodedData;

      } catch (error) {
        lastError = this.handleFetchError(error, url, attempt);

        if (attempt < this.config.maxRetries) {
          logger.warn('Retrying top low up page fetch after delay', {
            url,
            sosok: this.config.sosok,
            attempt,
            delay: this.config.retryDelay
          });
          await this.delay(this.config.retryDelay);
        }
      }
    }

    const errorMessage = `Failed to fetch top low up page (sosok=${this.config.sosok}) after ${this.config.maxRetries} attempts`;
    logger.error(errorMessage, {
      lastError: lastError?.message,
      maxRetries: this.config.maxRetries,
      sosok: this.config.sosok
    });

    throw new Error(errorMessage);
  }

  private buildUrl(): string {
    return `${this.config.baseUrl}?sosok=${this.config.sosok}`;
  }

  private handleFetchError(error: unknown, url: string, attempt: number): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.response) {
        const statusCode = axiosError.response.status;
        const errorMsg = `HTTP ${statusCode} error for top low up page`;

        logger.error('HTTP error occurred while fetching top low up page', {
          url,
          statusCode,
          statusText: axiosError.response.statusText,
          attempt
        });

        return new Error(errorMsg);
      } else if (axiosError.request) {
        const errorMsg = `Network error for top low up page: ${axiosError.message}`;

        logger.error('Network error occurred while fetching top low up page', {
          url,
          message: axiosError.message,
          code: axiosError.code,
          attempt
        });

        return new Error(errorMsg);
      }
    }

    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Unknown error occurred while fetching top low up page', {
      url,
      error: errorMsg,
      attempt
    });

    return new Error(`Unknown error for top low up page: ${errorMsg}`);
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static createDefaultConfig(sosok: '0' | '1'): TopLowUpCrawlerConfig {
    return {
      baseUrl: 'https://finance.naver.com/sise/sise_low_up.naver',
      sosok,
      timeout: 15000,
      maxRetries: 3,
      retryDelay: 2000
    };
  }
}
