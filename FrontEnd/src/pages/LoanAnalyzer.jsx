import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnimatedButton } from "@/components/ui/animated-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { 
  Calculator, 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  DollarSign
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import { useAuth } from "@/contexts/AuthContext";

const LoanAnalyzer = () => {
  const { user } = useAuth();
  const [loanAmount, setLoanAmount] = useState("");
  const [loanType, setLoanType] = useState("Personal Loan");
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const loanTypes = [
    { value: "Personal Loan", label: "Personal Loan" },
    { value: "Home Loan", label: "Home Loan" },
    { value: "Car Loan", label: "Car Loan" },
    { value: "Education Loan", label: "Education Loan" },
    { value: "Business Loan", label: "Business Loan" },
  ];

  const analyzeWithAI = async () => {
    if (!user?.id) {
      setError("Please log in to use the loan analyzer");
      return;
    }

    if (!loanAmount || parseFloat(loanAmount) <= 0) {
      setError("Please enter a valid loan amount");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:3000/api/loan-analyzer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          loanAmount: parseFloat(loanAmount),
          loanType: loanType
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'Failed to analyze loan');
      }

      setAnalysis(result.data);
      console.log('Loan Analysis Result:', result.data);
    } catch (err) {
      console.error('Error analyzing loan:', err);
      setError(err.message || 'Failed to analyze loan. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Mock user financial data - in real app, this would come from user profile
  const userFinancialData = {
    monthlyIncome: 8500,
    monthlyExpenses: 4200,
    currentSavings: 75000,
    creditScore: 720,
    employmentYears: 5
  };

  return (
    <div className="min-h-screen bg-transparent relative">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Calculator className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Loan Analyzer</h1>
              <p className="text-sm text-muted-foreground">Get AI-powered loan recommendations tailored to your finances</p>
            </div>
          </div>
        </div>

        {/* Input Section - Full Width Card */}
        <Card className="border-0 shadow-lg mb-8">
          <CardHeader>
            <CardTitle className="text-xl text-foreground flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              Calculate Your Loan
            </CardTitle>
            <CardDescription>Select loan type and enter amount to get personalized options</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="loanType" className="text-foreground font-medium">Loan Type</Label>
                <select
                  id="loanType"
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value)}
                  className="flex h-11 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Home Loan">Home Loan</option>
                  <option value="Car Loan">Car Loan</option>
                  <option value="Education Loan">Education Loan</option>
                  <option value="Business Loan">Business Loan</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loanAmount" className="text-foreground font-medium">Loan Amount (₹)</Label>
                <Input
                  id="loanAmount"
                  type="number"
                  placeholder="e.g., 250000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-foreground font-medium opacity-0">Action</Label>
                <Button
                  onClick={analyzeWithAI} 
                  className="w-full h-11 bg-gradient-to-r from-primary via-blue-600 to-success hover:from-primary/90 hover:via-blue-600/90 hover:to-success/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02]"
                  disabled={!loanAmount || isAnalyzing}
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4 mr-2" />
                      Analyze with AI
                    </>
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                <p className="text-sm text-destructive flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  {error}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Section */}
        {analysis ? (
          <div className="space-y-8">
            {/* Financial Summary */}
            <div>
              <h2 className="text-2xl font-semibold text-foreground mb-4">Financial Summary</h2>
              <p className="text-sm text-muted-foreground mb-4">Based on your 3-month transaction history</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 rounded-lg bg-success/40 border border-success/50 backdrop-blur-sm">
                  <span className="text-sm text-muted-foreground">Credit Score</span>
                  <div className="text-3xl font-bold text-success mt-2">
                    {analysis.credit_score || 'N/A'}
                  </div>
                </div>
                
                <div className="p-6 rounded-lg bg-primary/40 border border-primary/50 backdrop-blur-sm">
                  <span className="text-sm text-muted-foreground">Avg. Savings</span>
                  <div className="text-3xl font-bold text-primary mt-2">
                    ₹{analysis.average_savings?.toLocaleString('en-IN') || '0'}
                  </div>
                </div>

                <div className="p-6 rounded-lg bg-muted/70 border border-muted backdrop-blur-sm">
                  <span className="text-sm text-muted-foreground">Avg. Monthly Expenses</span>
                  <div className="text-3xl font-bold text-foreground mt-2">
                    ₹{analysis.average_expenses?.toLocaleString('en-IN') || '0'}
                  </div>
                </div>
              </div>
            </div>

            {/* Loan Options */}
            {analysis.loan_options ? (
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-4">Loan Options</h2>
                <p className="text-sm text-muted-foreground mb-4">Choose the plan that best fits your financial situation</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {analysis.loan_options.options.map((option, index) => (
                    <div 
                      key={index} 
                      className={`p-6 rounded-lg border backdrop-blur-sm ${
                        option.type === 'LOW RISK' 
                          ? 'bg-success/40 border-success/50' 
                          : option.type === 'MODERATE RISK'
                          ? 'bg-primary/40 border-primary/50'
                          : 'bg-orange-500/40 border-orange-500/50'
                      } ${option.recommended ? 'ring-2 ring-primary' : ''}`}
                    >
                      {option.recommended && (
                        <Badge className="mb-2 bg-primary text-primary-foreground">
                          ⭐ Recommended
                        </Badge>
                      )}
                      
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{option.icon}</span>
                        <span className="text-sm font-medium text-muted-foreground">{option.type}</span>
                      </div>
                      
                      <div className="text-sm text-muted-foreground mb-4">{option.title}</div>
                      
                      <div className={`text-3xl font-bold mb-4 ${
                        option.type === 'LOW RISK' 
                          ? 'text-success' 
                          : option.type === 'MODERATE RISK'
                          ? 'text-primary'
                          : 'text-orange-500'
                      }`}>
                        ₹{Math.round(option.monthlyEmi).toLocaleString('en-IN')}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Tenure</span>
                          <span className="font-medium">{option.tenure} Years</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Interest Rate</span>
                          <span className="font-medium">{option.interestRate}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Payable</span>
                          <span className="font-medium">₹{Math.round(option.totalPayable).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Risk</span>
                          <span className="font-medium">{option.riskLevel}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recommendation */}
                <div className="p-4 rounded-lg bg-muted/70 border border-muted backdrop-blur-sm mb-4">
                  <div className="flex items-start gap-2">
                    <span className="text-xl">💡</span>
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">Recommendation</h4>
                      <p className="text-sm text-muted-foreground">{analysis.loan_options.recommendation}</p>
                    </div>
                  </div>
                </div>

                {/* Key Insights */}
                <div className="p-4 rounded-lg bg-muted/70 border border-muted backdrop-blur-sm">
                  <div className="flex items-start gap-2">
                    <span className="text-xl">📋</span>
                    <div className="flex-1">
                      <h4 className="font-semibold text-foreground mb-2">Key Insights</h4>
                      <ul className="space-y-1">
                        {analysis.loan_options.insights.map((insight, index) => (
                          <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="text-primary">•</span>
                            <span>{insight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-xl text-foreground">
                    <div className="flex items-center space-x-2">
                      <Brain className="w-5 h-5 text-primary" />
                      <span>Loan Options</span>
                    </div>
                  </CardTitle>
                  <CardDescription>Choose the best option for your financial situation</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="whitespace-pre-wrap text-foreground leading-relaxed font-mono text-sm">
                    {analysis.ai_response}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <Calculator className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">Ready to Analyze</h3>
              <p className="text-muted-foreground mb-4">
                Enter your loan details above to get AI-powered recommendations
              </p>
              <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  <span>3 Risk Options</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  <span>AI Analysis</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-success" />
                  <span>Best Rates</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default LoanAnalyzer;
