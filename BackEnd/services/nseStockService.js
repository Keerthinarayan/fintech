const axios = require('axios');

/**
 * Stock Price Service
 * Fetches real-time stock prices from Yahoo Finance API (more reliable than NSE direct)
 */

// Stock symbol mapping for NSE stocks to Yahoo Finance format
const SYMBOL_MAPPING = {
  // Map common company names to Yahoo Finance symbols (NSE stocks use .NS suffix)
  'RELIANCE': 'RELIANCE.NS',
  'TCS': 'TCS.NS',
  'INFY': 'INFY.NS',
  'INFOSYS': 'INFY.NS',
  'HDFC': 'HDFCBANK.NS',
  'HDFCBANK': 'HDFCBANK.NS',
  'ICICIBANK': 'ICICIBANK.NS',
  'SBIN': 'SBIN.NS',
  'SBI': 'SBIN.NS',
  'BHARTIARTL': 'BHARTIARTL.NS',
  'AIRTEL': 'BHARTIARTL.NS',
  'ITC': 'ITC.NS',
  'KOTAKBANK': 'KOTAKBANK.NS',
  'LT': 'LT.NS',
  'AXISBANK': 'AXISBANK.NS',
  'TATASTEEL': 'TATASTEEL.NS',
  'TATA STEEL': 'TATASTEEL.NS',
  'WIPRO': 'WIPRO.NS',
  'HINDUNILVR': 'HINDUNILVR.NS',
  'HUL': 'HINDUNILVR.NS',
  'MARUTI': 'MARUTI.NS',
  'SUNPHARMA': 'SUNPHARMA.NS',
  'TITAN': 'TITAN.NS',
  'ASIANPAINT': 'ASIANPAINT.NS',
  'NESTLEIND': 'NESTLEIND.NS',
  'ULTRACEMCO': 'ULTRACEMCO.NS',
  'BAJFINANCE': 'BAJFINANCE.NS',
  'BAJAJFINSV': 'BAJAJFINSV.NS',
  'ONGC': 'ONGC.NS',
  'NTPC': 'NTPC.NS',
  'POWERGRID': 'POWERGRID.NS',
  'M&M': 'M&M.NS',
  'TECHM': 'TECHM.NS'
};

/**
 * Extract stock symbol from stock name and convert to Yahoo Finance format
 * Tries to find symbol from the stock name
 */
function extractSymbol(stockName) {
  if (!stockName) return null;
  
  // Clean the stock name
  const cleanName = stockName.toUpperCase().trim();
  
  // Check if it's already in our mapping
  if (SYMBOL_MAPPING[cleanName]) {
    return SYMBOL_MAPPING[cleanName];
  }
  
  // Try to extract symbol from patterns like "RELIANCE-EQ", "TCS Ltd", etc.
  const patterns = [
    /^([A-Z]+)-/,           // Match "RELIANCE-EQ" -> "RELIANCE"
    /^([A-Z]+)\s/,          // Match "TCS Ltd" -> "TCS"
    /^([A-Z]+)$/,           // Match "RELIANCE" -> "RELIANCE"
  ];
  
  for (const pattern of patterns) {
    const match = cleanName.match(pattern);
    if (match && match[1]) {
      const symbol = match[1];
      if (SYMBOL_MAPPING[symbol]) {
        return SYMBOL_MAPPING[symbol];
      }
      // Add .NS suffix for NSE stocks if not already there
      return symbol.endsWith('.NS') ? symbol : `${symbol}.NS`;
    }
  }
  
  // If no pattern matches, return the first word with .NS suffix
  const firstWord = cleanName.split(/[\s-]/)[0];
  return firstWord ? (firstWord.endsWith('.NS') ? firstWord : `${firstWord}.NS`) : null;
}

/**
 * Fetch real-time stock price from Yahoo Finance
 * @param {string} symbol - Stock symbol in Yahoo Finance format (e.g., 'RELIANCE.NS', 'TCS.NS')
 * @returns {Promise<Object>} - Stock price data
 */
async function fetchStockPrice(symbol) {
  if (!symbol) {
    throw new Error('Stock symbol is required');
  }

  // Ensure symbol has .NS suffix for NSE stocks
  const yahooSymbol = symbol.endsWith('.NS') ? symbol : `${symbol}.NS`;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${yahooSymbol}`;

  try {
    const response = await axios.get(url, {
      params: {
        interval: '1d',
        range: '1d'
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000,
    });

    if (!response.data || !response.data.chart || !response.data.chart.result || !response.data.chart.result[0]) {
      throw new Error('Invalid response from Yahoo Finance API');
    }

    const result = response.data.chart.result[0];
    const meta = result.meta;
    const quote = result.indicators.quote[0];

    const lastPrice = meta.regularMarketPrice || 0;
    const previousClose = meta.previousClose || meta.chartPreviousClose || 0;
    const change = lastPrice - previousClose;
    const pChange = previousClose > 0 ? (change / previousClose) * 100 : 0;

    return {
      success: true,
      symbol: yahooSymbol,
      companyName: meta.symbol || yahooSymbol,
      lastPrice: parseFloat(lastPrice.toFixed(2)),
      change: parseFloat(change.toFixed(2)),
      pChange: parseFloat(pChange.toFixed(2)),
      previousClose: parseFloat(previousClose.toFixed(2)),
      open: parseFloat((quote.open?.[0] || 0).toFixed(2)),
      close: parseFloat((quote.close?.[quote.close.length - 1] || lastPrice).toFixed(2)),
      high: parseFloat((quote.high?.[0] || 0).toFixed(2)),
      low: parseFloat((quote.low?.[0] || 0).toFixed(2)),
      volume: quote.volume?.[0] || 0,
      lastUpdated: new Date().toISOString(),
      source: 'Yahoo Finance'
    };

  } catch (error) {
    console.error(`Error fetching price for ${yahooSymbol}:`, error.message);
    
    // Return error but don't throw, so we can continue with other stocks
    return {
      success: false,
      symbol: yahooSymbol,
      error: error.message,
      lastPrice: null
    };
  }
}

/**
 * Fetch prices for multiple stocks in parallel
 * @param {Array<string>} symbols - Array of NSE stock symbols
 * @returns {Promise<Object>} - Map of symbol to price data
 */
async function fetchMultipleStockPrices(symbols) {
  if (!symbols || symbols.length === 0) {
    return {};
  }

  // Remove duplicates
  const uniqueSymbols = [...new Set(symbols)];

  // Fetch all prices in parallel with a small delay between requests
  const pricePromises = uniqueSymbols.map((symbol, index) => {
    // Add delay to avoid rate limiting
    return new Promise(resolve => {
      setTimeout(async () => {
        const priceData = await fetchStockPrice(symbol);
        resolve({ symbol, data: priceData });
      }, index * 200); // 200ms delay between each request
    });
  });

  const results = await Promise.all(pricePromises);

  // Convert array to map
  const priceMap = {};
  results.forEach(({ symbol, data }) => {
    priceMap[symbol] = data;
  });

  return priceMap;
}

/**
 * Get real-time price for a stock by name
 * Attempts to extract symbol from stock name and fetch price
 */
async function getStockPriceByName(stockName) {
  const symbol = extractSymbol(stockName);
  
  if (!symbol) {
    return {
      success: false,
      error: 'Could not extract stock symbol from name',
      stockName,
      lastPrice: null
    };
  }

  return await fetchStockPrice(symbol);
}

module.exports = {
  fetchStockPrice,
  fetchMultipleStockPrices,
  getStockPriceByName,
  extractSymbol,
  SYMBOL_MAPPING
};
