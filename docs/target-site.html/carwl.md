import axios, { AxiosResponse } from 'axios';
import * as cheerio from 'cheerio';

// --- 데이터 구조 정의 (Interfaces) ---
// 기존 인터페이스는 잘 정의되었으므로 일부 타입만 숫자형으로 개선합니다.
interface PriceInfo {
  currentPrice: number | null;
  change: number | null;
  changePercentage: number | null;
  previousClose: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  tradingValue: number | null; // 단위: 원
}

interface FinancialData {
  [period: string]: {
    [item: string]: number | null;
  };
}

interface StockData {
  companyName: string;
  stockCode: string;
  market: string;
  krxPrice: PriceInfo;
  nxtPrice: PriceInfo;
  companyOverview: string[];
  financials: FinancialData;
  investmentInfo: {
    marketCap: number | null; // 단위: 원
    marketCapRank: string | null;
    listedShares: number | null;
    foreignerRatio: number | null;
    '52WeekHigh': number | null;
    '52WeekLow': number | null;
    per: number | null;
    eps: number | null;
    pbr: number | null;
    bps: number | null;
  };
}


// --- 설정 (Configuration) ---
const BASE_URL = 'https://finance.naver.com/item/main.naver';
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
};

// --- 선택자 관리 (Selector Management) ---
// 선택자를 중앙에서 관리하여 유지보수를 용이하게 합니다.
const SELECTORS = {
  company: {
    name: '.wrap_company h2 a',
    market: '.wrap_company .description img',
    overview: '#summary_info p',
  },
  price: {
    krx: '#rate_info_krx',
    nxt: '#rate_info_nxt',
    current: '.today .no_today .blind',
    change: '.today .no_exday em .blind',
    table: '.no_info',
  },
  financials: {
    table: '.cop_analysis table',
    annualHeaders: 'thead tr:nth-child(2) th.t_line',
    quarterlyHeaders: 'thead tr:nth-child(2) th.last',
    rows: 'tbody tr',
  },
  investment: {
    marketCap: '#_market_sum',
    marketCapRank: '.aside_invest_info .first table tr:contains("시가총액순위") td',
    listedShares: '.aside_invest_info .first table tr:contains("상장주식수") td em',
    foreignerRatio: '.aside_invest_info .gray table tr:contains("외국인소진율") td em',
    '52Week': '.aside_invest_info div:not(.first):not(.gray) table tr:contains("52주최고") td',
    per: '#_per',
    eps: '#_eps',
    pbr: '#_pbr',
    bps: '.per_table tr:contains("BPS") td em:last-child',
  },
};


// --- 헬퍼 함수 (Helper Functions) ---

/**
 * 텍스트에서 공백과 개행 문자를 제거합니다.
 * @param text - 원본 문자열
 * @returns 정리된 문자열
 */
const cleanText = (text: string | undefined | null): string => {
  return text?.replace(/[\n\t,]/g, '').trim() || '';
};

/**
 * 숫자 형식의 문자열을 number 타입으로 변환합니다. (e.g., "1,234" -> 1234)
 * 변환 실패 시 null을 반환하여 데이터 오염을 방지합니다.
 * @param text - 숫자 문자열
 * @returns 변환된 숫자 또는 null
 */
const parseNumber = (text: string | undefined | null): number | null => {
  if (!text) return null;
  const num = parseFloat(cleanText(text));
  return isNaN(num) ? null : num;
};

/**
 * '조'와 '억' 단위를 포함한 시가총액 문자열을 숫자로 변환합니다.
 * @param text - 시가총액 문자열 (e.g., "4조 5,120")
 * @returns 변환된 숫자(원 단위) 또는 null
 */
const parseMarketCap = (text: string | undefined | null): number | null => {
    if (!text) return null;
    const cleaned = cleanText(text);
    let total = 0;
    const joMatch = cleaned.match(/(\d+)조/);
    const eokMatch = cleaned.match(/(\d+)억/);

    if(joMatch) total += parseInt(joMatch[1]) * 1e12;
    if(eokMatch) total += parseInt(eokMatch[1]) * 1e8;
    
    // 조 단위 없이 억만 있는 경우
    if(!joMatch && !eokMatch && cleaned) {
        const num = parseInt(cleaned);
        if(!isNaN(num)) total = num * 1e8;
    }

    return total > 0 ? total : null;
}

/**
 * 웹 페이지 HTML을 가져옵니다.
 * @param stockCode - 종목 코드
 * @returns Cheerio 루트 객체
 */
const fetchPage = async (stockCode: string): Promise<cheerio.Root> => {
  try {
    const response: AxiosResponse<string> = await axios.get(`${BASE_URL}`, {
      params: { code: stockCode },
      headers: REQUEST_HEADERS,
    });
    return cheerio.load(response.data);
  } catch (error) {
    console.error(`[Error] Failed to fetch page for stock code ${stockCode}:`, error);
    throw new Error('Could not retrieve the webpage.');
  }
};


// --- 파싱 함수 (Parsing Functions) ---

/**
 * KRX 또는 NXT 가격 정보를 파싱합니다.
 * @param $ - Cheerio 루트 객체
 * @param selector - KRX 또는 NXT 영역의 기본 선택자
 * @returns PriceInfo 객체
 */
const parsePriceInfo = ($: cheerio.Root, selector: string): PriceInfo => {
  try {
    const base = $(selector);
    if (base.length === 0) throw new Error(`Price info not found with selector: ${selector}`);

    const table = base.find(SELECTORS.price.table);
    
    const highText = cleanText(table.find('tr:nth-child(1) > td:nth-child(2) em:first').text());
    const lowText = cleanText(table.find('tr:nth-child(2) > td:nth-child(2) em:first').text());

    return {
      currentPrice: parseNumber(base.find(SELECTORS.price.current).first().text()),
      change: parseNumber(base.find(SELECTORS.price.change).first().text()),
      changePercentage: parseNumber(base.find(SELECTORS.price.change).eq(1).text()),
      previousClose: parseNumber(table.find('tr:nth-child(1) > td:nth-child(1) .blind').text()),
      open: parseNumber(table.find('tr:nth-child(2) > td:nth-child(1) .blind').text()),
      high: parseNumber(highText.match(/(\d{1,3}(,\d{3})*)/)?.[0]),
      low: parseNumber(lowText.match(/(\d{1,3}(,\d{3})*)/)?.[0]),
      volume: parseNumber(table.find('tr:nth-child(1) > td:nth-child(3) .blind').text()),
      tradingValue: (parseNumber(table.find('tr:nth-child(2) > td:nth-child(3) em .blind').text()) || 0) * 1_000_000,
    };
  } catch (e) {
    console.warn(`[Warning] Could not parse price info from ${selector}. Details: ${(e as Error).message}`);
    return {
        currentPrice: null, change: null, changePercentage: null, previousClose: null,
        open: null, high: null, low: null, volume: null, tradingValue: null
    };
  }
};

/**
 * 기업 재무 정보를 파싱합니다.
 * @param $ - Cheerio 루트 객체
 * @returns FinancialData 객체
 */
const parseFinancials = ($: cheerio.Root): FinancialData => {
  const financials: FinancialData = {};
  try {
    const table = $(SELECTORS.financials.table);
    if (table.length === 0) throw new Error('Financials table not found.');

    const headers: string[] = [];
    table.find('thead tr').eq(1).find('th').each((_, el) => {
        headers.push(cleanText($(el).text().replace('(E)', '')));
    });

    table.find(SELECTORS.financials.rows).each((_, row) => {
        const key = cleanText($(row).find('th').text());
        if (!key) return;

        $(row).find('td').each((i, cell) => {
            const period = headers[i];
            if (!period) return;
            
            if (!financials[period]) {
                financials[period] = {};
            }
            financials[period][key] = parseNumber($(cell).text());
        });
    });
  } catch (e) {
    console.warn(`[Warning] Could not parse financials. Details: ${(e as Error).message}`);
  }
  return financials;
}


/**
 * 투자 정보를 파싱합니다.
 * @param $ - Cheerio 루트 객체
 * @returns 투자 정보 객체
 */
const parseInvestmentInfo = ($: cheerio.Root): StockData['investmentInfo'] => {
  try {
    const week52Text = cleanText($(SELECTORS.investment["52Week"]).text());
    const [high, low] = week52Text.split('l');

    return {
        marketCap: parseMarketCap(cleanText($(SELECTORS.investment.marketCap).text()) + '억원'),
        marketCapRank: cleanText($(SELECTORS.investment.marketCapRank).text()) || null,
        listedShares: parseNumber($(SELECTORS.investment.listedShares).text()),
        foreignerRatio: parseNumber($(SELECTORS.investment.foreignerRatio).text()),
        '52WeekHigh': parseNumber(high),
        '52WeekLow': parseNumber(low),
        per: parseNumber($(SELECTORS.investment.per).text()),
        eps: parseNumber($(SELECTORS.investment.eps).text()),
        pbr: parseNumber($(SELECTORS.investment.pbr).text()),
        bps: parseNumber($(SELECTORS.investment.bps).text()),
    };
  } catch (e) {
    console.warn(`[Warning] Could not parse investment info. Details: ${(e as Error).message}`);
    return {
        marketCap: null, marketCapRank: null, listedShares: null, foreignerRatio: null,
        '52WeekHigh': null, '52WeekLow': null, per: null, eps: null, pbr: null, bps: null
    };
  }
};


// --- 메인 스크래퍼 함수 (Main Scraper Function) ---
const scrapeStockData = async (stockCode: string): Promise<StockData | null> => {
  try {
    const $ = await fetchPage(stockCode);

    const companyName = cleanText($(SELECTORS.company.name).text());
    if (!companyName) {
        console.error(`[Error] Company name not found for ${stockCode}. The page might not have loaded correctly or the stock code is invalid.`);
        return null;
    }

    const companyOverview: string[] = [];
    $(SELECTORS.company.overview).each((_, el) => {
      const text = cleanText($(el).text());
      if (text) companyOverview.push(text);
    });

    const result: StockData = {
      companyName,
      stockCode,
      market: cleanText($(SELECTORS.company.market).attr('alt')) || 'N/A',
      krxPrice: parsePriceInfo($, SELECTORS.price.krx),
      nxtPrice: parsePriceInfo($, SELECTORS.price.nxt),
      companyOverview,
      financials: parseFinancials($),
      investmentInfo: parseInvestmentInfo($),
    };

    return result;

  } catch (error) {
    console.error(`[Critical] Scraping process failed for stock code ${stockCode}.`, error);
    return null;
  }
};


// --- 스크래퍼 실행 ---
(async () => {
  const stockCode = '001440'; // 대한전선
  console.log(`[Info] Starting scraper for stock code: ${stockCode}`);
  const data = await scrapeStockData(stockCode);

  if (data) {
    console.log("[Success] Scraped data:");
    console.log(JSON.stringify(data, null, 2));
  } else {
    console.log("[Failed] No data was returned.");
  }
})();