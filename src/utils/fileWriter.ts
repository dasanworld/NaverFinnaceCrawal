import { writeFile, mkdir } from 'fs/promises';
import { dirname } from 'path';
import { Article, CrawlerResult } from '../types/article.js';
import { logger } from './logger.js';

export class FileWriter {
  static async saveArticles(articles: Article[], filePath: string): Promise<void> {
    try {
      await mkdir(dirname(filePath), { recursive: true });
      
      const data = JSON.stringify(articles, null, 2);
      await writeFile(filePath, data, 'utf-8');
      
      logger.info('Articles saved successfully', { 
        filePath, 
        articleCount: articles.length 
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to save articles', { 
        filePath, 
        error: errorMessage 
      });
      throw new Error(`Failed to save articles to ${filePath}: ${errorMessage}`);
    }
  }

  static async saveCrawlerResult(result: CrawlerResult, filePath: string): Promise<void> {
    try {
      await mkdir(dirname(filePath), { recursive: true });
      
      const data = JSON.stringify(result, null, 2);
      await writeFile(filePath, data, 'utf-8');
      
      logger.info('Crawler result saved successfully', { 
        filePath, 
        success: result.success,
        articleCount: result.totalCount 
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to save crawler result', { 
        filePath, 
        error: errorMessage 
      });
      throw new Error(`Failed to save crawler result to ${filePath}: ${errorMessage}`);
    }
  }
}