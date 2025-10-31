import axios, { AxiosResponse, AxiosError } from 'axios';
import { CrawlerConfig } from '../types/article.js';
import { logger } from '../utils/logger.js';

export class HttpFetcher {
  private config: CrawlerConfig;

  constructor(config: CrawlerConfig) {
    this.config = config;
  }

  async fetchPage(url: string): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        logger.debug('Fetching page', { url, attempt });

        const response: AxiosResponse<string> = await axios.get(url, {
          timeout: this.config.timeout,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          },
          validateStatus: (status) => status >= 200 && status < 300
        });

        logger.info('Page fetched successfully', { 
          url, 
          statusCode: response.status,
          contentLength: response.data.length,
          attempt 
        });

        return response.data;

      } catch (error) {
        lastError = this.handleFetchError(error, url, attempt);

        if (attempt < this.config.maxRetries) {
          logger.warn('Retrying after delay', { 
            url, 
            attempt, 
            delay: this.config.retryDelay 
          });
          await this.delay(this.config.retryDelay);
        }
      }
    }

    const errorMessage = `Failed to fetch ${url} after ${this.config.maxRetries} attempts`;
    logger.error(errorMessage, { 
      lastError: lastError?.message,
      maxRetries: this.config.maxRetries 
    });
    
    throw new Error(errorMessage);
  }

  private handleFetchError(error: unknown, url: string, attempt: number): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.response) {
        const statusCode = axiosError.response.status;
        const errorMsg = `HTTP ${statusCode} error for ${url}`;
        
        logger.error('HTTP error occurred', {
          url,
          statusCode,
          statusText: axiosError.response.statusText,
          attempt
        });
        
        return new Error(errorMsg);
      } else if (axiosError.request) {
        const errorMsg = `Network error for ${url}: ${axiosError.message}`;
        
        logger.error('Network error occurred', {
          url,
          message: axiosError.message,
          code: axiosError.code,
          attempt
        });
        
        return new Error(errorMsg);
      }
    }

    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Unknown error occurred', {
      url,
      error: errorMsg,
      attempt
    });
    
    return new Error(`Unknown error for ${url}: ${errorMsg}`);
  }

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}