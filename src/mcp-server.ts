#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "http";
import { Command } from "commander";
import { CompanyCrawler } from './companyCrawler.js';
import { TopLowUpCrawlerWithCompany } from './topLowUpCrawler.js';
import { logger } from './utils/logger.js';

// Simple test server based on MCP SDK example
const server = new McpServer({
  name: "naver-finance-crawler",
  version: "1.0.0",
});

/** Default HTTP server port */
const DEFAULT_PORT = 5000;

// Parse CLI arguments using commander
const program = new Command()
  .option("--transport <stdio|http>", "transport type", "stdio")
  .option("--port <number>", "port for HTTP transport", DEFAULT_PORT.toString())
  .allowUnknownOption()
  .parse(process.argv);

const cliOptions = program.opts<{
  transport: string;
  port: string;
}>();

// Validate transport option
const allowedTransports = ["stdio", "http"];
if (!allowedTransports.includes(cliOptions.transport)) {
  console.error(
    `Invalid --transport value: '${cliOptions.transport}'. Must be one of: stdio, http.`
  );
  process.exit(1);
}

// Transport configuration
const TRANSPORT_TYPE = (cliOptions.transport || "stdio") as "stdio" | "http";

// Disallow incompatible flags based on transport
const passedPortFlag = process.argv.includes("--port");

if (TRANSPORT_TYPE === "stdio" && passedPortFlag) {
  console.error("The --port flag is not allowed when using --transport stdio.");
  process.exit(1);
}

// HTTP port configuration
const CLI_PORT = (() => {
  const parsed = parseInt(cliOptions.port, 10);
  return isNaN(parsed) ? undefined : parsed;
})();

// Register tools based on MCP SDK examples - simplified
server.registerTool('crawl_popular_stocks', {
  title: 'Crawl Popular Stocks',
  description: 'Crawl popular (top low-up) stocks with company information from Naver Finance'
}, async (args: any) => {
  const sosok = args.sosok || "0";

  logger.info('MCP: Crawling popular stocks', { sosok });

  const crawler = new TopLowUpCrawlerWithCompany();
  const stocks = await crawler.crawl(sosok);

  const responseData = {
    success: true,
    data: stocks.slice(0, 10), // 상위 10개만 반환
    summary: {
      total: stocks.length,
      requested: 10,
      withCompanyInfo: stocks.slice(0, 10).filter(s => s.companyInfo).length,
      withoutCompanyInfo: stocks.slice(0, 10).filter(s => !s.companyInfo).length
    },
    crawledAt: new Date()
  };

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(responseData, null, 2)
      }
    ]
  };
});

server.registerTool('crawl_company', {
  title: 'Crawl Company',
  description: 'Crawl individual company information by stock code from Naver Finance'
}, async (args: any) => {
  const stockCode = args.stockCode;

  logger.info('MCP: Crawling company', { stockCode });

  const crawler = new CompanyCrawler();
  const result = await crawler.crawlCompany(stockCode);

  let responseData;
  if (result.success) {
    responseData = {
      success: true,
      data: result.companyInfo,
      crawledAt: result.crawledAt
    };
  } else {
    responseData = {
      success: false,
      error: 'Failed to crawl company information',
      errors: result.errors,
      crawledAt: result.crawledAt
    };
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(responseData, null, 2)
      }
    ]
  };
});

async function main() {
  const transportType = TRANSPORT_TYPE;

  if (transportType === "http") {
    // Get initial port from environment or use default
    const initialPort = CLI_PORT ?? DEFAULT_PORT;
    let actualPort = initialPort;

    // Set up HTTP server
    const httpServer = createServer(async (req, res) => {
      const pathname = new URL(req.url || "/", "http://localhost").pathname;

      try {
        if (pathname === "/mcp" && req.method === "POST") {
          // Use the global server instance
          const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
            enableJsonResponse: true,
          });

          res.on("close", () => {
            transport.close();
          });

          await server.connect(transport);
          await transport.handleRequest(req, res);
        } else {
          res.writeHead(404, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Not found", status: 404 }));
        }
      } catch (error) {
        console.error("Error handling request:", error);
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Internal Server Error", status: 500 }));
        }
      }
    });

    // Function to attempt server listen with port fallback
    const startServer = (port: number, maxAttempts = 10) => {
      httpServer.once("error", (err: NodeJS.ErrnoException) => {
        if (err.code === "EADDRINUSE" && port < initialPort + maxAttempts) {
          console.warn(`Port ${port} is in use, trying port ${port + 1}...`);
          startServer(port + 1, maxAttempts);
        } else {
          console.error(`Failed to start server: ${err.message}`);
          process.exit(1);
        }
      });

      httpServer.listen(port, () => {
        actualPort = port;
        console.error(
          `Naver Finance Crawler MCP Server running on ${transportType.toUpperCase()} at http://localhost:${actualPort}/mcp`
        );
      });
    };

    // Start the server with initial port
    startServer(initialPort);
  } else {
    // Stdio transport - use the global server instance
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error(`Naver Finance Crawler MCP Server running on stdio`);
  }
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});