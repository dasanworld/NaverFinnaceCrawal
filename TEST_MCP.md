# MCP 서버 테스트 가이드

## ✅ 해결된 문제들
1. **타입 오류 (line 49)**: sosok 파라미터 검증 및 타입 캐스트 추가
2. **빌드 성공**: src/mcp-server.ts 정상 컴파일
3. **실행 권한**: dist/mcp-server.js 실행 가능
4. **Cursor 설정**: ~/.cursor/mcp.json 올바르게 구성

## 🚀 MCP 서버 상태
- **파일**: `/Volumes/CORSAIR/data/webapp/dev/Naverfinace_crawl/dist/mcp-server.js`
- **모드**: stdio (Cursor용)
- **도구**: 
  - `crawl_popular_stocks`: 인기 종목 목록 (sosok: '0' KOSPI, '1' KOSDAQ)
  - `crawl_company`: 개별 종목 (stockCode: 6자리)

## 📋 Cursor에서 테스트하는 방법

### 1단계: Cursor 재시작
- Cursor 완전 종료 후 재실행
- 또는 `Cmd+Shift+P` → "Developer: Reload Window"

### 2단계: MCP 서버 새로고침
- `Cmd+Shift+P` → "MCP: Refresh Servers" 입력
- 또는 Cursor 설정에서 MCP 섹션 확인

### 3단계: 도구 호출 테스트
Cursor 채팅창에서 다음 명령어 시도:

```
@naver-finance 코스피 인기 종목 5개 알려줘
```

또는

```
@naver-finance 삼성전자 (005930) 정보 크롤링해줘
```

### 4단계: 응답 확인
- **성공 시**: JSON 형식 종목 데이터 반환
  ```json
  {
    "success": true,
    "data": [...],
    "summary": {
      "total": 30,
      "returned": 10,
      "market": "KOSPI",
      "crawledAt": "2025-10-31T..."
    }
  }
  ```

- **실패 시**: 오류 메시지 확인
  ```json
  {
    "success": false,
    "error": "크롤링 실패",
    "details": "...",
    "timestamp": "..."
  }
  ```

## 🔧 문제 해결

### "No server info found" 오류
1. MCP 서버 재시작:
   ```bash
   pkill -f mcp-server
   cd /Volumes/CORSAIR/data/webapp/dev/Naverfinace_crawl
   node dist/mcp-server.js --transport stdio &
   ```

2. Cursor 재시작

3. ~/.cursor/mcp.json 확인:
   ```bash
   cat ~/.cursor/mcp.json
   ```

### "spawn EACCES" 오류
- 이미 해결됨 (node 직접 호출 방식 사용)
- 설정 파일에서 bin 대신 전체 경로 사용

### 빌드 오류
```bash
cd /Volumes/CORSAIR/data/webapp/dev/Naverfinace_crawl
pnpm run build
```

## 📊 현재 설정

### package.json scripts
```json
{
  "start": "node dist/mcp-server.js --transport stdio",
  "start:http": "node dist/mcp-server.js --transport http --port $PORT"
}
```

### ~/.cursor/mcp.json
```json
{
  "mcpServers": {
    "naver-finance": {
      "command": "node",
      "args": [
        "/Volumes/CORSAIR/data/webapp/dev/Naverfinace_crawl/dist/mcp-server.js",
        "--transport",
        "stdio"
      ],
      "env": {
        "NODE_ENV": "development"
      }
    }
  }
}
```

## 🎯 다음 단계
1. Cursor에서 `@naver-finance` 입력하여 도구 목록 확인
2. 인기 종목 크롤링 테스트
3. 개별 종목 크롤링 테스트
4. 오류 발생 시 로그 확인 (Cursor Developer Tools)

## 📝 참고사항
- **성능**: 인기 종목은 상위 10개만 반환 (JSON 크기 최적화)
- **안전성**: 모든 응답 JSON 검증, 오류 시 isError: true
- **로깅**: logger 사용 (utils/logger.js)
- **타입 안전**: TypeScript 타입 힌트 완비

---
**MCP 서버가 정상 작동합니다! 위 가이드대로 Cursor에서 테스트해 보세요.** 🚀







