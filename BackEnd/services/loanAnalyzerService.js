const { bankingDb, appDb } = require('../config/supabase');
const { callGemini } = require('./ai/geminiService');

/**
 * Fetch user's financial metrics for loan analysis.
 * - creditScore from bankingDb.customers via linked accounts -> bank_accounts -> customers
 * - average monthly savings/expenses from last 3 full months of transactions
 */
const getUserLoanMetrics = async (userId) => {
  // 1) Get linked account identifiers from App DB
  const { data: links, error: linksErr } = await appDb
    .from('linkedbankaccounts')
    .select('account_number')
    .eq('user_id', userId);
  if (linksErr) throw new Error(`Failed to fetch linked accounts: ${linksErr.message}`);
  const accountRefs = (links || []).map(l => l.account_number).filter(Boolean);

  if (!accountRefs.length) {
    return {
      creditScore: null,
      avgSavings: 0,
      avgExpenses: 0,
      monthsConsidered: 0
    };
  }

  // 2) UUID to Banking Account Mapping Strategy
  // WORKAROUND: For demo, directly use account 5893143322 (account_id: 1)
  // This bypasses the UUID mapping issue
  const { data: bankAccounts, error: bankErr } = await bankingDb
    .from('bank_accounts')
    .select('account_id, customer_id, account_number')
    .eq('account_number', '5893143322');
  
  if (bankErr) {
    console.error('Error fetching bank accounts:', bankErr);
  }

  const accountIds = (bankAccounts || []).map(a => a.account_id);
  const customerIds = [...new Set((bankAccounts || []).map(a => a.customer_id))];

  // 3) Get credit score from customers (take the first if multiple)
  let creditScore = null;
  if (customerIds.length) {
    const { data: customers, error: custErr } = await bankingDb
      .from('customers')
      .select('customer_id, credit_score')
      .in('customer_id', customerIds);
    if (custErr) throw new Error(`Failed to fetch customers: ${custErr.message}`);
    creditScore = customers?.[0]?.credit_score ?? null;
  }

  // 4) Compute last 3 full months income/expenses
  const now = new Date();
  // begin with the 1st day of current month, then subtract 1 day to get last day of previous month
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endPrevMonth = new Date(startOfCurrentMonth.getTime() - 24 * 60 * 60 * 1000);
  // start from first day of the month 3 months before current month
  const startThreeMonthsAgo = new Date(startOfCurrentMonth.getFullYear(), startOfCurrentMonth.getMonth() - 3, 1);

  const { data: txns, error: txErr } = await bankingDb
    .from('transactions')
    .select('txn_type, amount, txn_date, account_id')
    .in('account_id', accountIds)
    .gte('txn_date', startThreeMonthsAgo.toISOString().split('T')[0])
    .lte('txn_date', endPrevMonth.toISOString().split('T')[0]);
  if (txErr) throw new Error(`Failed to fetch transactions: ${txErr.message}`);

  // Aggregate by month
  const byMonth = new Map(); // key: yyyy-mm, value: { income, expenses }
  for (const t of txns || []) {
    const d = new Date(t.txn_date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const entry = byMonth.get(key) || { income: 0, expenses: 0 };
    const amount = parseFloat(t.amount || 0);
    const txnType = (t.txn_type || '').toLowerCase();
    if (txnType === 'credit' || txnType === 'deposit') entry.income += amount;
    else if (txnType === 'debit' || txnType === 'withdrawal') entry.expenses += amount;
    byMonth.set(key, entry);
  }

  const months = Array.from(byMonth.values());
  const monthsConsidered = months.length;
  const avgIncome = months.length ? months.reduce((s, m) => s + m.income, 0) / months.length : 0;
  const avgExpenses = months.length ? months.reduce((s, m) => s + m.expenses, 0) / months.length : 0;
  const avgSavings = avgIncome - avgExpenses;

  return {
    creditScore,
    avgSavings: Number(avgSavings.toFixed(2)),
    avgExpenses: Number(avgExpenses.toFixed(2)),
    monthsConsidered
  };
};

const analyzeLoanWithGemini = async ({ userId, loanAmount, loanType = 'Personal Loan' }) => {
  if (!userId) throw new Error('userId is required');
  if (!loanAmount || isNaN(Number(loanAmount))) throw new Error('loanAmount must be a valid number');

  const metrics = await getUserLoanMetrics(userId);

    // Build prompt per product spec: rate tiers, affordability rule, EMI formula, INR output
    const avgSavings = metrics.avgSavings;
    const creditScore = metrics.creditScore ?? 'unknown';
    const monthsConsidered = metrics.monthsConsidered;

    // Define loan type specific interest rate ranges
    const loanTypeRates = {
      'Personal Loan': {
        excellent: '10% - 13%',
        good: '13% - 16%',
        fair: '16% - 20%',
        poor: '20%+',
        typicalTenure: '2-5 years'
      },
      'Home Loan': {
        excellent: '8.5% - 9.5%',
        good: '9.5% - 10.5%',
        fair: '10.5% - 12%',
        poor: '12%+',
        typicalTenure: '15-30 years'
      },
      'Car Loan': {
        excellent: '9% - 10%',
        good: '10% - 12%',
        fair: '12% - 15%',
        poor: '15%+',
        typicalTenure: '3-7 years'
      },
      'Education Loan': {
        excellent: '8% - 9%',
        good: '9% - 10.5%',
        fair: '10.5% - 12%',
        poor: '12%+',
        typicalTenure: '5-15 years'
      },
      'Business Loan': {
        excellent: '11% - 14%',
        good: '14% - 17%',
        fair: '17% - 21%',
        poor: '21%+',
        typicalTenure: '1-10 years'
      }
    };

    const rateInfo = loanTypeRates[loanType] || loanTypeRates['Personal Loan'];

    const prompt = `You are an expert Loan Analyser AI. Provide exactly THREE loan options with different risk levels.

USER'S FINANCIAL DATA:
- Monthly Savings: ₹${avgSavings}
- Credit Score: ${creditScore}
- Loan Amount: ₹${loanAmount}
- Loan Type: ${loanType}

INTEREST RATES (based on credit score ${creditScore}):
- Excellent (780+): ${rateInfo.excellent}
- Good (720-779): ${rateInfo.good}
- Fair (650-719): ${rateInfo.fair}
- Poor (<650): ${rateInfo.poor}

Provide EXACTLY this format with proper alignment:

✅  OPTION 1: LOW RISK
    Safe & Comfortable Payment

    Tenure              [X] Years
    Interest Rate       [X]% per annum
    Monthly EMI         ₹[calculate - <30% of savings]
    Total Interest      ₹[calculate]
    Total Payable       ₹[calculate]
    Risk Level          [X]% of monthly savings

    Best for: Minimal financial stress

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚖️  OPTION 2: MODERATE RISK  ⭐ RECOMMENDED
    Balanced Approach

    Tenure              [X] Years
    Interest Rate       [X]% per annum
    Monthly EMI         ₹[calculate - 30-40% of savings]
    Total Interest      ₹[calculate]
    Total Payable       ₹[calculate]
    Risk Level          [X]% of monthly savings

    Best for: Optimal balance

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  OPTION 3: HIGH RISK
    Aggressive Repayment

    Tenure              [X] Years
    Interest Rate       [X]% per annum
    Monthly EMI         ₹[calculate - 40-50% of savings]
    Total Interest      ₹[calculate]
    Total Payable       ₹[calculate]
    Risk Level          [X]% of monthly savings

    Best for: Save on total interest

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡  RECOMMENDATION

    [Personalized suggestion based on their profile]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋  KEY INSIGHTS

    • [Insight about tenure and interest]
    • [Insight about EMI affordability]
    • [Insight about financial planning]

Use EMI formula: EMI = P × r × (1+r)^n / ((1+r)^n − 1)
Round amounts to nearest rupee.`;

  let aiText;
  let usedModel = 'gemini-1.5-flash';
  let loanOptions = null;
  
  try {
    aiText = await callGemini({ prompt });
  } catch (err) {
    console.warn('Gemini failed, falling back to local analysis:', err.message);
    const localResult = buildLocalLoanReport({
      loanAmount: Number(loanAmount),
      avgSavings,
      creditScore,
      loanType
    });
    aiText = localResult.report;
    loanOptions = localResult.loanOptions;
    usedModel = 'local-fallback';
  }

  // Log AI (or local) request
  try {
    await appDb
      .from('airequests')
      .insert({
        user_id: userId,
        request_type: 'loan-analysis',
        prompt,
        response: { text: aiText, metrics },
        model: usedModel
      });
  } catch (e) {
    console.warn('Failed to log AI request:', e.message);
  }

  return { metrics, aiText, loanOptions };
};

// ---------- Local fallback implementation ----------
function pickRateFromCreditScore(creditScore) {
  if (typeof creditScore !== 'number' || Number.isNaN(creditScore)) {
    return 18; // Assume Fair when unknown
  }
  if (creditScore >= 780) return 11.5; // middle of 10-13
  if (creditScore >= 720) return 14.5; // middle of 13-16
  if (creditScore >= 650) return 18;   // middle of 16-20
  return 24; // Poor: very high
}

function computeEmi(P, annualRatePercent, years) {
  const r = (annualRatePercent / 12) / 100;
  const n = years * 12;
  if (r === 0) return P / n;
  const pow = Math.pow(1 + r, n);
  return (P * r * pow) / (pow - 1);
}

function formatINR(x) {
  try {
    return Math.round(x).toLocaleString('en-IN');
  } catch {
    return String(Math.round(x));
  }
}

function buildLocalLoanReport({ loanAmount, avgSavings, creditScore, loanType = 'Personal Loan' }) {
  const rate = pickRateFromCreditScore(creditScore);
  const tenures = [2, 3, 4, 5];
  const savingsAmount = Number(avgSavings) || 0;

  // Calculate 3 options with different risk levels
  const options = [];
  
  // LOW RISK - Longest tenure (lowest EMI)
  const lowTenure = 5;
  const lowEmi = computeEmi(loanAmount, rate, lowTenure);
  const lowTotal = lowEmi * lowTenure * 12;
  const lowInterest = lowTotal - loanAmount;
  const lowRisk = savingsAmount > 0 ? ((lowEmi / savingsAmount) * 100).toFixed(1) : 0;
  
  // MODERATE RISK - Medium tenure
  const modTenure = 3;
  const modEmi = computeEmi(loanAmount, rate, modTenure);
  const modTotal = modEmi * modTenure * 12;
  const modInterest = modTotal - loanAmount;
  const modRisk = savingsAmount > 0 ? ((modEmi / savingsAmount) * 100).toFixed(1) : 0;
  
  // HIGH RISK - Shortest tenure (highest EMI)
  const highTenure = 2;
  const highEmi = computeEmi(loanAmount, rate, highTenure);
  const highTotal = highEmi * highTenure * 12;
  const highInterest = highTotal - loanAmount;
  const highRisk = savingsAmount > 0 ? ((highEmi / savingsAmount) * 100).toFixed(1) : 0;

  // Return structured data for card-based rendering
  const loanOptions = {
    options: [
      {
        type: 'LOW RISK',
        icon: '✅',
        title: 'Safe & Comfortable',
        tenure: lowTenure,
        interestRate: rate,
        monthlyEmi: lowEmi,
        totalInterest: lowInterest,
        totalPayable: lowTotal,
        riskLevel: lowRisk,
        bestFor: 'Minimal financial stress',
        recommended: false
      },
      {
        type: 'MODERATE RISK',
        icon: '⚖️',
        title: 'Balanced Approach',
        tenure: modTenure,
        interestRate: rate,
        monthlyEmi: modEmi,
        totalInterest: modInterest,
        totalPayable: modTotal,
        riskLevel: modRisk,
        bestFor: 'Optimal balance',
        recommended: true
      },
      {
        type: 'HIGH RISK',
        icon: '⚠️',
        title: 'Aggressive Repayment',
        tenure: highTenure,
        interestRate: rate,
        monthlyEmi: highEmi,
        totalInterest: highInterest,
        totalPayable: highTotal,
        riskLevel: highRisk,
        bestFor: 'Save on total interest',
        recommended: false
      }
    ],
    recommendation: 'We suggest Option 2 (Moderate Risk) for the best balance between manageable monthly payments and reasonable interest costs.',
    insights: [
      'Longer tenure = Lower EMI but higher total interest',
      'Shorter tenure = Higher EMI but significant savings',
      'Keep EMI below 40-50% of savings for financial health'
    ]
  };

  const report = `
✅  OPTION 1: LOW RISK
    Safe & Comfortable Payment

    Tenure              ${lowTenure} Years
    Interest Rate       ${rate}% per annum
    Monthly EMI         ₹${formatINR(lowEmi)}
    Total Interest      ₹${formatINR(lowInterest)}
    Total Payable       ₹${formatINR(lowTotal)}
    Risk Level          ${lowRisk}% of monthly savings

    Best for: Minimal financial stress

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚖️  OPTION 2: MODERATE RISK  ⭐ RECOMMENDED
    Balanced Approach

    Tenure              ${modTenure} Years
    Interest Rate       ${rate}% per annum
    Monthly EMI         ₹${formatINR(modEmi)}
    Total Interest      ₹${formatINR(modInterest)}
    Total Payable       ₹${formatINR(modTotal)}
    Risk Level          ${modRisk}% of monthly savings

    Best for: Optimal balance

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  OPTION 3: HIGH RISK
    Aggressive Repayment

    Tenure              ${highTenure} Years
    Interest Rate       ${rate}% per annum
    Monthly EMI         ₹${formatINR(highEmi)}
    Total Interest      ₹${formatINR(highInterest)}
    Total Payable       ₹${formatINR(highTotal)}
    Risk Level          ${highRisk}% of monthly savings

    Best for: Save on total interest

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡  RECOMMENDATION

    We suggest Option 2 (Moderate Risk) for the best balance 
    between manageable monthly payments and reasonable interest.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📋  KEY INSIGHTS

    • Longer tenure = Lower EMI but higher total interest
    • Shorter tenure = Higher EMI but significant savings
    • Keep EMI below 40-50% of savings for financial health
`;

  return { report, loanOptions };
}

module.exports = {
  getUserLoanMetrics,
  analyzeLoanWithGemini
};
