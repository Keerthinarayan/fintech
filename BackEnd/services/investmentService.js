const { appDb, bankingDb } = require('../config/supabase');

/**
 * Get comprehensive investment data for a user
 * Fetches stocks, mutual funds, and fixed deposits
 */
const getInvestmentsData = async (userId) => {
  try {
    // Step 1: Get linked bank accounts from app database
    const { data: linkedAccounts, error: linkedError } = await appDb
      .from('linkedbankaccounts')
      .select('*')
      .eq('user_id', userId);

    if (linkedError) {
      throw new Error(`Error fetching linked accounts: ${linkedError.message}`);
    }

    if (!linkedAccounts || linkedAccounts.length === 0) {
      return {
        totalInvestments: 0,
        stocks: { totalValue: 0, holdings: [], count: 0 },
        mutualFunds: { totalValue: 0, funds: [], count: 0 },
        fixedDeposits: { totalValue: 0, deposits: [], count: 0 },
        breakdown: { stocks: 0, mutualFunds: 0, fixedDeposits: 0 },
        message: 'No linked bank accounts found'
      };
    }

    // Get all account numbers
    const accountNumbers = linkedAccounts.map(acc => acc.account_number);

    // Step 2: Get bank accounts from banking database
    const { data: bankAccounts, error: bankError } = await bankingDb
      .from('bank_accounts')
      .select('*')
      .in('account_number', accountNumbers);

    if (bankError) {
      throw new Error(`Error fetching bank accounts: ${bankError.message}`);
    }

    if (!bankAccounts || bankAccounts.length === 0) {
      return {
        totalInvestments: 0,
        stocks: { totalValue: 0, holdings: [], count: 0 },
        mutualFunds: { totalValue: 0, funds: [], count: 0 },
        fixedDeposits: { totalValue: 0, deposits: [], count: 0 },
        breakdown: { stocks: 0, mutualFunds: 0, fixedDeposits: 0 },
        message: 'No matching bank accounts found in banking database'
      };
    }

    // Get customer IDs and account IDs
    const customerIds = [...new Set(bankAccounts.map(acc => acc.customer_id).filter(Boolean))];
    const accountIds = bankAccounts.map(acc => acc.account_id).filter(Boolean);

    // Step 3: Fetch all investment data in parallel
    const [dematData, mutualFundsData, fixedDepositsData] = await Promise.all([
      // Get demat accounts
      bankingDb
        .from('demat_accounts')
        .select('*')
        .in('customer_id', customerIds),
      // Get mutual funds
      bankingDb
        .from('mutual_funds')
        .select('*')
        .in('customer_id', customerIds),
      // Get fixed deposits
      bankingDb
        .from('fixed_deposits')
        .select('*')
        .in('customer_id', customerIds)
        .in('account_id', accountIds)
    ]);

    // Step 4: Get stock holdings
    const dematIds = dematData.data?.map(d => d.demat_id).filter(Boolean) || [];
    let holdings = [];
    
    if (dematIds.length > 0) {
      const { data: holdingsData } = await bankingDb
        .from('holdings')
        .select('*')
        .in('demat_id', dematIds);
      holdings = holdingsData || [];
    }

    // Step 5: Calculate totals
    const stocksTotal = holdings.reduce((sum, holding) => {
      return sum + (holding.quantity * holding.current_price);
    }, 0);

    const mutualFundsTotal = mutualFundsData.data?.reduce((sum, fund) => {
      return sum + parseFloat(fund.current_value || 0);
    }, 0) || 0;

    const fixedDepositsTotal = fixedDepositsData.data?.reduce((sum, fd) => {
      return sum + parseFloat(fd.deposit_amount || 0);
    }, 0) || 0;

    const totalInvestments = stocksTotal + mutualFundsTotal + fixedDepositsTotal;

    // Step 6: Calculate P&L for stocks
    const stocksWithPnL = holdings.map(holding => {
      const investedValue = holding.quantity * holding.bought_price;
      const currentValue = holding.quantity * holding.current_price;
      const profitLoss = currentValue - investedValue;
      const profitLossPercentage = investedValue > 0 
        ? ((profitLoss / investedValue) * 100).toFixed(2) 
        : 0;

      return {
        stock_name: holding.name || holding.stock_name, // Support both field names
        quantity: holding.quantity,
        bought_price: holding.bought_price,
        current_price: holding.current_price,
        invested_value: investedValue,
        current_value: currentValue,
        profit_loss: profitLoss,
        profit_loss_percentage: profitLossPercentage
      };
    });

    const totalStocksProfitLoss = stocksWithPnL.reduce((sum, stock) => sum + stock.profit_loss, 0);
    const totalStocksInvested = stocksWithPnL.reduce((sum, stock) => sum + stock.invested_value, 0);
    const stocksProfitLossPercentage = totalStocksInvested > 0 
      ? ((totalStocksProfitLoss / totalStocksInvested) * 100).toFixed(2) 
      : 0;

    // Step 7: Calculate P&L for mutual funds
    const mutualFundsWithPnL = mutualFundsData.data?.map(fund => {
      const investedValue = parseFloat(fund.invested_amount || 0);
      const currentValue = parseFloat(fund.current_value || 0);
      const profitLoss = currentValue - investedValue;
      const profitLossPercentage = investedValue > 0 
        ? ((profitLoss / investedValue) * 100).toFixed(2) 
        : 0;

      return {
        fund_name: fund.fund_name,
        units: fund.units,
        nav: fund.nav,
        invested_amount: investedValue,
        current_value: currentValue,
        profit_loss: profitLoss,
        profit_loss_percentage: profitLossPercentage
      };
    }) || [];

    const totalMFProfitLoss = mutualFundsWithPnL.reduce((sum, fund) => sum + fund.profit_loss, 0);
    const totalMFInvested = mutualFundsWithPnL.reduce((sum, fund) => sum + fund.invested_amount, 0);
    const mfProfitLossPercentage = totalMFInvested > 0 
      ? ((totalMFProfitLoss / totalMFInvested) * 100).toFixed(2) 
      : 0;

    // Step 8: Format fixed deposits
    const formattedFDs = fixedDepositsData.data?.map(fd => {
      const amount = parseFloat(fd.deposit_amount || 0);
      const interestRate = parseFloat(fd.interest_rate || 0);
      const tenureMonths = parseInt(fd.tenure_months || 0);
      const interestEarned = parseFloat(fd.interest_earned || 0);

      return {
        amount: amount,
        interest_rate: interestRate,
        tenure_months: tenureMonths,
        maturity_date: fd.maturity_date,
        interest_earned: interestEarned,
        maturity_amount: amount + interestEarned
      };
    }) || [];

    const totalFDInterest = formattedFDs.reduce((sum, fd) => sum + fd.interest_earned, 0);

    return {
      totalInvestments,
      stocks: {
        totalValue: stocksTotal,
        holdings: stocksWithPnL,
        count: stocksWithPnL.length,
        totalProfitLoss: totalStocksProfitLoss,
        profitLossPercentage: stocksProfitLossPercentage
      },
      mutualFunds: {
        totalValue: mutualFundsTotal,
        funds: mutualFundsWithPnL,
        count: mutualFundsWithPnL.length,
        totalProfitLoss: totalMFProfitLoss,
        profitLossPercentage: mfProfitLossPercentage
      },
      fixedDeposits: {
        totalValue: fixedDepositsTotal,
        deposits: formattedFDs,
        count: formattedFDs.length,
        totalInterest: totalFDInterest
      },
      breakdown: {
        stocks: stocksTotal,
        mutualFunds: mutualFundsTotal,
        fixedDeposits: fixedDepositsTotal
      },
      percentageBreakdown: totalInvestments > 0 ? {
        stocks: ((stocksTotal / totalInvestments) * 100).toFixed(2),
        mutualFunds: ((mutualFundsTotal / totalInvestments) * 100).toFixed(2),
        fixedDeposits: ((fixedDepositsTotal / totalInvestments) * 100).toFixed(2)
      } : null
    };

  } catch (error) {
    console.error('Investment service error:', error);
    throw error;
  }
};

module.exports = {
  getInvestmentsData
};
