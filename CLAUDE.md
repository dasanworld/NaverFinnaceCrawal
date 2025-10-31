# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Naver Finance Crawler** is a TypeScript-based web crawler for extracting economic news articles from Naver Finance. It provides a modular architecture with separate concerns for HTTP fetching, HTML parsing, and file output.

## Commands

### Development
- `pnpm dev` - Run the news crawler with tsx (no build step required)
- `pnpm dev:api` - Run Express API server with tsx
- `pnpm build` - Compile TypeScript to JavaScript in `/dist`
- `pnpm start` - Run compiled news crawler from dist/
- `pnpm start:api` - Run compiled API server from dist/

### Testing
- `pnpm test` - Run all unit and integration tests
- `pnpm test:run` - Run tests once (non-watch mode)
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report (generates HTML report in coverage/)
- Run single test: `pnpm test tests/unit/fetcher.test.ts`

### Code Quality
- `pnpm lint` - Run ESLint on src/ directory
- `pnpm lint:fix` - Automatically fix linting issues
- `pnpm format` - Format code with Prettier
- `pnpm typecheck` - Run TypeScript type checking without emitting
- `pnpm validate` - Run typecheck, lint, and tests (CI-like validation)
- `pnpm clean` - Remove dist/ and coverage/ directories

## Architecture

### Core Structure

```
src/
├── index.ts                    # News crawler entry point
├── server.ts                   # Express API server for company crawling
├── companyCrawler.ts           # CompanyCrawler - orchestrates company info crawling
├── crawler/
│   ├── fetcher.ts             # HttpFetcher - HTTP requests with retry logic
│   ├── scraper.ts             # HtmlScraper - parses news articles
│   ├── companyFetcher.ts       # CompanyFetcher - fetches company pages
│   └── companyScraper.ts       # CompanyScraper - parses company info
├── types/
│   └── article.ts             # Type definitions for all data structures
└── utils/
    ├── logger.ts              # Logger singleton - structured logging
    └── fileWriter.ts          # FileWriter - saves to JSON
```

### Main Components

**NewsCrawler** (src/index.ts) - Orchestrates the crawling workflow:
- Accepts `CrawlerConfig` (URL, timeout, retries) and optional `ScrapingSelectors`
- Calls `HttpFetcher.fetchPage()` to get HTML
- Calls `HtmlScraper.parseArticles()` to extract data
- Returns `CrawlerResult` containing articles, counts, and metadata

**HttpFetcher** (src/crawler/fetcher.ts) - HTTP client with resilience:
- Uses axios with configurable timeout and retry logic
- Implements exponential backoff via `retryDelay`
- Handles HTTP errors, network errors, and unknown errors
- Sets User-Agent header for web scraping

**HtmlScraper** (src/crawler/scraper.ts) - HTML parsing with Cheerio:
- Takes CSS selectors for article container and article fields
- `parseArticles()` iterates through DOM elements
- `extractArticleData()` pulls title, summary, and URL
- `normalizeUrl()` converts relative URLs to absolute
- Provides default selectors via `createDefaultSelectors()`

**Logger** (src/utils/logger.ts) - Structured logging:
- Singleton pattern with configurable log levels (error, warn, info, debug)
- Formats logs with timestamp, level, message, and context (JSON)
- Routes error/warn to console.error/warn, others to console.log

**FileWriter** (src/utils/fileWriter.ts) - File I/O:
- Static methods for saving articles and crawler results
- Creates directories recursively
- Outputs formatted JSON with 2-space indentation

**CompanyCrawler** (src/companyCrawler.ts) - Company information crawling:
- `crawlCompany(stockCode)` - Crawl single company by stock code
- `crawlMultipleCompanies(stockCodes)` - Batch crawl with 1s delay between requests
- Static save methods for results
- Handles errors gracefully with detailed logging

**Express API Server** (src/server.ts) - RESTful API for company crawling:
- `GET /api/company/:code` - Crawl single company, returns CompanyInfo
- `POST /api/companies` - Batch crawl (max 10 codes), request body: `{ codes: string[] }`
- `GET /health` - Health check endpoint
- Returns consistent JSON response format with `success` flag
- Implements error handling middleware and request logging

## API Examples

```bash
# Single company crawl
curl http://localhost:3000/api/company/005930

# Batch crawl
curl -X POST http://localhost:3000/api/companies \
  -H "Content-Type: application/json" \
  -d '{ "codes": ["005930", "000660", "035420"] }'

# Health check
curl http://localhost:3000/health
```

## Development Notes

### TypeScript Configuration
- Strict mode enabled with strict null checks
- No implicit any, unused locals, or unused parameters
- ESNext modules with Node resolution
- Alias `@` points to src/ directory (configured in vitest.config.ts)

### Testing
- Framework: Vitest (modern test runner compatible with Jest syntax)
- Unit tests in `tests/unit/` using vi.mock() for mocking axios
- Integration tests in `tests/integration/`
- Mocking pattern: `vi.mock('axios')` then `vi.mocked(axios)`

### Important Implementation Details
- Uses ES modules (type: "module" in package.json)
- Node 18+ required
- Package manager: pnpm@8.12.0
- Private class members require accessor pattern for tests
- File paths use `.js` extensions in import statements (ESM requirement)
- Express server runs on port 3000 by default (configurable via PORT env var)
- Batch crawling includes 1-second delay between requests to avoid overwhelming target server
- API enforces max 10 stock codes per batch request

### ESLint Rules to Follow
- Prefer nullish coalescing (`??`) over OR (`||`)
- Prefer optional chaining (`?.`)
- Use const by default, no var
- Object shorthand required
- Template literals over string concatenation
- No unused variables or parameters

## Dependencies

### Runtime
- `axios` - HTTP client for fetching web pages
- `cheerio` - jQuery-like DOM parsing library
- `express` - Web framework for API server

### Development
- `typescript` - TypeScript compiler
- `tsx` - Execute TypeScript files directly
- `vitest` - Modern test runner
- `eslint` - Code linting
- `prettier` - Code formatting
- `@types/*` - TypeScript type definitions
