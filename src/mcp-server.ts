#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "http";
import { Command } from "commander";
import { z } from "zod"; // Zod 스키마 라이브러리
import { TopLowUpCrawlerWithCompany } from "./topLowUpCrawler.js"; // 인기 종목 크롤러
import { CompanyCrawler } from "./companyCrawler.js"; // 개별 종목 크롤러
import { logger } from "./utils/logger.js"; // 로깅 유틸리티 (존재하지 않으면 console 사용)

type PopularMarketCode = "0" | "1";

interface PopularStocksSummary {
  total: number;
  returned: number;
  market: string;
  crawledAt: string;
}

interface PopularStocksPayload {
  success: true;
  data: any[];
  summary: PopularStocksSummary;
}

interface PopularStocksErrorPayload {
  success: false;
  error: string;
  details: string;
  timestamp: string;
}

interface ToolCallResult extends Record<string, unknown> {
  content: Array<{
    type: "text";
    text: string;
  }>;
  isError: boolean;
}

// MCP 서버 초기화
const server: McpServer = new McpServer({
  name: "naver-finance-mcp",
  version: "1.0.0",
  capabilities: {
    tools: {}, // 도구 지원 활성화
  },
});

// CLI 옵션 파싱
const program: Command = new Command()
  .option("--transport <stdio|http>", "전송 방식: stdio (기본) 또는 http", "stdio")
  .option("--port <number>", "HTTP 포트 (기본: 5000)", "5000")
  .parse(process.argv);

const options = program.opts<{
  transport: string;
  port: string;
}>();

const transportType: "stdio" | "http" = options.transport as "stdio" | "http";
const port: number = parseInt(options.port, 10) || 5000;

/**
 * 공통 인기 종목 크롤링 로직: 시장 코드에 따라 데이터를 수집하고 MCP 표준 응답을 생성한다.
 * @param marketCode 네이버 파이낸스 시장 코드 ("0": 코스피, "1": 코스닥)
 * @param marketLabel 응답 요약에 사용할 시장 이름
 */
async function buildPopularStocksResponse(marketCode: PopularMarketCode, marketLabel: string): Promise<ToolCallResult> {
  try {
    logger.info(`MCP 도구 호출: 인기 종목 크롤링 시작 (market: ${marketLabel})`);

    const crawler: TopLowUpCrawlerWithCompany = new TopLowUpCrawlerWithCompany();
    const stocks: any[] = await crawler.crawl(marketCode);

    const limitedStocks: any[] = stocks.slice(0, 10);
    const cleanedStocks = limitedStocks.map((stock: any) => {
      if (stock.companyInfo && stock.companyInfo.companyName) {
        const fullName = stock.companyInfo.companyName;
        const cleanName = fullName.split(/날짜|기준|실시간|기업개요/)[0].trim();
        stock.companyInfo.companyName = cleanName.substring(0, 200);

        if (stock.companyInfo.market) {
          stock.companyInfo.market = stock.companyInfo.market.substring(0, 100);
        }
      }
      return stock;
    });

    const responseData: PopularStocksPayload = {
      success: true,
      data: cleanedStocks,
      summary: {
        total: stocks.length,
        returned: cleanedStocks.length,
        market: marketLabel,
        crawledAt: new Date().toISOString(),
      },
    };

    const jsonString: string = JSON.stringify(responseData);
    JSON.parse(jsonString); // 직렬화 검증

    logger.info(`인기 종목 크롤링 성공: ${cleanedStocks.length}개 반환 (market: ${marketLabel})`);

    return {
      content: [
        {
          type: "text",
          text: jsonString,
        },
      ],
      isError: false,
    };
  } catch (error: any) {
    const errorMsg: string = error.message || "알 수 없는 오류";
    logger.error(`인기 종목 크롤링 실패 (market: ${marketLabel}) ${errorMsg}`);

    const errorPayload: PopularStocksErrorPayload = {
      success: false,
      error: "크롤링 실패",
      details: errorMsg,
      timestamp: new Date().toISOString(),
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(errorPayload),
        },
      ],
      isError: true,
    };
  }
}

// 도구 1: 코스피 인기 종목 목록 크롤링
server.registerTool(
  "crawl_pop_KOSPI",
  {
    title: "코스피 인기 종목 크롤링",
    description: "네이버 파이낸스에서 코스피 시장의 인기 상승 종목 상위 10개를 크롤링합니다.",
  },
  async (): Promise<ToolCallResult> => buildPopularStocksResponse("0", "KOSPI")
);

// 도구 2: 코스닥 인기 종목 목록 크롤링
server.registerTool(
  "crawl_pop_KOSDAQ",
  {
    title: "코스닥 인기 종목 크롤링",
    description: "네이버 파이낸스에서 코스닥 시장의 인기 상승 종목 상위 10개를 크롤링합니다.",
  },
  async (): Promise<ToolCallResult> => buildPopularStocksResponse("1", "KOSDAQ")
);

// 도구 3: 개별 종목 크롤링
server.registerTool(
  "crawl_compay",
  {
    title: "개별 종목 크롤링",
    description: "네이버 파이낸스에서 특정 종목의 상세 정보를 크롤링합니다. 파라미터: stockCode (6자리 종목코드, 예: 005930)", // 설명 (파라미터 포함)
    inputSchema: {
      stockCode: z
        .string()
        .regex(/^[0-9]{6}$/)
        .describe("6자리 종목 코드 (예: 005930은 삼성전자)")
    }
  },
  async (args: any): Promise<any> => {
    try {
      const stockCode: string = args.stockCode || "";
      if (!/^[0-9]{6}$/.test(stockCode)) {
        throw new Error("종목코드는 6자리 숫자여야 합니다.");
      }

      logger.info(`MCP 도구 호출: 개별 종목 크롤링 시작 (코드: ${stockCode})`);

      // 크롤러 인스턴스 생성
      const crawler: CompanyCrawler = new CompanyCrawler();
      const result: any = await crawler.crawlCompany(stockCode); // 크롤링 실행

      if (!result.success) {
        throw new Error(`크롤링 실패: ${result.errors?.join(", ") || "알 수 없는 오류"}`);
      }

      // JSON 안전성을 위한 데이터 정리
      const cleanedCompanyInfo = { ...result.companyInfo };
      if (cleanedCompanyInfo.companyName) {
        const fullName = cleanedCompanyInfo.companyName;
        const cleanName = fullName.split(/날짜|기준|실시간|기업개요/)[0].trim();
        cleanedCompanyInfo.companyName = cleanName.substring(0, 200);
      }
      if (cleanedCompanyInfo.market) {
        cleanedCompanyInfo.market = cleanedCompanyInfo.market.substring(0, 100);
      }

      // 응답 데이터 구성
      const responseData = {
        success: true,
        data: cleanedCompanyInfo,
        crawledAt: result.crawledAt.toISOString(),
      };

      // JSON 직렬화 및 검증
      const jsonString: string = JSON.stringify(responseData);
      JSON.parse(jsonString); // 유효성 확인

      logger.info(`개별 종목 크롤링 성공: ${stockCode}`);

      // MCP 표준 응답 형식
      return {
        content: [
          {
            type: "text",
            text: jsonString,
          },
        ],
        isError: false,
      };
    } catch (error: any) {
      const errorMsg: string = error.message || "알 수 없는 오류";
      logger.error(`개별 종목 크롤링 실패: ${errorMsg}`);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: false,
              error: "크롤링 실패",
              details: errorMsg,
              timestamp: new Date().toISOString(),
            }),
          },
        ],
        isError: true,
      };
    }
  }
);

// 메인 실행 함수
async function main(): Promise<void> {
  try {
    if (transportType === "http") {
      // HTTP transport
      logger.info(`HTTP MCP 서버 시작 (포트: ${port})`);
      const httpServer = createServer(async (req, res) => {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
          enableJsonResponse: true,
        });

        res.on("close", () => {
          transport.close();
        });

        await server.connect(transport);
        await transport.handleRequest(req, res);
      });

      httpServer.listen(port, () => {
        console.error(`MCP 서버 HTTP 모드 실행 중: http://localhost:${port}`);
      });
    } else {
      // Stdio transport (기본)
      logger.info("Stdio MCP 서버 시작");
      const transport = new StdioServerTransport();
      await server.connect(transport);
      console.error("MCP 서버 Stdio 모드 실행 중 (Cursor용)");
    }

    // 종료 핸들러
    process.on("SIGINT", async () => {
      logger.info("MCP 서버 종료");
      process.exit(0);
    });
    process.on("SIGTERM", async () => {
      logger.info("MCP 서버 종료 (SIGTERM)");
      process.exit(0);
    });
  } catch (error: any) {
    logger.error(`MCP 서버 시작 실패: ${error.message}`);
    process.exit(1);
  }
}

// 실행
main().catch((error: any) => {
  console.error("치명적 오류:", error);
  process.exit(1);
});

// 주석: 이 파일은 MCP 서버의 핵심 엔트리포인트입니다.
// - stdio transport: Cursor와의 로컬 통신 (pnpm start)
// - http transport: 원격/클라우드 배포 (pnpm start:http)
// - 도구는 비동기 크롤링을 처리하며, JSON 응답을 MCP 표준 형식으로 반환합니다.
// - 오류 처리: try-catch로 안전하게, isError 플래그 사용.
// - 타입 힌트: TypeScript로 타입 안전성 보장.
// - 로깅: logger 사용 (utils/logger.js에서 import, 없으면 console.log 대체).