import { describe, it, expect, beforeEach, vi } from 'vitest';
import axios from 'axios';
import { HttpFetcher } from '../../src/crawler/fetcher.js';
import { CrawlerConfig } from '../../src/types/article.js';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('HttpFetcher', () => {
  let fetcher: HttpFetcher;
  let config: CrawlerConfig;

  beforeEach(() => {
    config = {
      targetUrl: 'https://example-news.com/economy',
      timeout: 5000,
      maxRetries: 3,
      retryDelay: 100
    };
    fetcher = new HttpFetcher(config);
    vi.clearAllMocks();
  });

  describe('fetchPage', () => {
    it('should successfully fetch page content', async () => {
      const mockHtml = '<html><body>Test content</body></html>';
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: mockHtml
      });

      const result = await fetcher.fetchPage('https://example.com');

      expect(result).toBe(mockHtml);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://example.com',
        expect.objectContaining({
          timeout: 5000,
          headers: expect.objectContaining({
            'User-Agent': expect.stringContaining('Mozilla')
          })
        })
      );
    });

    it('should retry on network errors', async () => {
      const mockHtml = '<html><body>Success on retry</body></html>';
      
      mockedAxios.get
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          status: 200,
          data: mockHtml
        });

      const result = await fetcher.fetchPage('https://example.com');

      expect(result).toBe(mockHtml);
      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should handle HTTP 4xx errors', async () => {
      const error = {
        isAxiosError: true,
        response: {
          status: 404,
          statusText: 'Not Found'
        }
      };
      mockedAxios.get.mockRejectedValue(error);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(fetcher.fetchPage('https://example.com/404'))
        .rejects
        .toThrow('Failed to fetch https://example.com/404 after 3 attempts');

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should handle HTTP 5xx errors', async () => {
      const error = {
        isAxiosError: true,
        response: {
          status: 500,
          statusText: 'Internal Server Error'
        }
      };
      mockedAxios.get.mockRejectedValue(error);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(fetcher.fetchPage('https://example.com/500'))
        .rejects
        .toThrow('Failed to fetch https://example.com/500 after 3 attempts');

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should handle timeout errors', async () => {
      const error = {
        isAxiosError: true,
        request: {},
        message: 'timeout of 5000ms exceeded',
        code: 'ECONNABORTED'
      };
      mockedAxios.get.mockRejectedValue(error);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(fetcher.fetchPage('https://example.com'))
        .rejects
        .toThrow('Failed to fetch https://example.com after 3 attempts');

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should respect retry delay', async () => {
      const startTime = Date.now();
      
      mockedAxios.get
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'));
      mockedAxios.isAxiosError.mockReturnValue(false);

      await expect(fetcher.fetchPage('https://example.com'))
        .rejects
        .toThrow();

      const duration = Date.now() - startTime;
      // Should take at least 2 retry delays (100ms each)
      expect(duration).toBeGreaterThanOrEqual(180);
    });

    it('should fail after max retries', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Persistent error'));
      mockedAxios.isAxiosError.mockReturnValue(false);

      await expect(fetcher.fetchPage('https://example.com'))
        .rejects
        .toThrow('Failed to fetch https://example.com after 3 attempts');

      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should handle non-axios errors', async () => {
      const error = new Error('Some other error');
      mockedAxios.get.mockRejectedValue(error);
      mockedAxios.isAxiosError.mockReturnValue(false);

      await expect(fetcher.fetchPage('https://example.com'))
        .rejects
        .toThrow('Failed to fetch https://example.com after 3 attempts');
    });

    it('should set correct request headers', async () => {
      const mockHtml = '<html></html>';
      mockedAxios.get.mockResolvedValueOnce({
        status: 200,
        data: mockHtml
      });

      await fetcher.fetchPage('https://example.com');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://example.com',
        expect.objectContaining({
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          },
          timeout: 5000,
          validateStatus: expect.any(Function)
        })
      );
    });
  });
});