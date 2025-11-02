import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedButton } from "@/components/ui/animated-button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

import { 
  TrendingUp, 
  TrendingDown, 
  Brain,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  RefreshCw,
  BarChart3,
  PieChart
} from "lucide-react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Navbar from "@/components/layout/Navbar";
import TradingViewWidget from "@/components/TradingViewWidget";
import PortfolioPerformanceChart from "@/components/PortfolioPerformanceChart";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const Stocks = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [realtime, setRealtime] = useState(false);
  const [customerData, setCustomerData] = useState(null);
  const [dematData, setDematData] = useState(null);
  const [error, setError] = useState(null);
  const [aiInsights, setAiInsights] = useState([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [summary, setSummary] = useState({
    totalHoldings: 0,
    totalValue: 0,
    totalInvestment: 0,
    totalGainLoss: 0,
    totalGainLossPercent: 0
  });
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch holdings from API using logged-in user's ID
  const fetchHoldings = async (useRealtime = false) => {
    try {
      setLoading(true);
      setError(null);
      
      if (!user?.id) {
        setError('Please log in to view your holdings');
        setLoading(false);
        return;
      }

      // Try to fetch by user ID first
      let url = `${API_BASE_URL}/holdings/user/${user.id}${useRealtime ? '?realtime=true' : ''}`;
      console.log('Fetching holdings from:', url);
      
      let response = await fetch(url);
      let result = await response.json();
      
      // If user endpoint fails, try account number endpoint as fallback
      // TODO: Get account number from user profile/context
      if (!response.ok || !result.success) {
        console.warn('User endpoint failed, trying account number fallback...');
        const fallbackAccountNumber = '5893143322'; // TODO: Get from user context
        url = `${API_BASE_URL}/holdings/account/${fallbackAccountNumber}${useRealtime ? '?realtime=true' : ''}`;
        console.log('Trying fallback URL:', url);
        
        response = await fetch(url);
        result = await response.json();
      }
      
      if (!response.ok) {
        throw new Error(result.message || `HTTP error! status: ${response.status}`);
      }
      
      if (result.success && result.data) {
        const apiData = result.data;
        
        // Map API data to frontend format (normalize field names)
        const normalizedHoldings = apiData.holdings.map(h => ({
          ...h,
          stock_name: h.name,
          average_price: h.bought_price,
          current_value: h.currentValue,
          gain_loss: h.gainLoss,
          gain_loss_percent: h.gainLossPercent,
          priceSource: h.price_source
        }));
        
        setPortfolio(normalizedHoldings);
        setSummary(apiData.summary);
        setCustomerData(apiData.customer);
        setDematData(apiData.dematAccounts?.[0]);
        setRealtime(result.realtime);
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error('Error fetching holdings:', error);
      setError(error.message || 'Failed to fetch holdings');
    } finally {
      setLoading(false);
    }
  };

  // Refresh with real-time prices
  const refreshRealtime = async () => {
    setRefreshing(true);
    await fetchHoldings(true);
    setRefreshing(false);
  };

  // Initial load - fetch when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchHoldings(false); // Start with database prices
    }
  }, [isAuthenticated, user]);

  // Fetch AI insights on component mount
  useEffect(() => {
    fetchAIInsights();
  }, []);

  // Fetch AI insights from API
  const fetchAIInsights = async () => {
    try {
      setLoadingInsights(true);
      const url = `${API_BASE_URL}/ai-insights`;
      console.log('Fetching AI insights from:', url);
      
      const response = await fetch(url);
      const result = await response.json();
      
      if (result.success && result.data && result.data.insights) {
        setAiInsights(result.data.insights);
        console.log('✅ AI insights loaded:', result.data.insights.length);
      }
    } catch (error) {
      console.error('Error fetching AI insights:', error);
      // Keep empty array on error
    } finally {
      setLoadingInsights(false);
    }
  };

  const marketData = [
    { symbol: "NIFTY", name: "NIFTY 50", price: 21450.75, change: 125.30, changePercent: 0.59 },
    { symbol: "SENSEX", name: "BSE SENSEX", price: 70856.23, change: -89.45, changePercent: -0.13 },
    { symbol: "BANKNIFTY", name: "BANK NIFTY", price: 46780.40, change: 245.80, changePercent: 0.53 },
  ];

  const getInsightColor = (type) => {
    switch (type.toLowerCase()) {
      case "technical": return "bg-primary/20 text-primary border-primary/30";
      case "sentiment": return "bg-success/20 text-success border-success/30";
      case "quantitative": return "bg-warning/20 text-warning border-warning/30";
      case "sectoral": return "bg-destructive/20 text-destructive border-destructive/30";
      case "buy": return "bg-success/20 text-success border-success/30";
      case "sell": return "bg-destructive/20 text-destructive border-destructive/30";
      case "hold": return "bg-warning/20 text-warning border-warning/30";
      default: return "bg-muted text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent relative">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-lg text-muted-foreground">Loading holdings...</span>
          </div>
        </main>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-transparent relative">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <div className="text-destructive text-lg font-semibold mb-2">
                  {error}
                </div>
                {!isAuthenticated && (
                  <p className="text-muted-foreground mb-4">
                    Please sign in to view your stock portfolio
                  </p>
                )}
                {isAuthenticated && error.includes('not found') && (
                  <p className="text-muted-foreground mb-4">
                    Your account may not have banking data linked yet. Please contact support.
                  </p>
                )}
                <AnimatedButton onClick={() => fetchHoldings(false)} className="mt-4">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </AnimatedButton>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent relative"><Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Stock Portfolio</h1>
            <p className="text-muted-foreground">
              {customerData ? `${customerData.full_name}'s investments` : 'Track your investments and get AI-powered insights'}
            </p>
            {lastUpdated && (
              <p className="text-xs text-muted-foreground mt-1">
                Last updated: {lastUpdated.toLocaleTimeString()} {realtime && <Badge variant="outline" className="ml-2 text-xs">Live Prices</Badge>}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <AnimatedButton 
              onClick={() => navigate('/stocks/live-market')}
              variant="outline"
              className="border-success text-success hover:bg-success/10"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Live Market
            </AnimatedButton>
            <AnimatedButton 
              onClick={() => navigate('/stocks/portfolio')}
              variant="outline"
              className="border-warning text-warning hover:bg-warning/10"
            >
              <PieChart className="w-4 h-4 mr-2" />
              Portfolio View
            </AnimatedButton>
            <AnimatedButton 
              onClick={refreshRealtime}
              disabled={refreshing}
              variant="outline"
              className="border-primary text-primary hover:bg-primary/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh Prices'}
            </AnimatedButton>
          </div>
        </div>

        {/* Portfolio Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-lg bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium opacity-90">Total Portfolio Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{summary.totalValue?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}</div>
              <p className="text-xs opacity-90 mt-1">
                {summary.totalGainLoss >= 0 ? (
                  <TrendingUp className="inline w-3 h-3 mr-1" />
                ) : (
                  <TrendingDown className="inline w-3 h-3 mr-1" />
                )}
                {summary.totalGainLossPercent >= 0 ? '+' : ''}{summary.totalGainLossPercent?.toFixed(2) || '0.00'}% overall
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Gain/Loss</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summary.totalGainLoss >= 0 ? 'text-success' : 'text-destructive'}`}>
                {summary.totalGainLoss >= 0 ? '+' : ''}₹{summary.totalGainLoss?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
              </div>
              <p className="text-xs text-muted-foreground">{portfolio.length} holdings</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">AI Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {aiInsights.length}
              </div>
              <p className="text-xs text-success">
                {aiInsights.length > 0 ? 'AI recommendations available' : 'Loading insights...'}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Holdings and Market Data */}
          <div className="lg:col-span-2 space-y-6">
            {/* Live Stock Chart */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Live Portfolio Performance</CardTitle>
                <CardDescription>Real-time stock price movements and portfolio distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="portfolio" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="portfolio">Portfolio Analysis</TabsTrigger>
                    <TabsTrigger value="tradingview">TradingView</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="portfolio" className="mt-0">
                    <PortfolioPerformanceChart portfolio={portfolio} summary={summary} />
                  </TabsContent>
                  
                  <TabsContent value="tradingview" className="mt-0">
                    <div className="h-[500px] w-full">
                      <TradingViewWidget />
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>

            {/* Market Indices */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Market Overview</CardTitle>
                <CardDescription>Live market indices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {marketData.map((index) => (
                    <div key={index.symbol} className="p-4 rounded-lg bg-muted/30">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-foreground">{index.name}</h3>
                        {index.change >= 0 ? (
                          <TrendingUp className="w-4 h-4 text-success" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-destructive" />
                        )}
                      </div>
                      <div className="text-lg font-semibold text-foreground">{index.price.toLocaleString()}</div>
                      <div className={`text-sm ${index.change >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {index.change >= 0 ? '+' : ''}{index.change.toFixed(2)} ({index.changePercent >= 0 ? '+' : ''}{index.changePercent.toFixed(2)}%)
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Holdings */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl text-foreground">Your Holdings</CardTitle>
                <CardDescription>
                  Current stock positions {dematData && `(${dematData.broker_name})`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {portfolio.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No holdings found. Add your first stock to get started!
                  </div>
                ) : (
                  portfolio.map((stock, index) => (
                    <div key={index} className="p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{stock.stock_name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {stock.quantity} shares • Avg: ₹{stock.average_price?.toFixed(2) || 'N/A'}
                            </p>
                            {stock.priceSource && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                {stock.priceSource === 'realtime' ? (
                                  <>
                                    <span className="inline-block w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                    Live Price
                                  </>
                                ) : (
                                  <>
                                    <span className="inline-block w-2 h-2 bg-gray-400 rounded-full"></span>
                                    Database Price
                                  </>
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-foreground">₹{stock.current_price?.toFixed(2) || 'N/A'}</div>
                          <div className={`text-sm flex items-center justify-end ${stock.gain_loss >= 0 ? 'text-success' : 'text-destructive'}`}>
                            {stock.gain_loss >= 0 ? (
                              <ArrowUpRight className="w-3 h-3 mr-1" />
                            ) : (
                              <ArrowDownRight className="w-3 h-3 mr-1" />
                            )}
                            {stock.gain_loss >= 0 ? '+' : ''}₹{stock.gain_loss?.toFixed(2) || '0.00'} 
                            ({stock.gain_loss_percent >= 0 ? '+' : ''}{stock.gain_loss_percent?.toFixed(2) || '0.00'}%)
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Value: ₹{stock.current_value?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || 'N/A'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* AI Insights */}
          <div className="space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Brain className="w-5 h-5 text-primary" />
                    <CardTitle className="text-lg text-foreground">AI Insights</CardTitle>
                  </div>
                  {loadingInsights && (
                    <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
                  )}
                </div>
                <CardDescription>Personalized recommendations from Gemini AI</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {aiInsights.length === 0 && !loadingInsights && (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    No AI insights available
                  </div>
                )}
                {aiInsights.map((insight, index) => (
                  <div key={insight.id || index} className={`p-4 rounded-lg border ${getInsightColor(insight.type)}`}>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline" className="text-xs">
                        {insight.type}
                      </Badge>
                    </div>
                    <h4 className="font-medium mb-1">{insight.title}</h4>
                    <p className="text-xs opacity-90">{insight.summary}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Stocks;
