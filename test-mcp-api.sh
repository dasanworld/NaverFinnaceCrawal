#!/bin/bash

# Railway MCP API 테스트 스크립트
# 사용법: ./test-mcp-api.sh <RAILWAY_URL>
# 예시: ./test-mcp-api.sh https://your-app.railway.app

if [ $# -eq 0 ]; then
    echo "사용법: $0 <RAILWAY_URL>"
    echo "예시: $0 https://your-app.railway.app"
    exit 1
fi

RAILWAY_URL=$1
MCP_ENDPOINT="${RAILWAY_URL}/mcp"

echo "🚀 Railway MCP API 테스트 시작"
echo "📍 엔드포인트: ${MCP_ENDPOINT}"
echo "========================================"

# 1. MCP 서버 초기화 테스트
echo "1️⃣ MCP 서버 초기화 테스트..."
RESPONSE=$(curl -s -X POST "${MCP_ENDPOINT}" \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {}
    }
  }')

if echo "$RESPONSE" | jq -e '.result' > /dev/null 2>&1; then
    echo "✅ 초기화 성공"
    echo "$RESPONSE" | jq '.result.serverInfo'
else
    echo "❌ 초기화 실패"
    echo "$RESPONSE"
    exit 1
fi

echo ""

# 2. 도구 목록 조회
echo "2️⃣ 사용 가능한 도구 목록 조회..."
RESPONSE=$(curl -s -X POST "${MCP_ENDPOINT}" \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list",
    "params": {}
  }')

if echo "$RESPONSE" | jq -e '.result.tools' > /dev/null 2>&1; then
    echo "✅ 도구 목록 조회 성공"
    echo "$RESPONSE" | jq '.result.tools[] | {name, description}'
else
    echo "❌ 도구 목록 조회 실패"
    echo "$RESPONSE"
    exit 1
fi

echo ""

# 3. 코스피 인기 주식 크롤링
echo "3️⃣ 코스피 인기 주식 TOP 10 크롤링..."
RESPONSE=$(curl -s -X POST "${MCP_ENDPOINT}" \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "tools/call",
    "params": {
      "name": "crawl_popular_stocks",
      "arguments": {
        "sosok": "0"
      }
    }
  }')

if echo "$RESPONSE" | jq -e '.result.content[0].text' > /dev/null 2>&1; then
    echo "✅ 코스피 인기 주식 크롤링 성공"
    echo "$RESPONSE" | jq '.result.content[0].text' | jq '.success, .summary, (.data[0:3][] | {rank, name, code, dailyRateOfChange})'
else
    echo "❌ 코스피 인기 주식 크롤링 실패"
    echo "$RESPONSE"
fi

echo ""

# 4. 코스닥 인기 주식 크롤링
echo "4️⃣ 코스닥 인기 주식 TOP 10 크롤링..."
RESPONSE=$(curl -s -X POST "${MCP_ENDPOINT}" \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 4,
    "method": "tools/call",
    "params": {
      "name": "crawl_popular_stocks",
      "arguments": {
        "sosok": "1"
      }
    }
  }')

if echo "$RESPONSE" | jq -e '.result.content[0].text' > /dev/null 2>&1; then
    echo "✅ 코스닥 인기 주식 크롤링 성공"
    echo "$RESPONSE" | jq '.result.content[0].text' | jq '.success, .summary, (.data[0:3][] | {rank, name, code, dailyRateOfChange})'
else
    echo "❌ 코스닥 인기 주식 크롤링 실패"
    echo "$RESPONSE"
fi

echo ""

# 5. 개별 종목 크롤링 (삼성전자)
echo "5️⃣ 삼성전자 (005930) 종목 정보 크롤링..."
RESPONSE=$(curl -s -X POST "${MCP_ENDPOINT}" \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "id": 5,
    "method": "tools/call",
    "params": {
      "name": "crawl_company",
      "arguments": {
        "stockCode": "005930"
      }
    }
  }')

if echo "$RESPONSE" | jq -e '.result.content[0].text' > /dev/null 2>&1; then
    echo "✅ 삼성전자 종목 크롤링 성공"
    echo "$RESPONSE" | jq '.result.content[0].text' | jq '.success, .data.companyName, .data.market, .crawledAt'
else
    echo "❌ 삼성전자 종목 크롤링 실패"
    echo "$RESPONSE"
fi

echo ""
echo "🎉 MCP API 테스트 완료!"
echo "📊 자세한 결과는 위의 JSON 응답을 확인하세요."

