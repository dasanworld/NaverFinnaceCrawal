import axios, { AxiosError } from 'axios';
import pkg from 'iconv-lite';
const { decode } = pkg;
import { CompanyCrawlerConfig } from '../types/article.js';
import { logger } from '../utils/logger.js';

export class CompanyFetcher {
  private config: CompanyCrawlerConfig;

  constructor(config: CompanyCrawlerConfig) {
    this.config = config;
  }

  async fetchCompanyPage(stockCode: string): Promise<string> {
    const url = this.buildCompanyUrl(stockCode);
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        logger.debug('Fetching company page', { url, stockCode, attempt });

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

        logger.info('Company page fetched successfully', {
          url,
          stockCode,
          statusCode: response.status,
          contentLength: decodedData.length,
          attempt
        });

        return decodedData;

      } catch (error) {
        lastError = this.handleFetchError(error, url, stockCode, attempt);

        if (attempt < this.config.maxRetries) {
          logger.warn('Retrying company page fetch after delay', {
            url,
            stockCode,
            attempt,
            delay: this.config.retryDelay
          });
          await this.delay(this.config.retryDelay);
        }
      }
    }

    const errorMessage = `Failed to fetch company page for stock code ${stockCode} after ${this.config.maxRetries} attempts`;
    logger.error(errorMessage, {
      lastError: lastError?.message,
      maxRetries: this.config.maxRetries,
      stockCode
    });

    throw new Error(errorMessage);
  }

  private buildCompanyUrl(stockCode: string): string {
    if (!/^\d{6}$/.test(stockCode)) {
      throw new Error(`Invalid stock code format: ${stockCode}. Expected 6 digits.`);
    }

    return `${this.config.baseUrl}?code=${stockCode}`;
  }

  private handleFetchError(error: unknown, url: string, stockCode: string, attempt: number): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;

      if (axiosError.response) {
        const statusCode = axiosError.response.status;
        const errorMsg = `HTTP ${statusCode} error for company page ${stockCode}`;

        logger.error('HTTP error occurred while fetching company page', {
          url,
          stockCode,
          statusCode,
          statusText: axiosError.response.statusText,
          attempt
        });

        return new Error(errorMsg);
      } else if (axiosError.request) {
        const errorMsg = `Network error for company page ${stockCode}: ${axiosError.message}`;

        logger.error('Network error occurred while fetching company page', {
          url,
          stockCode,
          message: axiosError.message,
          code: axiosError.code,
          attempt
        });

        return new Error(errorMsg);
      }
    }

    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Unknown error occurred while fetching company page', {
      url,
      stockCode,
      error: errorMsg,
      attempt
    });

    return new Error(`Unknown error for company page ${stockCode}: ${errorMsg}`);
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static createDefaultConfig(): CompanyCrawlerConfig {
    return {
      baseUrl: 'https://finance.naver.com/item/coinfo.naver',
      timeout: 15000,
      maxRetries: 3,
      retryDelay: 2000
    };
  }
}