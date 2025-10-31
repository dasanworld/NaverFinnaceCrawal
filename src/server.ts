import express, { Express, Request, Response, NextFunction } from 'express';
import { CompanyCrawler } from './companyCrawler.js';
import { TopLowUpCrawlerWithCompany } from './topLowUpCrawler.js';
import { logger } from './utils/logger.js';
import { CompanyCrawlerResult } from './types/article.js';

const app: Express = express();
const PORT = process.env['PORT'] ?? 3000;

const jsonReplacer = (_key: string, value: unknown) => {
  if (value === null) {
    return 0;
  }
  return value;
};

app.use(express.json({ limit: '50mb' }));

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  logger.info(`${req.method} ${req.path}`, {
    body: req.body,
    query: req.query
  });
  next();
});

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/company/top_low_up', async (req: Request, res: Response) => {
  const sosokParam = req.query['sosok'] as string | undefined;
  const sosok: '0' | '1' = (sosokParam === '0' || sosokParam === '1') ? sosokParam : '0';

  try {
    logger.info('Crawling top low up companies', { sosok });

    const crawler = new TopLowUpCrawlerWithCompany();
    const stocks = await crawler.crawl(sosok);

    const responseData = {
      success: true,
      data: stocks,
      summary: {
        total: stocks.length,
        withCompanyInfo: stocks.filter(s => s.companyInfo).length,
        withoutCompanyInfo: stocks.filter(s => !s.companyInfo).length
      },
      crawledAt: new Date()
    };
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(responseData, jsonReplacer, 2));
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Top low up crawling failed', {
      sosok,
      error: errorMessage
    });

    const responseData = {
      success: false,
      error: 'Failed to crawl top low up companies',
      message: errorMessage
    };
    res.status(500).set('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(responseData, jsonReplacer, 2));
  }
});

app.get('/api/company/:code', async (req: Request, res: Response) => {
  const { code } = req.params;

  if (!code || code.trim() === '') {
    res.status(400).json({
      success: false,
      error: 'Stock code is required'
    });
    return;
  }

  try {
    logger.info('Crawling company', { stockCode: code });

    const crawler = new CompanyCrawler();
    const result: CompanyCrawlerResult = await crawler.crawlCompany(code);

    if (result.success) {
      const responseData = {
        success: true,
        data: result.companyInfo,
        crawledAt: result.crawledAt
      };
      res.set('Content-Type', 'application/json; charset=utf-8');
      res.send(JSON.stringify(responseData, jsonReplacer, 2));
    } else {
      const responseData = {
        success: false,
        error: 'Failed to crawl company information',
        errors: result.errors,
        crawledAt: result.crawledAt
      };
      res.status(404).set('Content-Type', 'application/json; charset=utf-8');
      res.send(JSON.stringify(responseData, jsonReplacer, 2));
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Company crawling failed', {
      stockCode: code,
      error: errorMessage
    });

    const responseData = {
      success: false,
      error: 'Internal server error',
      message: errorMessage
    };
    res.status(500).set('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(responseData, jsonReplacer, 2));
  }
});

app.post('/api/companies', async (req: Request, res: Response) => {
  const { codes } = req.body as { codes?: string[] };

  if (!codes || !Array.isArray(codes) || codes.length === 0) {
    res.status(400).json({
      success: false,
      error: 'Array of stock codes is required'
    });
    return;
  }

  if (codes.length > 10) {
    res.status(400).json({
      success: false,
      error: 'Maximum 10 stock codes per request'
    });
    return;
  }

  try {
    logger.info('Batch crawling companies', { codes, count: codes.length });

    const crawler = new CompanyCrawler();
    const results = await crawler.crawlMultipleCompanies(codes);

    const successCount = results.filter(r => r.success).length;

    const responseData = {
      success: true,
      data: results,
      summary: {
        total: codes.length,
        successful: successCount,
        failed: codes.length - successCount
      },
      crawledAt: new Date()
    };
    res.set('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(responseData, jsonReplacer, 2));
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Batch company crawling failed', {
      codesCount: codes.length,
      error: errorMessage
    });

    const responseData = {
      success: false,
      error: 'Internal server error',
      message: errorMessage
    };
    res.status(500).set('Content-Type', 'application/json; charset=utf-8');
    res.send(JSON.stringify(responseData, jsonReplacer, 2));
  }
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not found'
  });
});

app.use((err: Error, _req: Request, res: Response) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });

  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  console.log(`🚀 API server started at http://localhost:${PORT}`);
  console.log(`📝 GET /api/company/:code - Crawl single company`);
  console.log(`📋 POST /api/companies - Crawl multiple companies`);
  console.log(`📊 GET /api/company/top_low_up - Crawl top low-up stocks with company info`);
  console.log(`❤️  GET /health - Health check`);
});

process.on('SIGINT', () => {
  logger.info('Shutting down server');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
