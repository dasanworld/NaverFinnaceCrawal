import { load as cheerioLoad } from 'cheerio';
import { CompanyInfo, CompanyScrapingSelectors } from '../types/article.js';
import { logger } from '../utils/logger.js';

type CheerioAPI = ReturnType<typeof cheerioLoad>;
// type CheerioSelection = Cheerio<any>;

export class CompanyScraper {
  private selectors: CompanyScrapingSelectors;

  constructor(selectors?: CompanyScrapingSelectors) {
    this.selectors = selectors ?? CompanyScraper.createDefaultSelectors();
  }

  parseCompanyInfo(html: string, stockCode: string): CompanyInfo | null {
    try {
      const $ = cheerioLoad(html);
      const crawledAt = new Date();

      logger.debug('Starting company info parsing', {
        htmlLength: html.length,
        stockCode,
        selectors: this.selectors
      });

      const companyName = this.extractText($, this.selectors.companyName);
      if (!companyName) {
        logger.warn('Company name not found', { stockCode });
        return null;
      }

      const companyInfo: CompanyInfo = {
        companyName: companyName.trim(),
        stockCode,
        market: this.extractText($, this.selectors.market) ?? 'N/A',
        businessSummary: this.extractText($, this.selectors.businessSummary) ?? '',
        mainProducts: this.extractMainProducts($, this.selectors.mainProducts),
        corporateGovernance: {
          ceo: this.extractText($, this.selectors.ceo),
          employees: this.extractNumber($, this.selectors.employees),
          establishedDate: this.extractText($, this.selectors.establishedDate),
          headquarters: this.extractText($, this.selectors.headquarters)
        },
        financialHighlights: {
          revenue: this.extractFinancialNumber($, this.selectors.revenue),
          operatingProfit: this.extractFinancialNumber($, this.selectors.operatingProfit),
          netProfit: this.extractFinancialNumber($, this.selectors.netProfit),
          totalAssets: this.extractFinancialNumber($, this.selectors.totalAssets)
        },
        crawledAt
      };

      logger.info('Company info parsing completed', {
        companyName: companyInfo.companyName,
        stockCode,
        hasFinancialData: !!(companyInfo.financialHighlights.revenue ?? companyInfo.financialHighlights.totalAssets)
      });

      return companyInfo;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to parse company info', { 
        error: errorMessage, 
        stockCode 
      });
      return null;
    }
  }

  private extractText($: CheerioAPI, selector: string): string | null {
    const element = $(selector).first();
    if (element.length === 0) {
      return null;
    }
    let text = element.text().trim();
    text = this.normalizeKoreanText(text);
    return text || null;
  }

  private normalizeKoreanText(text: string): string {
    if (!text) return text;
    
    return text
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\u200b/g, '')
      .replace(/\u200c/g, '')
      .replace(/\u200d/g, '')
      .replace(/\ufeff/g, '')
      .replace(/\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\t/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extractNumber($: CheerioAPI, selector: string): number | null {
    const text = this.extractText($, selector);
    if (!text) return null;
    
    const cleanText = text.replace(/[^\d]/g, '');
    const number = parseInt(cleanText, 10);
    return isNaN(number) ? null : number;
  }

  private extractFinancialNumber($: CheerioAPI, selector: string): number | null {
    const text = this.extractText($, selector);
    if (!text) return null;

    const cleanText = text.replace(/[^\d.,]/g, '').replace(/,/g, '');
    let multiplier = 1;

    if (text.includes('조')) {
      multiplier = 1_000_000_000_000;
    } else if (text.includes('억')) {
      multiplier = 100_000_000;
    } else if (text.includes('만')) {
      multiplier = 10_000;
    }

    const number = parseFloat(cleanText);
    return isNaN(number) ? null : number * multiplier;
  }

  private extractMainProducts($: CheerioAPI, selector: string): string[] {
    const text = this.extractText($, selector);
    if (!text) return [];

    return text
      .split(/[,，、]/)
      .map(product => {
        const normalized = this.normalizeKoreanText(product.trim());
        return normalized;
      })
      .filter(product => product.length > 0)
      .slice(0, 5);
  }

  static createDefaultSelectors(): CompanyScrapingSelectors {
    return {
      companyName: '.wrap_company h2 a, h2.h_company, .h_company',
      market: '.wrap_company .description, .market_type',
      businessSummary: '.bizSummaryContent, .biz_summary, .business_summary',
      mainProducts: '.main_products, .product_list',
      ceo: '.ceo_name, .representative',
      employees: '.employee_count, .emp_count',
      establishedDate: '.establish_date, .founded_date',
      headquarters: '.headquarters, .company_address',
      revenue: '.revenue, .sales_amount',
      operatingProfit: '.operating_profit, .op_profit',
      netProfit: '.net_profit, .net_income',
      totalAssets: '.total_assets, .total_asset'
    };
  }
}