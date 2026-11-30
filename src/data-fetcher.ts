import axios from 'axios';
import { StockData } from './types';
import * as dotenv from 'dotenv';

dotenv.config();

export class DataFetcher {
  /**
   * Fetch stock data from Yahoo Finance
   */
  static async fetchStockData(symbol: string): Promise<StockData> {
    try {
      const yfinanceFetcher = new YFinanceDataFetcher();
      return await yfinanceFetcher.fetchStockData(symbol);
    } catch (error) {
      throw new Error(
        `Failed to fetch data for ${symbol}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Fetch multiple stocks with rate limiting to avoid throttling
   */
  static async fetchMultipleStocks(symbols: string[]): Promise<StockData[]> {
    const results: StockData[] = [];
    const delayMs = 500; // 500ms delay between requests to avoid rate limiting
    
    for (let i = 0; i < symbols.length; i++) {
      try {
        const data = await this.fetchStockData(symbols[i]);
        results.push(data);
      } catch (error) {
        console.error(`Failed to fetch ${symbols[i]}: ${error instanceof Error ? error.message : String(error)}`);
        // Continue with next symbol instead of failing entire batch
      }
      
      // Add delay between requests (except after last one)
      if (i < symbols.length - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
    
    return results;
  }

  /**
   * Validate ticker symbol format
   */
  static isValidSymbol(symbol: string): boolean {
    // Basic validation: 1-5 uppercase letters
    return /^[A-Z]{1,5}$/.test(symbol.toUpperCase());
  }
}/**
 * Example: Alpha Vantage integration
 * Requires API key from https://www.alphavantage.co/
 */
export class AlphaVantageDataFetcher {
  private apiKey: string;
  private baseUrl = 'https://www.alphavantage.co/query';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async fetchFundamentals(symbol: string): Promise<any> {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'OVERVIEW',
          symbol: symbol.toUpperCase(),
          apikey: this.apiKey
        },
        timeout: 10000
      });

      if (response.data.Note) {
        throw new Error('API rate limit reached. Please try again later.');
      }

      if (!response.data.Symbol) {
        throw new Error(`Symbol ${symbol} not found`);
      }

      return response.data;
    } catch (error) {
      console.error(`Error fetching Alpha Vantage data: ${error}`);
      throw error;
    }
  }

  async fetchLatestPrice(symbol: string): Promise<number> {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol: symbol.toUpperCase(),
          apikey: this.apiKey
        },
        timeout: 10000
      });

      const quote = response.data['Global Quote'];
      
      // Debug: Log the response to see format
      if (!quote || Object.keys(quote).length === 0) {
        console.log(`No quote data for ${symbol}, API response:`, response.data);
        return 0;
      }

      const price = parseFloat(quote['05. price'] || quote.price || 0);
      if (price > 0) {
        return price;
      }
      
      console.log(`Empty price for ${symbol}, quote data:`, quote);
      return 0;
    } catch (error) {
      console.error(`Error fetching latest price: ${error}`);
      return 0; // Return 0 if price fetch fails
    }
  }

  async parseStockData(symbol: string, fundamentals: any, latestPrice: number): Promise<StockData> {
    // Alpha Vantage field names mapping
    const safeParse = (value: any): number | null => {
      if (value === undefined || value === null || value === 'None' || value === '') return null;
      const parsed = parseFloat(value);
      return isNaN(parsed) ? null : parsed;
    };

    // Use real-time price from GLOBAL_QUOTE endpoint
    // If price is 0, it means API rate limit was hit or price fetch failed
    const currentPrice = latestPrice;

    // ROE comes as decimal (0.34 = 34%), need to multiply by 100
    const roe = safeParse(fundamentals.ReturnOnEquityTTM);
    const roePercent = roe ? roe * 100 : 0;

    // Dividend yield comes as decimal (0.0093 = 0.93%), need to multiply by 100
    const dividendYield = safeParse(fundamentals.DividendYield);
    const dividendYieldPercent = dividendYield ? dividendYield * 100 : 0;

    // Profit margin comes as decimal (0.393 = 39.3%)
    const profitMargin = safeParse(fundamentals.ProfitMargin);
    const profitMarginPercent = profitMargin ? profitMargin * 100 : null;

    // Earnings growth comes as decimal (0.234 = 23.4%)
    const earningsGrowth = safeParse(fundamentals.QuarterlyEarningsGrowthYOY);
    const earningsGrowthPercent = earningsGrowth ? earningsGrowth * 100 : null;

    // Revenue growth comes as decimal (0.183 = 18.3%)
    const revenueGrowth = safeParse(fundamentals.QuarterlyRevenueGrowthYOY);
    const revenueGrowthPercent = revenueGrowth ? revenueGrowth * 100 : null;

    // Calculate price position: where price sits in 52-week range (0-100%)
    // 0% = at 52-week low (undervalued)
    // 100% = at 52-week high (overvalued)
    const low = safeParse(fundamentals['52WeekLow']);
    const high = safeParse(fundamentals['52WeekHigh']);
    let pricePosition: number | null = null;
    if (low && high && low !== high) {
      pricePosition = ((currentPrice - low) / (high - low)) * 100;
    }

    return {
      symbol: symbol.toUpperCase(),
      company_name: fundamentals.Name || 'Unknown',
      analyst_recommendation: null,
      price: currentPrice,
      pe_ratio: safeParse(fundamentals.PERatio) || safeParse(fundamentals.TrailingPE),
      pb_ratio: safeParse(fundamentals.PriceToBookRatio),
      dividend_yield: dividendYieldPercent,
      debt_to_equity: safeParse(fundamentals.DebtToEquity),
      current_ratio: safeParse(fundamentals.CurrentRatio),
      roe: roePercent,
      earnings_per_share: safeParse(fundamentals.EPS) || safeParse(fundamentals.DilutedEPSTTM),
      book_value_per_share: safeParse(fundamentals.BookValue),
      market_cap: safeParse(fundamentals.MarketCapitalization),
      fifty_two_week_high: safeParse(fundamentals['52WeekHigh']),
      fifty_two_week_low: safeParse(fundamentals['52WeekLow']),
      profit_margin: profitMarginPercent,
      earnings_growth: earningsGrowthPercent,
      revenue_growth: revenueGrowthPercent,
      price_position: pricePosition,
      ytd_change: null  // Alpha Vantage doesn't provide YTD data, use null
    };
  }
}

/**
 * YFinance data fetcher using yahoo-finance2
 * Primary data source - no API key required, unlimited requests
 */
export class YFinanceDataFetcher {
  private static lastRequestTime = 0;
  private static readonly MIN_DELAY_MS = 300; // Increased to 300ms for conservative rate limiting with fully sequential processing
  
  private static async throttle() {
    const now = Date.now();
    const timeSinceLastRequest = now - YFinanceDataFetcher.lastRequestTime;
    if (timeSinceLastRequest < YFinanceDataFetcher.MIN_DELAY_MS) {
      await new Promise(resolve => 
        setTimeout(resolve, YFinanceDataFetcher.MIN_DELAY_MS - timeSinceLastRequest)
      );
    }
    YFinanceDataFetcher.lastRequestTime = Date.now();
  }
  
  async fetchStockData(symbol: string): Promise<StockData> {
    try {
      // Apply rate limiting
      await YFinanceDataFetcher.throttle();
      
      // Import yahoo-finance2 - v11+ requires instantiation
      const YahooFinance = require('yahoo-finance2').default;
      const yf = new YahooFinance({ 
        suppressNotices: ['yahooSurvey'],
        validation: { logErrors: false }
      });
      
      // Fetch quote and summary data in PARALLEL instead of sequential
      // This roughly halves the wait time per stock (max(t1, t2) vs t1 + t2)
      const [quote, result] = await Promise.all([
        yf.quote(symbol),
        yf.quoteSummary(symbol, { 
          modules: ['financialData', 'defaultKeyStatistics', 'recommendationTrend']
        })
      ]);
      
      return this.parseStockData(symbol, quote, result);
    } catch (error) {
      throw new Error(
        `Failed to fetch data from yfinance for ${symbol}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private parseStockData(symbol: string, quote: any, summary: any): StockData {
    const safeParse = (value: any): number | null => {
      if (value === undefined || value === null || value === 'None' || value === '') return null;
      const parsed = parseFloat(value);
      return isNaN(parsed) ? null : parsed;
    };

    // Current price
    const currentPrice = safeParse(quote.regularMarketPrice);

    // P/E ratio
    const peRatio = safeParse(quote.trailingPE) || safeParse(summary?.financialData?.trailingPE);

    // P/B ratio  
    const pbRatio = safeParse(summary?.defaultKeyStatistics?.priceToBook);

    // Dividend yield - try quote first, then summaryDetail
    let dividendYield = safeParse(quote.dividendYield);
    if (dividendYield === null) {
      dividendYield = safeParse(summary?.summaryDetail?.dividendYield);
    }
    // Sanity check: cap dividend yield at 20% (anything higher is likely a data error)
    const dividendYieldPercent = dividendYield ? Math.min(dividendYield * 100, 20) : 0;

    // ROE (comes as decimal)
    const roe = safeParse(summary?.financialData?.returnOnEquity);
    const roePercent = roe ? roe * 100 : 0;

    // Debt to Equity
    const debtToEquity = safeParse(summary?.financialData?.debtToEquity);

    // Current ratio
    const currentRatio = safeParse(summary?.financialData?.currentRatio);

    // EPS
    const eps = safeParse(quote.epsTrailingTwelveMonths);

    // Book value per share
    const bookValue = safeParse(summary?.defaultKeyStatistics?.bookValue);

    // Market cap
    const marketCap = safeParse(quote.marketCap);

    // 52-week range
    const fiftyTwoWeekHigh = safeParse(quote.fiftyTwoWeekHigh);
    const fiftyTwoWeekLow = safeParse(quote.fiftyTwoWeekLow);

    // Profit margin (comes as decimal)
    const profitMargin = safeParse(summary?.financialData?.profitMargins);
    const profitMarginPercent = profitMargin ? profitMargin * 100 : null;

    // Earnings growth YoY (comes as decimal)
    const earningsGrowth = safeParse(summary?.financialData?.earningsGrowth);
    const earningsGrowthPercent = earningsGrowth ? earningsGrowth * 100 : null;

    // Revenue growth YoY (comes as decimal)
    const revenueGrowth = safeParse(summary?.financialData?.revenueGrowth);
    const revenueGrowthPercent = revenueGrowth ? revenueGrowth * 100 : null;

    const trend = summary?.recommendationTrend?.trend?.find((item: any) => item.period === '0m')
      ?? summary?.recommendationTrend?.trend?.[0]
    const recommendationCounts = {
      strongBuy: safeParse(trend?.strongBuy),
      buy: safeParse(trend?.buy),
      hold: safeParse(trend?.hold),
      sell: safeParse(trend?.sell),
      strongSell: safeParse(trend?.strongSell)
    }
    const trendAnalystCount = Object.values(recommendationCounts)
      .reduce<number>((total, count) => total + (count ?? 0), 0)
    const analystCount = trendAnalystCount > 0
      ? trendAnalystCount
      : safeParse(summary?.financialData?.numberOfAnalystOpinions)
    const recommendationMean = safeParse(summary?.financialData?.recommendationMean)
    const recommendationKey = String(summary?.financialData?.recommendationKey ?? '').toLowerCase().replace(/[\s-]+/g, '_')
    const ratingByKey: Record<string, string> = {
      strong_buy: 'Strong Buy',
      buy: 'Buy',
      hold: 'Hold',
      underperform: 'Underperform',
      sell: 'Sell',
      strong_sell: 'Strong Sell'
    }
    const meanForRating = recommendationMean ?? (
      trendAnalystCount > 0
        ? (
            (recommendationCounts.strongBuy ?? 0) +
            (recommendationCounts.buy ?? 0) * 2 +
            (recommendationCounts.hold ?? 0) * 3 +
            (recommendationCounts.sell ?? 0) * 4 +
            (recommendationCounts.strongSell ?? 0) * 5
          ) / trendAnalystCount
        : null
    )
    let analystRating = ratingByKey[recommendationKey] ?? null
    if (!analystRating && meanForRating !== null) {
      if (meanForRating <= 1.5) analystRating = 'Strong Buy'
      else if (meanForRating <= 2.5) analystRating = 'Buy'
      else if (meanForRating <= 3.5) analystRating = 'Hold'
      else if (meanForRating <= 4.5) analystRating = 'Underperform'
      else analystRating = 'Sell'
    }
    const analystRecommendation = analystRating || analystCount || recommendationMean !== null
      ? {
          rating: analystRating,
          analystCount,
          recommendationMean,
          targetMeanPrice: safeParse(summary?.financialData?.targetMeanPrice),
          ...recommendationCounts
        }
      : null

    // Price position in 52-week range
    let pricePosition: number | null = null;
    if (fiftyTwoWeekLow && fiftyTwoWeekHigh && fiftyTwoWeekLow !== fiftyTwoWeekHigh && currentPrice) {
      pricePosition = ((currentPrice - fiftyTwoWeekLow) / (fiftyTwoWeekHigh - fiftyTwoWeekLow)) * 100;
    }

    // Year-to-date change (January 1 to today)
    // Calculate from 52-week high/low and current price as proxy
    let ytdChange: number | null = null;
    if (currentPrice && fiftyTwoWeekHigh && fiftyTwoWeekLow && fiftyTwoWeekHigh !== fiftyTwoWeekLow) {
      // Estimate YTD change by extrapolating from 52-week performance
      // This is an approximation: 52-week change / days in 52 weeks * days in YTD
      const fiftyTwoWeekChange = ((currentPrice - fiftyTwoWeekLow) / fiftyTwoWeekLow) * 100 - 
                                 ((fiftyTwoWeekHigh - currentPrice) / currentPrice) * 100;
      
      // Better approach: use the 52-week change if available from quote
      if (quote.fiftyTwoWeekChangePercent !== undefined && quote.fiftyTwoWeekChangePercent !== null) {
        ytdChange = safeParse(quote.fiftyTwoWeekChangePercent);
      } else {
        // Fallback: estimate YTD from current position in 52-week range
        // If at 52-week low, assume -52% YTD; if at high, assume +52% YTD
        const dayOfYear = getDayOfYear();
        const daysInYear = 365;
        const percentOfYear = dayOfYear / daysInYear;
        
        // Rough estimate: scale 52-week change by year progress
        const estimatedFiftyTwoWeekChange = ((currentPrice - fiftyTwoWeekLow) / fiftyTwoWeekLow) * 100;
        ytdChange = estimatedFiftyTwoWeekChange * (percentOfYear / 0.5); // Assume peak was at mid-year
      }
    }

    return {
      symbol: symbol.toUpperCase(),
      company_name: quote.longName || quote.shortName || 'Unknown',
      analyst_recommendation: analystRecommendation,
      price: currentPrice || 0,
      pe_ratio: peRatio,
      pb_ratio: pbRatio,
      dividend_yield: dividendYieldPercent,
      debt_to_equity: debtToEquity,
      current_ratio: currentRatio,
      roe: roePercent,
      earnings_per_share: eps,
      book_value_per_share: bookValue,
      market_cap: marketCap,
      fifty_two_week_high: fiftyTwoWeekHigh,
      fifty_two_week_low: fiftyTwoWeekLow,
      profit_margin: profitMarginPercent,
      earnings_growth: earningsGrowthPercent,
      revenue_growth: revenueGrowthPercent,
      price_position: pricePosition,
      ytd_change: ytdChange
    };
  }
}

/**
 * Helper to calculate day of year (1-365)
 */
function getDayOfYear(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}
