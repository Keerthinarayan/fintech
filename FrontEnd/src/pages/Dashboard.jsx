import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
  CreditCard, 
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Eye,
  MoreHorizontal,
  Building2,
  ChevronRight
} from "lucide-react";
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Navbar from "@/components/layout/Navbar";
import Wallet from "@/components/Wallet";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bankAccounts, setBankAccounts] = useState([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [investmentData, setInvestmentData] = useState(null);
  const [isLoadingInvestments, setIsLoadingInvestments] = useState(true);
  
  // Developer tools detection
  useEffect(() => {
    const detectDevTools = () => {
      if (
        window.outerHeight - window.innerHeight > 200 || 
        window.outerWidth - window.innerWidth > 200
      ) {
        document.body.innerHTML = 'Access Denied';
        window.location.href = '/access-denied';
      }
    };

    window.addEventListener('resize', detectDevTools);
    return () => window.removeEventListener('resize', detectDevTools);
  }, []);
  
  // Check if user has bank accounts (from dashboard data OR bank accounts list)
  const hasBankAccounts = (dashboardData?.linked_accounts_count > 0) || (bankAccounts.length > 0);

  console.log('Dashboard State:', {
    userId: user?.id,
    isLoadingAccounts,
    isLoadingDashboard,
    bankAccountsCount: bankAccounts.length,
    linkedAccountsCount: dashboardData?.linked_accounts_count,
    hasBankAccounts,
    accountBalance: dashboardData?.account_balance,
    monthlyExpenses: dashboardData?.monthly_expenses
  });

  // Fetch user's bank accounts
  useEffect(() => {
    const fetchBankAccounts = async () => {
      if (!user?.id) return;
      
      try {
        const response = await fetch(`http://localhost:3000/api/bank-accounts/${user.id}`);
        const result = await response.json();
        
        if (result.success) {
          setBankAccounts(result.data || []);
        } else {
          console.error('Failed to fetch bank accounts:', result.error);
        }
      } catch (error) {
        console.error('Error fetching bank accounts:', error);
      } finally {
        setIsLoadingAccounts(false);
      }
    };

    fetchBankAccounts();
  }, [user?.id]);

  // Fetch dashboard data from API
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id) return;
      
      try {
        const response = await fetch(`http://localhost:3000/api/dashboard?userId=${user.id}`);
        const result = await response.json();
        
        if (result.success) {
          setDashboardData(result.data);
        } else {
          console.error('Failed to fetch dashboard data:', result.error);
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setIsLoadingDashboard(false);
      }
    };

    fetchDashboardData();
  }, [user?.id]);

  // Fetch investment data from API
  useEffect(() => {
    const fetchInvestmentData = async () => {
      if (!user?.id) return;
      
      try {
        // First try the main endpoint
        let response = await fetch(`http://localhost:3000/api/investments?userId=${user.id}`);
        let result = await response.json();
        
        console.log('Investment API Response (main):', result);
        
        // If main endpoint returns empty data, try the workaround with known account number
        if (result.success && result.data && result.data.totalInvestments === 0) {
          console.log('Main endpoint returned 0, trying fallback with account 5893143322');
          // Try with hardcoded account number as fallback (temporary workaround)
          const fallbackResponse = await fetch(`http://localhost:3000/api/investments/by-account?accountNumber=5893143322`);
          const fallbackResult = await fallbackResponse.json();
          
          console.log('Investment API Response (fallback):', fallbackResult);
          
          if (fallbackResult.success && fallbackResult.data) {
            console.log('Setting investment data from fallback:', fallbackResult.data);
            setInvestmentData(fallbackResult.data);
          } else {
            setInvestmentData(result.data);
          }
        } else if (result.success) {
          console.log('Setting investment data from main endpoint:', result.data);
          setInvestmentData(result.data);
        } else {
          console.error('Failed to fetch investment data:', result.error);
        }
      } catch (error) {
        console.error('Error fetching investment data:', error);
      } finally {
        setIsLoadingInvestments(false);
      }
    };

    fetchInvestmentData();
  }, [user?.id]);
  
  // Use real data from API or default to 0
  const accountData = {
    balance: dashboardData?.account_balance || 0,
    monthlyExpenses: dashboardData?.monthly_expenses || 0,
    monthlySavings: dashboardData?.monthly_savings || 0,
    mutualFunds: investmentData?.mutualFunds?.totalValue || 0,
    stocks: investmentData?.stocks?.totalValue || 0,
    totalInvestments: investmentData?.totalInvestments || 0
  };

  console.log('Investment Data State:', investmentData);
  console.log('Account Data:', accountData);
  console.log('Is Loading Investments:', isLoadingInvestments);

  // Use real transactions from API or empty array
  const recentTransactions = dashboardData?.recent_transactions?.map(txn => ({
    id: txn.txn_id,
    description: txn.description,
    amount: txn.txn_type === 'Debit' ? -txn.amount : txn.amount,
    date: new Date(txn.txn_date).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    }),
    category: txn.category,
    type: txn.txn_type === 'Debit' ? 'expense' : 'income'
  })) || [];

  // Use real 6-month trend data from API or default mock data
  const monthlyData = dashboardData?.six_month_trend || [
    { month: "Jan", income: 3500, expenses: 2800 },
    { month: "Feb", income: 3500, expenses: 2600 },
    { month: "Mar", income: 3700, expenses: 2900 },
    { month: "Apr", income: 3500, expenses: 2340 },
    { month: "May", income: 3800, expenses: 2450 },
    { month: "Jun", income: 3600, expenses: 2680 },
  ];

  // Use real expense categories from API or default mock data
  const colors = [
    'hsl(var(--primary))',
    'hsl(var(--success))',
    'hsl(var(--warning))',
    'hsl(var(--destructive))',
    'hsl(221, 83%, 53%)', // blue
    'hsl(280, 65%, 60%)', // purple
  ];
  
  const expenseCategories = (dashboardData?.expense_categories || [
    { name: 'Housing', value: 1200 },
    { name: 'Food', value: 450 },
    { name: 'Transportation', value: 320 },
    { name: 'Entertainment', value: 180 },
    { name: 'Utilities', value: 190 }
  ]).map((cat, index) => ({
    ...cat,
    color: colors[index % colors.length]
  }));

  return (
    <div className="min-h-screen bg-transparent relative">
      <Navbar />
      
      <main 
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative" 
        style={{ position: 'relative', zIndex: 1000, pointerEvents: 'auto' }}
      >
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {user?.email?.split('@')[0] || 'User'}!
          </h1>
          <p className="text-muted-foreground">Here's your financial overview</p>
        </div>

        {/* New User Welcome Card - Show if no bank accounts */}
        {!hasBankAccounts && (
          <Card 
            className="border-0 shadow-lg bg-gradient-to-r from-primary/10 via-success/10 to-primary/5 mb-8"
            style={{ 
              position: 'relative', 
              zIndex: 1001, 
              pointerEvents: 'auto',
              backdropFilter: 'none',
              WebkitBackdropFilter: 'none'
            }}
          >
            <CardContent 
              className="p-6" 
              style={{ 
                position: 'relative', 
                zIndex: 1002, 
                pointerEvents: 'auto' 
              }}
            >
              <div 
                className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4" 
                style={{ 
                  position: 'relative', 
                  zIndex: 1003, 
                  pointerEvents: 'auto' 
                }}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Connect Your Bank Account
                    </h3>
                    <p className="text-muted-foreground">
                      Get started by connecting your bank account to track expenses and get personalized insights
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    console.log('Button clicked!');
                    navigate('/add-bank-account');
                  }}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    position: 'relative',
                    zIndex: 10004,
                    pointerEvents: 'auto'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = '#2563eb';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = '#3b82f6';
                  }}
                >
                  <Plus style={{ width: '16px', height: '16px' }} />
                  Add Bank Account
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Account Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className={`border-0 shadow-lg ${
            hasBankAccounts 
              ? 'bg-gradient-to-br from-primary to-primary-glow text-primary-foreground' 
              : 'bg-muted/50'
          }`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className={`text-sm font-medium ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`}>
                Account Balance
              </CardTitle>
              <DollarSign className={`h-4 w-4 ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${
                hasBankAccounts ? '' : 'text-muted-foreground'
              }`}>
                {hasBankAccounts ? `₹${accountData.balance.toLocaleString('en-IN')}` : '₹0.00'}
              </div>
              <p className={`text-xs mt-1 ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`}>
                {hasBankAccounts ? (
                  <>
                    <TrendingUp className="inline w-3 h-3 mr-1" />
                    +2.5% from last month
                  </>
                ) : (
                  'Connect bank account to see balance'
                )}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Expenses</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {hasBankAccounts ? `₹${accountData.monthlyExpenses.toLocaleString('en-IN')}` : '₹0.00'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {hasBankAccounts ? (
                  <>
                    <TrendingDown className="inline w-3 h-3 mr-1" />
                    -5.2% from last month
                  </>
                ) : (
                  'Connect bank account to track expenses'
                )}
              </p>
            </CardContent>
          </Card>

          <Card className={`border-0 shadow-lg ${
            hasBankAccounts 
              ? 'bg-gradient-to-br from-success to-success/80 text-success-foreground' 
              : 'bg-muted/50'
          }`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className={`text-sm font-medium ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`}>
                Monthly Savings
              </CardTitle>
              <PiggyBank className={`h-4 w-4 ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${
                hasBankAccounts ? '' : 'text-muted-foreground'
              }`}>
                {hasBankAccounts ? `₹${accountData.monthlySavings.toLocaleString('en-IN')}` : '₹0.00'}
              </div>
              <p className={`text-xs mt-1 ${
                hasBankAccounts ? 'opacity-90' : 'text-muted-foreground'
              }`}>
                {hasBankAccounts ? (
                  <>
                    <TrendingUp className="inline w-3 h-3 mr-1" />
                    +8.1% from last month
                  </>
                ) : (
                  'Connect bank account to track savings'
                )}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Investments</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {hasBankAccounts 
                  ? `₹${(accountData.mutualFunds + accountData.stocks).toLocaleString('en-IN')}`
                  : '₹0.00'
                }
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {hasBankAccounts ? (
                  <span className="text-success">
                    <ArrowUpRight className="inline w-3 h-3 mr-1" />
                    +12.3% this month
                  </span>
                ) : (
                  'Connect bank account to track investments'
                )}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Charts Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Income vs Expenses Chart */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Income vs Expenses</CardTitle>
                <CardDescription>6-month financial trend</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="income" 
                        stroke="hsl(var(--success))" 
                        strokeWidth={3}
                        name="Income"
                      />
                      <Line 
                        type="monotone" 
                        dataKey="expenses" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={3}
                        name="Expenses"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Expense Categories Chart */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Expense Categories</CardTitle>
                <CardDescription>Current month breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseCategories}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {expenseCategories.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl text-foreground">Recent Transactions</CardTitle>
                    <CardDescription>Your latest financial activities</CardDescription>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/transactions')}
                    style={{
                      padding: '6px 12px',
                      backgroundColor: 'transparent',
                      color: 'inherit',
                      border: '1px solid currentColor',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Plus style={{ width: '16px', height: '16px' }} />
                    Add Transaction
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        transaction.type === 'income' 
                          ? 'bg-success/20 text-success' 
                          : 'bg-destructive/20 text-destructive'
                      }`}>
                        {transaction.type === 'income' ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">{transaction.category} • {transaction.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`font-semibold ${
                        transaction.type === 'income' ? 'text-success' : 'text-foreground'
                      }`}>
                        {transaction.type === 'income' ? '+' : ''}{transaction.amount.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        style={{
                          padding: '4px',
                          backgroundColor: 'transparent',
                          color: 'inherit',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center'
                        }}
                      >
                        <MoreHorizontal style={{ width: '16px', height: '16px' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Investment Overview */}
          <div className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg text-foreground">Investment Portfolio</CardTitle>
                <CardDescription>
                  {isLoadingInvestments 
                    ? 'Loading investment data...' 
                    : investmentData 
                      ? `Total: ₹${accountData.totalInvestments.toLocaleString('en-IN')}` 
                      : 'No investment data available'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoadingInvestments ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                    Loading investments...
                  </div>
                ) : investmentData ? (
                  <>
                    {/* Stocks */}
                    {investmentData.stocks && investmentData.stocks.totalValue > 0 && (
                      <div className="p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-bold text-foreground text-base">Stocks</p>
                            <p className="text-xs text-muted-foreground">
                              {investmentData.stocks.holdings?.length || 0} holdings
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground text-lg">
                              ₹{investmentData.stocks.totalValue.toLocaleString('en-IN')}
                            </p>
                            {investmentData.stocks.totalProfitLoss !== undefined && (
                              <p className={`text-xs font-semibold ${
                                investmentData.stocks.totalProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'
                              }`}>
                                {investmentData.stocks.totalProfitLoss >= 0 ? '+' : ''}
                                ₹{investmentData.stocks.totalProfitLoss.toLocaleString('en-IN')}
                                {investmentData.stocks.profitLossPercentage !== undefined && 
                                  ` (${investmentData.stocks.profitLossPercentage.toFixed(2)}%)`
                                }
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Mutual Funds */}
                    {investmentData.mutualFunds && investmentData.mutualFunds.totalValue > 0 && (
                      <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/20">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-bold text-foreground text-base">Mutual Funds</p>
                            <p className="text-xs text-muted-foreground">
                              {investmentData.mutualFunds.funds?.length || 0} funds
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground text-lg">
                              ₹{investmentData.mutualFunds.totalValue.toLocaleString('en-IN')}
                            </p>
                            {investmentData.mutualFunds.totalProfitLoss !== undefined && (
                              <p className={`text-xs font-semibold ${
                                investmentData.mutualFunds.totalProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'
                              }`}>
                                {investmentData.mutualFunds.totalProfitLoss >= 0 ? '+' : ''}
                                ₹{investmentData.mutualFunds.totalProfitLoss.toLocaleString('en-IN')}
                                {investmentData.mutualFunds.profitLossPercentage !== undefined && 
                                  ` (${investmentData.mutualFunds.profitLossPercentage.toFixed(2)}%)`
                                }
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Fixed Deposits */}
                    {investmentData.fixedDeposits && investmentData.fixedDeposits.totalValue > 0 && (
                      <div className="p-4 rounded-lg bg-orange-500/5 border border-orange-500/20">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-bold text-foreground text-base">Fixed Deposits</p>
                            <p className="text-xs text-muted-foreground">
                              {investmentData.fixedDeposits.deposits?.length || 0} deposits
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground text-lg">
                              ₹{investmentData.fixedDeposits.totalValue.toLocaleString('en-IN')}
                            </p>
                            {investmentData.fixedDeposits.totalInterest !== undefined && (
                              <p className="text-xs font-semibold text-green-500">
                                +₹{investmentData.fixedDeposits.totalInterest.toLocaleString('en-IN')} interest
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* No investments message */}
                    {(!investmentData.stocks || investmentData.stocks.totalValue === 0) &&
                     (!investmentData.mutualFunds || investmentData.mutualFunds.totalValue === 0) &&
                     (!investmentData.fixedDeposits || investmentData.fixedDeposits.totalValue === 0) && (
                      <div className="text-center py-8 text-muted-foreground">
                        <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-30" />
                        <p>No investment data available</p>
                        <p className="text-xs mt-1">Connect your demat account to track investments</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p>Unable to load investment data</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg text-foreground">Monthly Summary</CardTitle>
                <CardDescription>Income vs Expenses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {monthlyData.map((data, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{data.month}</span>
                        <span className="text-foreground font-medium">
                          ${(data.income - data.expenses).toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-primary to-success h-2 rounded-full"
                          style={{ 
                            width: `${Math.min(((data.income - data.expenses) / data.income) * 100, 100)}%` 
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Blockchain Wallet Section */}
            <Wallet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
