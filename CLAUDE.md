# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Naver Finance Crawler** is a TypeScript-based web crawler for extracting economic news articles from Naver Finance. It provides a modular architecture with separate concerns for HTTP fetching, HTML parsing, and file output.

## Commands

### Development
- `pnpm dev` - Run the crawler directly with tsx (no build step required)
- `pnpm build` - Compile TypeScript to JavaScript in `/dist`
- `pnpm start` - Run compiled JavaScript from dist/

### Testing
- `pnpm test` - Run all unit and integration tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report (generates HTML report in coverage/)
- Run single test: `pnpm test tests/unit/fetcher.test.ts`

### Code Quality
- `pnpm lint` - Run ESLint on src/ directory
- `pnpm lint:fix` - Automatically fix linting issues
- `pnpm clean` - Remove dist/ directory

## Architecture

### Core Structure

```
src/
├── index.ts                 # Main entry point with NewsCrawler class
├── crawler/
│   ├── fetcher.ts          # HttpFetcher - handles HTTP requests with retry logic
│   └── scraper.ts          # HtmlScraper - parses HTML and extracts articles using Cheerio
├── types/
│   └── article.ts          # Type definitions (Article, CrawlerConfig, etc)
└── utils/
    ├── logger.ts           # Logger singleton - structured logging with levels
    └── fileWriter.ts       # FileWriter - saves articles and results to JSON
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
- Package manager: pnpm@8.12.0 (strict lockfile)
- Private class members (e.g., `private config` in HttpFetcher) require accessor pattern for tests
- File paths use `.js` extensions in import statements (ESM requirement)

### ESLint Rules to Follow
- Prefer nullish coalescing (`??`) over OR (`||`)
- Prefer optional chaining (`?.`)
- Use const by default, no var
- Object shorthand required
- Template literals over string concatenation
- No unused variables or parameters

## Git Repository Status

Not yet a git repository - initialize if needed for version control.
