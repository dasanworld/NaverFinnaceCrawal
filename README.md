# Naver Finance Crawler

[![npm version](https://badge.fury.io/js/naver-finance-crawler.svg)](https://badge.fury.io/js/naver-finance-crawler)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for crawling Korean stock and company information from Naver Finance. Supports both HTTP and stdio transports, making it perfect for integration with Claude and other AI tools.

## Features

- 🏢 **Company Information Crawling**: Get detailed company info by stock code
- 📈 **Popular Stocks**: Crawl top performing stocks from KOSPI/KOSDAQ
- 🌐 **Multiple Transports**: Support for both stdio and HTTP transports
- 🇰🇷 **Korean Support**: Proper handling of Korean character encoding
- 🔧 **CLI Interface**: Easy-to-use command line interface
- 🚀 **MCP Compatible**: Works seamlessly with Claude and other MCP clients

## Installation

```bash
npm install -g naver-finance-crawler
```

## Usage

### As an MCP Server

#### Stdio Transport (Default)
```bash
naver-finance-crawler
# or
naver-finance-crawler --transport stdio
```

#### HTTP Transport
```bash
naver-finance-crawler --transport http --port 5000
```

### Available Tools

#### 1. `crawl_company`
Crawl individual company information by stock code.

**Parameters:**
- `stockCode` (string): 6-digit Korean stock code (e.g., "005930" for Samsung Electronics)

**Example:**
```json
{
  "name": "crawl_company",
  "arguments": {
    "stockCode": "005930"
  }
}
```

#### 2. `crawl_popular_stocks`
Crawl popular (top low-up) stocks with company information.

**Parameters:**
- `sosok` (string, optional): Market type
  - `"0"`: KOSPI (default)
  - `"1"`: KOSDAQ

**Example:**
```json
{
  "name": "crawl_popular_stocks", 
  "arguments": {
    "sosok": "0"
  }
}
```

### Integration with Claude Desktop

Add this to your Claude Desktop MCP settings:

```json
{
  "mcpServers": {
    "naver-finance": {
      "command": "naver-finance-crawler",
      "args": ["--transport", "stdio"]
    }
  }
}
```

### HTTP API Usage

When running in HTTP mode, the server exposes an endpoint at `/mcp`:

```bash
curl -X POST http://localhost:5000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "crawl_company",
      "arguments": {
        "stockCode": "005930"
      }
    }
  }'
```

## Response Format

All responses include Korean text properly encoded and null values converted to 0 for consistency.

### Company Information Response
```json
{
  "success": true,
  "data": {
    "companyName": "삼성전자",
    "stockCode": "005930", 
    "market": "KOSPI",
    "businessSummary": "반도체, 디스플레이 패널 등 제조",
    "mainProducts": ["메모리반도체", "시스템LSI"],
    "corporateGovernance": {
      "ceo": "김기남",
      "employees": 267937,
      "establishedDate": "1969-01-13",
      "headquarters": "경기도 수원시"
    },
    "financialHighlights": {
      "revenue": 279680000000000,
      "operatingProfit": 42186000000000,
      "netProfit": 26951000000000,
      "totalAssets": 427988000000000
    },
    "crawledAt": "2025-10-31T10:30:00.000Z"
  }
}
```

### Popular Stocks Response
```json
{
  "success": true,
  "data": [
    {
      "rank": 1,
      "name": "삼성전자",
      "code": "005930",
      "currentPrice": 71500,
      "changeAmount": 1200,
      "changePercent": 1.71,
      "companyInfo": {
        "companyName": "삼성전자",
        "businessSummary": "...",
        "..."
      }
    }
  ],
  "summary": {
    "total": 50,
    "withCompanyInfo": 50,
    "withoutCompanyInfo": 0
  }
}
```

## CLI Options

- `--transport <stdio|http>`: Transport type (default: stdio)
- `--port <number>`: Port for HTTP transport (default: 5000)

## Development

```bash
# Clone repository
git clone https://github.com/dasanworld/NaverFinnaceCrawal.git
cd NaverFinnaceCrawal

# Install dependencies
pnpm install

# Development mode
pnpm dev:mcp

# Build
pnpm build

# Run tests
pnpm test
```

## Architecture

- **MCP Server**: Built using @modelcontextprotocol/sdk
- **HTTP Client**: Axios with proper Korean encoding (EUC-KR → UTF-8)
- **HTML Parsing**: Cheerio for DOM manipulation
- **CLI**: Commander.js for argument parsing
- **Type Safety**: Full TypeScript support

## Requirements

- Node.js ≥ 18.0.0
- Compatible with MCP protocol

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Support

- [GitHub Issues](https://github.com/dasanworld/NaverFinnaceCrawal/issues)
- [Documentation](https://github.com/dasanworld/NaverFinnaceCrawal#readme)

---

Made with ❤️ for the Korean fintech community