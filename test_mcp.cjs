#!/usr/bin/env node

const path = require('node:path');
const projectRoot = path.resolve(__dirname);
const sdkClientPath = path.join(projectRoot, 'node_modules', '@modelcontextprotocol', 'sdk', 'dist', 'cjs', 'client', 'index.js');
const sdkStdioPath = path.join(projectRoot, 'node_modules', '@modelcontextprotocol', 'sdk', 'dist', 'cjs', 'client', 'stdio.js');

// require를 사용하여 ESM 패키지 내부의 CJS 빌드를 직접 로드합니다.
// Cursor 환경에서는 exports 매핑이 중첩되어 실패할 수 있으므로 절대 경로를 사용합니다.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Client } = require(sdkClientPath);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { StdioClientTransport } = require(sdkStdioPath);

/**
 * MCP 서버에 연결하여 코스피/코스닥 인기 종목 TOP 5를 확인하는 테스트 함수입니다.
 * @returns {Promise<void>} 비동기 테스트 실행 결과
 */
async function runMcpSmokeTest() {
  const serverEntry = path.join(projectRoot, 'dist', 'mcp-server.js');

  // stderr를 파이프로 받아 로깅을 확인할 수 있도록 설정합니다.
  const transport = new StdioClientTransport({
    command: 'node',
    args: [serverEntry, '--transport', 'stdio'],
    cwd: projectRoot,
    env: {
      NODE_ENV: 'development'
    },
    stderr: 'pipe'
  });

  const client = new Client({
    name: 'naver-finance-mcp-tester',
    version: '1.0.0'
  });

  const stderrStream = transport.stderr;
  if (stderrStream) {
    stderrStream.on('data', (data) => {
      // 테스트 중 발생하는 서버 로그를 표현합니다.
      process.stderr.write(`[MCP stderr] ${data}`);
    });
  }

  try {
    // MCP 초기화 및 도구 목록 확인
    await client.connect(transport);
    const tools = await client.listTools({});
    console.log('등록된 MCP 도구:', tools.tools.map((tool) => tool.name));

    // 코스피 인기 종목 도구 호출 (상위 5개만 사용)
    const resultKospi = await client.callTool({
      name: 'crawl_pop_KOSPI'
    });

    const kospiPayload = parsePopularStocksPayload(resultKospi, 'KOSPI');
    printTopFive(kospiPayload, '코스피');

    // 코스닥 인기 종목 도구 호출 (상위 5개만 사용)
    const resultKosdaq = await client.callTool({
      name: 'crawl_pop_KOSDAQ'
    });

    const kosdaqPayload = parsePopularStocksPayload(resultKosdaq, 'KOSDAQ');
    printTopFive(kosdaqPayload, '코스닥');
  } catch (error) {
    console.error('MCP 테스트 실패:', error instanceof Error ? error.message : error);
    throw error;
  } finally {
    await client.close();
  }
}

function parsePopularStocksPayload(toolResult, marketLabel) {
  const firstContent = toolResult.content?.[0];
  if (!firstContent || firstContent.type !== 'text') {
    throw new Error(`${marketLabel} 인기 종목 결과에서 텍스트 콘텐츠를 찾을 수 없습니다.`);
  }

  const payload = JSON.parse(firstContent.text);
  if (!payload.success || !Array.isArray(payload.data)) {
    throw new Error(`${marketLabel} MCP 응답이 올바르지 않습니다.`);
  }

  return payload;
}

function printTopFive(payload, marketKoreanLabel) {
  const topFive = payload.data.slice(0, 5);
  console.log(`${marketKoreanLabel} 인기 종목 TOP 5:`);
  topFive.forEach((stock, index) => {
    console.log(` ${index + 1}. ${stock.name} (${stock.code}) - 현재가: ${stock.currentPrice}`);
  });
  console.log('응답 요약:', payload.summary);
}

runMcpSmokeTest()
  .then(() => {
    console.log('MCP 연동 테스트가 성공적으로 완료되었습니다.');
  })
  .catch(() => {
    process.exitCode = 1;
  });
