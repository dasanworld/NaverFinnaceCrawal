import { load as cheerioLoad, Cheerio } from 'cheerio';
import { StockData, PriceChangeDirection } from '../types/article.js';
import { logger } from '../utils/logger.js';

type CheerioAPI = ReturnType<typeof cheerioLoad>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CheerioSelection = Cheerio<any>;

export class TopLowUpScraper {
  parseStockData(html: string): StockData[] {
    try {
      const $ = cheerioLoad(html);
      const stocks: StockData[] = [];

      logger.debug('Starting top low up HTML parsing', {
        htmlLength: html.length
      });

      const selector = 'div.box_type_l table.type_2 tr[onmouseover]';
      const matchedElements = $(selector);
      logger.info('Matched table rows', {
        selector,
        count: matchedElements.length
      });

      if (matchedElements.length === 0) {
        logger.warn('No matching rows found with onmouseover, using table.type_2 tr');
        const alt1 = $('table.type_2 tr[onmouseover]').length;
        const alt2 = $('table.type_2 tr').length;
        const alt3 = $('tr[onmouseover]').length;
        logger.info('Alternative selectors', {
          'table.type_2 tr[onmouseover]': alt1,
          'table.type_2 tr': alt2,
          'tr[onmouseover]': alt3
        });
        
        const rows = $('table.type_2 tr');
        logger.info('Processing table rows', { totalRows: rows.length });
        
        rows.each((index, element) => {
          try {
            const columns = $(element).find('td');
            
            if (columns.length !== 12) {
              return;
            }
            
            const stock = this.extractStockData($, element, columns, index);
            if (stock) {
              stocks.push(stock);
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            logger.warn('Failed to parse stock row', {
              index,
              error: errorMessage
            });
          }
        });
        
        logger.info('Top low up HTML parsing completed', {
          totalStocks: stocks.length,
          limitedTo: Math.min(stocks.length, 30)
        });

        // 최대 30개로 제한
        return stocks.slice(0, 30);
      }

      matchedElements.each((index, element) => {
        try {
          const columns = $(element).find('td');

          if (columns.length !== 12) {
            logger.debug('Skipping row with unexpected column count', {
              index,
              columnCount: columns.length
            });
            return;
          }

          const stock = this.extractStockData($, element, columns, index);
          if (stock) {
            stocks.push(stock);
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          logger.warn('Failed to parse stock row', {
            index,
            error: errorMessage
          });
        }
      });

      logger.info('Top low up HTML parsing completed', {
        totalStocks: stocks.length,
        limitedTo: Math.min(stocks.length, 30)
      });

      // 최대 30개로 제한
      return stocks.slice(0, 30);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to parse top low up HTML', { error: errorMessage });
      throw new Error(`Top low up HTML parsing failed: ${errorMessage}`);
    }
  }

  private extractStockData(
    _$: CheerioAPI,
    _element: unknown,
    columns: CheerioSelection,
    index: number
  ): StockData | null {
    try {
      const rank = parseInt(columns.eq(0).text().trim(), 10);
      const nameLink = columns.eq(2).find('a.tltle');
      const href = nameLink.attr('href') ?? '';
      const codeMatch = href.match(/code=(\d+)/);

      if (isNaN(rank) || !codeMatch) {
        logger.debug('Skipping row due to missing required fields', {
          index,
          hasRank: !isNaN(rank),
          hasCode: !!codeMatch
        });
        return null;
      }

      const priceChangeElement = columns.eq(4) as CheerioSelection;

      const stock: StockData = {
        rank,
        rateOfChangeFromLow: this.normalizeText(columns.eq(1).text()),
        name: this.normalizeText(nameLink.text()),
        code: codeMatch[1] ?? '',
        currentPrice: this.safeParseFloat(columns.eq(3)) ?? 0,
        priceChange: {
          direction: this.getPriceChangeDirection(priceChangeElement),
          value: this.safeParseFloat(priceChangeElement) ?? 0
        },
        dailyRateOfChange: this.normalizeText(columns.eq(5).text()),
        openingPrice: this.safeParseFloat(columns.eq(6)) ?? 0,
        highPrice: this.safeParseFloat(columns.eq(7)) ?? 0,
        lowPrice: this.safeParseFloat(columns.eq(8)) ?? 0,
        volume: this.safeParseFloat(columns.eq(9)) ?? 0,
        per: this.safeParseFloat(columns.eq(10)),
        roe: this.safeParseFloat(columns.eq(11))
      };

      return stock;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.debug('Error extracting stock data', {
        index,
        error: errorMessage
      });
      return null;
    }
  }

  private safeParseFloat(element: CheerioSelection): number | null {
    const text = element.text().trim().replace(/,/g, '');
    if (text === '' || text === 'N/A') {
      return null;
    }
    const number = parseFloat(text);
    return isNaN(number) ? null : number;
  }

  private getPriceChangeDirection(element: CheerioSelection): PriceChangeDirection {
    if (element.find('em.bu_pup2').length) return 'upper_limit';
    if (element.find('em.bu_pdown2').length) return 'lower_limit';
    if (element.find('em.bu_pup').length) return 'up';
    if (element.find('em.bu_pdn').length) return 'down';
    return 'flat';
  }

  private normalizeText(text: string): string {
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
}
