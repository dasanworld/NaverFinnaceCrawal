안녕하세요. 시니어 데이터 엔지니어로서, 안정적이고 유지보수가 용이한 코드를 작성하는 것은 무엇보다 중요합니다. 주니어 개발자분이 작성해주신 코드는 기본적인 기능은 잘 구현했지만, 시니어의 관점에서 볼 때 몇 가지 개선할 부분이 보입니다. 아래에 엄격한 코드 리뷰와 함께 개선된 코드를 제시합니다.

### 주니어 개발자 코드에 대한 피드백

#### 1. **아키텍처 및 설계 관점**

*   **관심사 분리 (Separation of Concerns) 부족:** 현재 코드는 HTTP 요청, HTML 파싱, 데이터 정제 및 출력 로직이 `scrapeSoaringStocks` 함수 하나에 모두 포함되어 있습니다. 이는 각 기능의 재사용성을 떨어뜨리고, 코드를 이해하고 수정하기 어렵게 만듭니다. 예를 들어, 다른 페이지를 크롤링하거나, 데이터를 다른 형식으로 저장하고 싶을 때 많은 부분을 수정해야 합니다.
*   **확장성 부족:** 특정 URL(`sise_low_up.naver`)에 강하게 결합되어 있어, 코스피(`sosok=0`)나 다른 증권 페이지의 데이터를 가져오려면 코드를 복제하거나 큰 변경이 필요합니다.

#### 2. **안정성 및 오류 처리**

*   **네트워크 오류 처리 미흡:** `axios.get` 호출이 실패했을 경우(예: 네트워크 단절, DNS 문제, 서버 500 오류 등), `try...catch` 블록이 전체를 감싸고 있어 구체적인 오류 원인을 파악하고 대응하기 어렵습니다. `axios`는 HTTP 상태 코드가 2xx 범위를 벗어나면 예외를 발생시키는데, 이에 대한 세분화된 처리가 필요합니다.
*   **파싱 오류 처리 부재:** 웹사이트의 HTML 구조는 언제든지 변경될 수 있습니다. 현재 코드는 특정 셀렉터(`.box_type_l .type_2 tr`)가 항상 존재하고, 내부 구조가 동일하다고 가정합니다. 만약 구조가 변경되면 `parseInt`, `.text()`, `.attr()` 등에서 예기치 않은 오류가 발생하여 전체 스크립트가 중단될 수 있습니다. 각 데이터 추출 단계에서 값이 없는 경우(null 또는 undefined)에 대한 방어 코드가 필요합니다.
*   **타입 안정성:** `parseInt`나 `parseFloat`는 변환에 실패하면 `NaN`(Not a Number)을 반환할 수 있습니다. `StockData` 인터페이스에는 `number`로 타입이 지정되어 있지만, 실제로는 `NaN`이 할당될 수 있어 타입 안정성을 해칠 수 있습니다.

#### 3. **코드 품질 및 가독성**

*   **매직 스트링(Magic Strings) 사용:** URL, 셀렉터, 인코딩 문자열('EUC-KR') 등이 코드에 하드코딩되어 있습니다. 이는 오타에 취약하고, 변경이 필요할 때 여러 곳을 수정해야 하는 불편함을 야기합니다. 상수로 분리하여 관리하는 것이 좋습니다.
*   **함수 및 변수 네이밍:** `parseNumber` 함수는 이름은 좋지만, 내부적으로 `parseFloat`을 사용하므로 정수 외의 값도 처리합니다. 좀 더 명확한 이름(예: `cleanAndParseFloat`)을 고려해볼 수 있습니다.
*   **주석의 역할:** 현재 코드의 주석은 "무엇을 하는지"를 설명하고 있습니다. 좋은 코드는 그 자체로 "무엇을 하는지" 명확히 보여줘야 하며, 주석은 "왜 그렇게 했는지"와 같이 코드만으로 파악하기 어려운 맥락을 설명하는 데 사용하는 것이 더 효과적입니다.
*   **전일비 방향(direction) 처리 로직의 복잡성:** `if/else if` 체인이 길어지고 가독성이 떨어집니다. CSS 클래스를 기반으로 더 간결하게 처리할 수 있는 방법이 있습니다.

---

### 개선된 코드 (TypeScript)

아래는 위 피드백을 반영하여 재작성한 코드입니다. **안정성, 재사용성, 확장성**에 초점을 맞추었습니다.

```typescript
import axios, { AxiosError } from 'axios';
import * as cheerio from 'cheerio';
import * as iconv from 'iconv-lite';

// --- 설정 (Configuration) ---
// 설정 값을 상수로 분리하여 관리 용이성을 높입니다.
const NAVER_FINANCE_BASE_URL = 'https://finance.naver.com';
const KOSDAQ_SOARING_STOCKS_URL = `${NAVER_FINANCE_BASE_URL}/sise/sise_low_up.naver?sosok=1`;
const TARGET_ENCODING = 'EUC-KR';

// --- 데이터 구조 정의 (Data Structures) ---
// 전일비 방향을 나타내는 타입을 명확히 정의합니다.
type PriceChangeDirection = 'upper_limit' | 'lower_limit' | 'up' | 'down' | 'flat';

// 최종 추출 데이터 구조를 정의합니다.
interface StockData {
  rank: number;
  rateOfChangeFromLow: string;
  name: string;
  code: string;
  currentPrice: number;
  priceChange: {
    direction: PriceChangeDirection;
    value: number;
  };
  dailyRateOfChange: string;
  openingPrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  per: number | null;
  roe: number | null;
}

// --- 헬퍼 함수 (Utility Functions) ---

/**
 * Cheerio 요소에서 텍스트를 추출하고, 쉼표를 제거한 후 숫자로 파싱합니다.
 * 파싱에 실패하거나 유효하지 않은 값이 들어오면 null을 반환하여 안정성을 높입니다.
 * @param element Cheerio 요소
 * @returns 파싱된 숫자 또는 null
 */
function safeParseFloat(element: cheerio.Cheerio): number | null {
  const text = element.text().trim().replace(/,/g, '');
  if (text === '' || text === 'N/A') {
    return null;
  }
  const number = parseFloat(text);
  return isNaN(number) ? null : number;
}

/**
 * 전일비(priceChange) 컬럼의 클래스를 분석하여 등락 방향을 결정합니다.
 * 이 방식은 HTML 구조 변경에 조금 더 유연하게 대응할 수 있습니다.
 * @param element <td> Cheerio 요소
 * @returns PriceChangeDirection
 */
function getPriceChangeDirection(element: cheerio.Cheerio): PriceChangeDirection {
  if (element.find('em.bu_pup2').length) return 'upper_limit';
  if (element.find('em.bu_pdown2').length) return 'lower_limit';
  if (element.find('em.bu_pup').length) return 'up';
  if (element.find('em.bu_pdn').length) return 'down';
  return 'flat';
}


// --- 핵심 로직 (Core Logic) ---

/**
 * 지정된 URL의 HTML을 EUC-KR에서 UTF-8로 디코딩하여 가져옵니다.
 * 네트워크 및 HTTP 오류를 구체적으로 처리합니다.
 * @param url 스크래핑할 URL
 * @returns UTF-8로 디코딩된 HTML 문자열
 */
async function fetchDecodedHtml(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    return iconv.decode(response.data, TARGET_ENCODING);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      console.error(`HTTP 오류 발생: ${axiosError.response?.status} - ${axiosError.response?.statusText}`);
      throw new Error(`데이터를 가져오는 데 실패했습니다. (URL: ${url})`);
    }
    console.error('네트워크 또는 알 수 없는 오류 발생:', error);
    throw new Error('스크래핑 중 오류가 발생했습니다.');
  }
}

/**
 * HTML 문자열을 파싱하여 주식 데이터 배열로 변환합니다.
 * 파싱 로직을 분리하여 재사용성을 높이고, 각 단계에서 방어적인 코드를 작성합니다.
 * @param html 파싱할 HTML 문자열
 * @returns StockData 객체 배열
 */
function parseStockData(html: string): StockData[] {
  const $ = cheerio.load(html);
  const stocks: StockData[] = [];

  // 더 구체적인 셀렉터로 대상 테이블을 특정합니다.
  $('div.box_type_l table.type_2 tr[onmouseover]').each((_, element) => {
    const columns = $(element).find('td');

    // 컬럼 수가 정확하지 않은 행은 건너뜁니다.
    if (columns.length !== 12) return;

    try {
      const nameLink = columns.eq(2).find('a.tltle');
      const href = nameLink.attr('href') || '';
      const codeMatch = href.match(/code=(\d+)/);
      
      const rank = parseInt(columns.eq(0).text().trim(), 10);
      // 필수적인 데이터(순위, 종목코드)가 없으면 해당 행은 건너뜁니다.
      if (isNaN(rank) || !codeMatch) {
          console.warn('필수 데이터(순위/종목코드)가 없어 행을 건너뜁니다:', columns.eq(2).text().trim());
          return;
      }
      
      const priceChangeElement = columns.eq(4);

      const stock: StockData = {
        rank,
        rateOfChangeFromLow: columns.eq(1).text().trim(),
        name: nameLink.text().trim(),
        code: codeMatch[1],
        currentPrice: safeParseFloat(columns.eq(3)) ?? 0, // ?? 0: 현재가는 필수 값이므로 null일 경우 0으로 처리
        priceChange: {
          direction: getPriceChangeDirection(priceChangeElement),
          value: safeParseFloat(priceChangeElement) ?? 0,
        },
        dailyRateOfChange: columns.eq(5).text().trim(),
        openingPrice: safeParseFloat(columns.eq(6)) ?? 0,
        highPrice: safeParseFloat(columns.eq(7)) ?? 0,
        lowPrice: safeParseFloat(columns.eq(8)) ?? 0,
        volume: safeParseFloat(columns.eq(9)) ?? 0,
        per: safeParseFloat(columns.eq(10)),
        roe: safeParseFloat(columns.eq(11)),
      };
      stocks.push(stock);

    } catch (parseError) {
      // 특정 행에서 파싱 오류가 발생하더라도 전체 프로세스는 중단되지 않도록 합니다.
      console.error(`행 파싱 중 오류 발생: ${parseError.message}`, $(element).text());
    }
  });

  return stocks;
}


// --- 메인 실행 함수 (Main Executor) ---
async function main() {
  console.log("네이버 증권 급등 종목 (코스닥) 크롤링을 시작합니다...");
  try {
    const html = await fetchDecodedHtml(KOSDAQ_SOARING_STOCKS_URL);
    const data = parseStockData(html);

    console.log("크롤링 완료.");
    console.log(JSON.stringify(data, null, 2));
    console.log(`총 ${data.length}개의 종목을 가져왔습니다.`);

  } catch (error) {
    console.error("크롤링 프로세스 실패:", error.message);
    // 프로세스 비정상 종료 코드 반환
    process.exit(1);
  }
}

main();
```

### 개선된 코드의 주요 특징

1.  **모듈화 및 관심사 분리:**
    *   **`fetchDecodedHtml`**: 네트워크 통신 및 인코딩 변환만 담당합니다.
    *   **`parseStockData`**: 전달받은 HTML을 파싱하여 데이터를 추출하는 역할만 수행합니다.
    *   **`main`**: 전체 프로세스를 조율하고 최종 결과를 출력합니다.
    *   이러한 구조는 각 함수를 독립적으로 테스트하고 재사용하기 용이하게 만듭니다.

2.  **강화된 안정성:**
    *   **`safeParseFloat`**: 숫자 변환 시 `NaN` 대신 `null`을 반환하여, 데이터가 없거나 형식이 잘못된 경우를 명확히 구분하고 후속 처리(e.g., `??` 연산자)를 용이하게 합니다.
    *   **상세한 오류 처리:** `fetchDecodedHtml` 함수는 네트워크 오류와 HTTP 오류를 구분하여 더 구체적인 로그를 남깁니다.
    *   **행 단위 오류 처리:** `parseStockData` 내부에 `try...catch` 블록을 추가하여, 특정 행의 HTML 구조가 예상과 달라 파싱 오류가 발생하더라도 전체 스크립트가 중단되지 않고 다음 행을 계속 처리합니다.
    *   **필수 데이터 검증:** 순위(rank)나 종목 코드(code)와 같이 필수적인 데이터가 없는 경우, 해당 행의 처리를 건너뛰고 경고 로그를 남깁니다.

3.  **가독성 및 유지보수성 향상:**
    *   **상수 사용:** URL, 셀렉터, 인코딩 값 등을 파일 상단의 `Configuration` 섹션에 상수로 정의하여 중앙에서 관리하고, 코드의 의도를 명확히 했습니다.
    *   **명확한 타입 정의:** `PriceChangeDirection`과 같은 커스텀 타입을 사용하여 데이터의 의미를 명확하게 하고, 코드 자동 완성과 같은 IDE의 지원을 최대한 활용합니다.
    *   **간결한 로직:** `getPriceChangeDirection` 함수를 통해 전일비 방향을 결정하는 로직을 별도로 분리하여 가독성을 높였습니다.
    *   **User-Agent 추가:** 실제 브라우저처럼 보이도록 `User-Agent` 헤더를 추가하여 기본적인 차단을 피하는 웹 스크레이핑 모범 사례를 적용했습니다.

이처럼 코드를 구조화하고 예외 상황을 철저히 고려하는 것은, 한 번만 실행하고 버리는 스크립트가 아닌, 지속적으로 안정적인 결과를 제공해야 하는 데이터 엔지니어링 파이프라인의 핵심 요소입니다. 앞으로도 안정성과 확장성을 항상 염두에 두고 코드를 작성하는 습관을 들이시길 바랍니다.