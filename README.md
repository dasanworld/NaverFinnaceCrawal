# Naver Finance Crawler

[![npm version](https://badge.fury.io/js/naver-finance-crawler.svg)](https://badge.fury.io/js/naver-finance-crawler)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for crawling Korean stock and company information from Naver Finance. Supports both HTTP and stdio transports, making it perfect for integration with Claude and other AI tools.

## Features

- 🏢 **Company Information Crawling**: Get detailed company info by stock code (6-digit Korean stock codes)
- 📈 **KOSPI Popular Stocks**: Crawl top 10 performing stocks from KOSPI market
- 📊 **KOSDAQ Popular Stocks**: Crawl top 10 performing stocks from KOSDAQ market
- 🌐 **Multiple Transports**: Support for both stdio and HTTP transports
- 🇰🇷 **Korean Support**: Proper handling of Korean character encoding (EUC-KR → UTF-8)
- 🔧 **CLI Interface**: Easy-to-use command line interface
- 🚀 **MCP Compatible**: Works seamlessly with Claude and other MCP clients
- ⚡ **Latest MCP SDK**: Built with MCP SDK v1.17.5 for enhanced compatibility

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

#### 1. `crawl_pop_KOSPI`
Crawl top 10 popular rising stocks from KOSPI market.

**Parameters:** None required

**Example:**
```json
{
  "name": "crawl_pop_KOSPI"
}
```

#### 2. `crawl_pop_KOSDAQ`
Crawl top 10 popular rising stocks from KOSDAQ market.

**Parameters:** None required

**Example:**
```json
{
  "name": "crawl_pop_KOSDAQ"
}
```

#### 3. `crawl_compay`
Crawl detailed company information by stock code.

**Parameters:**
- `stockCode` (string): 6-digit Korean stock code (e.g., "005930" for Samsung Electronics)

**Example:**
```json
{
  "name": "crawl_compay",
  "arguments": {
    "stockCode": "005930"
  }
}
```

## Integration with AI Tools

**⚠️ Prerequisites:** Before configuring any IDE integration, make sure to install the package globally:

```bash
npm install -g naver-finance-crawler
```

### Claude Desktop

Add this to your Claude Desktop MCP settings (`claude_desktop_config.json`):

**Location:**
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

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

### Cursor IDE

1. **Install the MCP extension** for Cursor
2. **Add server configuration** in your workspace settings (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "naver-finance": {
      "command": "naver-finance-crawler",
      "args": ["--transport", "stdio"],
      "env": {}
    }
  }
}
```

3. **Restart Cursor** to load the MCP server

### Zed Editor

Add to your Zed settings (`~/.config/zed/settings.json`):

```json
{
  "experimental": {
    "mcp": {
      "servers": {
        "naver-finance": {
          "command": "naver-finance-crawler",
          "args": ["--transport", "stdio"]
        }
      }
    }
  }
}
```

### Continue.dev (VS Code Extension)

1. **Install Continue.dev extension** in VS Code
2. **Configure MCP server** in Continue config (`~/.continue/config.json`):

```json
{
  "mcp": {
    "servers": {
      "naver-finance": {
        "command": "naver-finance-crawler",
        "args": ["--transport", "stdio"]
      }
    }
  }
}
```

### Custom Integration (Any MCP Client)

#### Stdio Transport
```bash
# Start the server
naver-finance-crawler --transport stdio

# Send JSON-RPC requests via stdin
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}' | naver-finance-crawler
```

#### HTTP Transport
```bash
# Start HTTP server
naver-finance-crawler --transport http --port 5000

# Make HTTP requests
curl -X POST http://localhost:5000/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}'
```

### Aider (AI Pair Programming)

```bash
# Use with Aider CLI
aider --mcp-server naver-finance-crawler
```

### Windsurf IDE (Codeium)

1. **Open Windsurf IDE settings**
2. **Navigate to Extensions → MCP**
3. **Add new MCP server**:
   - **Name**: `naver-finance`
   - **Command**: `naver-finance-crawler`
   - **Args**: `["--transport", "stdio"]`

### Replit Agent

Add to your Replit configuration (`.replit`):

```toml
[mcp]
  [mcp.servers.naver-finance]
  command = "naver-finance-crawler"
  args = ["--transport", "stdio"]
```

### Bolt.new / StackBlitz

In your project settings, add MCP server configuration:

```json
{
  "mcp": {
    "servers": {
      "naver-finance": {
        "command": "npx",
        "args": ["naver-finance-crawler", "--transport", "stdio"]
      }
    }
  }
}
```

### Sourcegraph Cody

Add to Cody extension settings (`cody.json`):

```json
{
  "mcp": {
    "servers": {
      "naver-finance": {
        "command": "naver-finance-crawler",
        "args": ["--transport", "stdio"]
      }
    }
  }
}
```

### TabNine

Configure in TabNine settings:

```json
{
  "mcp_servers": [
    {
      "name": "naver-finance",
      "command": "naver-finance-crawler",
      "args": ["--transport", "stdio"]
    }
  ]
}
```

### Custom Integrations

#### Docker Container
```dockerfile
FROM node:18-alpine
RUN npm install -g naver-finance-crawler
EXPOSE 5000
CMD ["naver-finance-crawler", "--transport", "http", "--port", "5000"]
```

```bash
# Build and run
docker build -t naver-finance-mcp .
docker run -p 5000:5000 naver-finance-mcp
```

#### Systemd Service (Linux)
```ini
# /etc/systemd/system/naver-finance-mcp.service
[Unit]
Description=Naver Finance MCP Server
After=network.target

[Service]
Type=simple
User=nodejs
ExecStart=/usr/bin/naver-finance-crawler --transport http --port 5000
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable naver-finance-mcp
sudo systemctl start naver-finance-mcp
```

### MCP Client Libraries

#### Python
```python
from mcp import Client
import subprocess

# Start MCP server process
process = subprocess.Popen(
    ["naver-finance-crawler", "--transport", "stdio"],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE
)

client = Client(process.stdin, process.stdout)
result = await client.call_tool("crawl_company", {"stockCode": "005930"})
```

#### Node.js
```javascript
import { spawn } from 'child_process';
import { McpClient } from '@modelcontextprotocol/client';

const serverProcess = spawn('naver-finance-crawler', ['--transport', 'stdio']);
const client = new McpClient(serverProcess.stdin, serverProcess.stdout);

const result = await client.callTool('crawl_company', { stockCode: '005930' });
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
      "rateOfChangeFromLow": "19.70%",
      "name": "코아스",
      "code": "071950",
      "currentPrice": 4040,
      "priceChange": {
        "direction": "up",
        "value": 0
      },
      "dailyRateOfChange": "+20.24%",
      "openingPrice": 3375,
      "highPrice": 4265,
      "lowPrice": 3375,
      "volume": 1428602,
      "per": -0.78,
      "roe": -146.02,
      "companyInfo": {
        "companyName": "코아스 071950",
        "stockCode": "071950",
        "market": "071950 날짜 2025.10.31 기준(KRX 장마감) 실시간 기업개요 기업개요 동사는 1992년 설립되어 2005년 유가증권시장에 상장된 사무용 가구 전문 제조기업임. 실내칸",
        "businessSummary": "",
        "mainProducts": [],
        "corporateGovernance": {
          "ceo": null,
          "employees": null,
          "establishedDate": null,
          "headquarters": null
        },
        "financialHighlights": {
          "revenue": null,
          "operatingProfit": null,
          "netProfit": null,
          "totalAssets": null
        },
        "crawledAt": "2025-10-31T14:29:47.196Z"
      }
    }
  ],
  "summary": {
    "total": 30,
    "returned": 10,
    "market": "KOSPI",
    "crawledAt": "2025-10-31T14:30:20.936Z"
  }
}
```

## CLI Options

- `--transport <stdio|http>`: Transport type (default: stdio)
- `--port <number>`: Port for HTTP transport (default: 5000)

## Development

```bash
# Clone repository
git clone https://github.com/dasanworld/NaverFinnaceCrawl.git
cd NaverFinnaceCrawl

# Install dependencies
pnpm install

# Development mode
pnpm dev:mcp

# Build
pnpm build

# Run tests
pnpm test

# Validate (typecheck + lint + test)
pnpm validate

# Format code
pnpm format

# Clean build artifacts
pnpm clean
```

### Recent Changes (v1.0.1)

- ✅ **MCP SDK v1.17.5**: Updated for enhanced keyValidator compatibility
- ✅ **Bug Fixes**: Resolved undici File error and keyValidator parsing issues
- ✅ **Performance**: Limited popular stocks list to maximum 30 items
- ✅ **Installation**: Added prerequisites warning for global package installation
- ✅ **CLI**: Enhanced error handling and logging

### Project Structure

```
src/
├── mcp-server.ts          # Main MCP server with tool definitions
├── server.ts              # HTTP API server
├── companyCrawler.ts      # Individual company information crawler
├── topLowUpCrawler.ts     # Popular stocks crawler with company info
├── crawler/
│   ├── companyFetcher.ts  # Company data fetching logic
│   ├── companyScraper.ts  # Company HTML scraping
│   ├── topLowUpFetcher.ts # Popular stocks fetching
│   ├── topLowUpScraper.ts # Popular stocks HTML scraping
│   ├── fetcher.ts         # Base HTTP client with Korean encoding
│   └── scraper.ts         # Base HTML scraping utilities
├── types/
│   └── article.ts         # TypeScript type definitions
└── utils/
    ├── logger.ts          # Logging utilities
    └── fileWriter.ts      # File output utilities
```

## Architecture

- **MCP Server**: Built using @modelcontextprotocol/sdk v1.17.5
- **HTTP Client**: Axios with proper Korean encoding (EUC-KR → UTF-8)
- **HTML Parsing**: Cheerio for DOM manipulation
- **CLI**: Commander.js for argument parsing
- **Schema Validation**: Zod for runtime type validation
- **Type Safety**: Full TypeScript support with strict mode
- **Package Manager**: pnpm with workspace support

## Requirements

- Node.js ≥ 18.0.0
- pnpm ≥ 8.0.0 (recommended package manager)
- Compatible with MCP protocol v1.0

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