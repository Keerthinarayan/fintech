import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AnimatedButton } from '@/components/ui/animated-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import Navbar from '@/components/layout/Navbar';
import { Target, TrendingUp, Calendar, DollarSign, Bot, Plus, CheckCircle2, AlertCircle, Trash2, Sparkles, TrendingDown, Award, Shield, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';

const Goals = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAIAnalysis, setShowAIAnalysis] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [newGoal, setNewGoal] = useState({
    title: '',
    amount: '',
    targetDate: '',
    riskTolerance: 'Medium',
    description: ''
  });

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // For testing: Use hardcoded user ID if no authenticated user
  const TEST_USER_ID = '6b867f4e-6461-416e-8f6c-13ae8e177070';
  const effectiveUserId = user?.id || TEST_USER_ID;

  // Fetch goals on component mount
  useEffect(() => {
    if (effectiveUserId) {
      fetchGoals();
    }
  }, [effectiveUserId]);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching goals for user:', effectiveUserId);
      
      const response = await axios.get(`${API_URL}/goals`, {
        params: { userId: effectiveUserId }
      });
      
      console.log('📊 Goals response:', response.data);
      
      if (response.data.success) {
        setGoals(response.data.data || []);
        console.log(`✅ Loaded ${response.data.data?.length || 0} goals`);
      }
    } catch (err) {
      console.error('❌ Error fetching goals:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load goals');
      toast.error('Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGoal = async () => {
    if (!newGoal.title || !newGoal.amount || !newGoal.targetDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setShowAIAnalysis(true);
      setAiAnalysisResult(null);
      setSelectedPlan(null);
      
      const goalData = {
        userId: effectiveUserId,
        title: newGoal.title,
        targetAmount: parseFloat(newGoal.amount),
        targetDate: newGoal.targetDate,
        riskTolerance: newGoal.riskTolerance,
        description: newGoal.description,
        saveToDatabase: false // Don't save yet, wait for user to select plan
      };

      const response = await axios.post(`${API_URL}/goals`, goalData);
      
      if (response.data.success) {
        // Store AI analysis result
        setAiAnalysisResult(response.data.data);
        toast.success('AI analysis complete! Select a plan to save your goal.');
      }
    } catch (err) {
      console.error('Error creating goal:', err);
      toast.error(err.response?.data?.message || 'Failed to analyze goal');
      setShowAIAnalysis(false);
    }
  };

  const handleSelectPlan = async (planType) => {
    try {
      const plan = aiAnalysisResult.goalAnalysis.riskBasedPlans[`${planType}RiskPlan`];
      
      // Format AI recommendations for storage
      let aiRecommendations = `${plan.planName} (${plan.assumedCAGR} CAGR)\n\n`;
      aiRecommendations += `Required Monthly SIP: ${plan.actionPlan.requiredMonthlySIP}\n`;
      aiRecommendations += `Savings Shortfall/Surplus: ${plan.actionPlan.savingsShortfallOrSurplus}\n\n`;
      aiRecommendations += `${plan.actionPlan.analysisSummary}\n\n`;
      aiRecommendations += `Investment Strategy:\n`;
      plan.investmentStrategy.recommendedPortfolio.forEach(item => {
        aiRecommendations += `• ${item.category} (${item.allocationPercent}%): ${item.reasoning}\n`;
      });
      
      const goalData = {
        userId: effectiveUserId,
        title: newGoal.title,
        targetAmount: parseFloat(newGoal.amount),
        targetDate: newGoal.targetDate,
        riskTolerance: planType.charAt(0).toUpperCase() + planType.slice(1),
        description: aiRecommendations,
        saveToDatabase: true
      };

      const response = await axios.post(`${API_URL}/goals`, goalData);
      
      if (response.data.success) {
        toast.success(`Goal created with ${plan.planName}!`);
        setNewGoal({ 
          title: '', 
          amount: '', 
          targetDate: '', 
          riskTolerance: 'Medium',
          description: '' 
        });
        setShowAIAnalysis(false);
        setAiAnalysisResult(null);
        setSelectedPlan(null);
        // Refresh goals list
        await fetchGoals();
      }
    } catch (err) {
      console.error('Error saving goal:', err);
      toast.error(err.response?.data?.message || 'Failed to save goal');
    }
  };

  const handleUpdateGoal = async (goalId, currentSaved) => {
    try {
      const response = await axios.put(`${API_URL}/goals/${goalId}`, {
        currentSaved: currentSaved
      });
      
      if (response.data.success) {
        toast.success('Goal updated successfully!');
        await fetchGoals();
      }
    } catch (err) {
      console.error('Error updating goal:', err);
      toast.error(err.response?.data?.message || 'Failed to update goal');
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) {
      return;
    }

    try {
      const response = await axios.delete(`${API_URL}/goals/${goalId}`);
      
      if (response.data.success) {
        toast.success('Goal deleted successfully!');
        await fetchGoals();
      }
    } catch (err) {
      console.error('Error deleting goal:', err);
      toast.error(err.response?.data?.message || 'Failed to delete goal');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 relative z-10">
        <div className="space-y-8">
          {/* Enhanced Header */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="p-3 bg-gradient-to-br from-primary to-primary/70 rounded-2xl shadow-lg">
                <Target className="h-10 w-10 text-white" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Financial Goals
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Set your financial goals and let <span className="font-semibold text-primary">AI</span> guide you with personalized strategies to achieve them faster.
            </p>
            {!user && (
              <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-primary/20 rounded-xl p-4 max-w-2xl mx-auto backdrop-blur-sm">
                <p className="text-sm text-primary flex items-center justify-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  <strong>Testing Mode:</strong> Using demo user ID for development
                </p>
              </div>
            )}
          </div>

          <Tabs defaultValue="goals" className="space-y-6">
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 h-12 bg-muted/50 backdrop-blur-sm">
              <TabsTrigger value="goals" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                My Goals
              </TabsTrigger>
              <TabsTrigger value="create" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Create New Goal
              </TabsTrigger>
            </TabsList>

            <TabsContent value="goals" className="space-y-6">
              {loading && (
                <div className="text-center py-16">
                  <div className="relative inline-block">
                    <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse"></div>
                    <Bot className="h-16 w-16 animate-spin mx-auto mb-4 text-primary relative z-10" />
                  </div>
                  <p className="text-muted-foreground text-lg font-medium">Loading your goals...</p>
                </div>
              )}

              {error && (
                <div className="bg-gradient-to-br from-destructive/10 to-destructive/5 border-2 border-destructive/20 rounded-2xl p-8 text-center shadow-lg">
                  <div className="inline-block p-4 bg-destructive/10 rounded-full mb-4">
                    <AlertCircle className="h-12 w-12 text-destructive" />
                  </div>
                  <p className="text-destructive font-semibold text-xl mb-2">Error loading goals</p>
                  <p className="text-destructive/80 text-sm mb-6">{error}</p>
                  <AnimatedButton onClick={fetchGoals} variant="outline" className="border-destructive/30 hover:bg-destructive/10">
                    Try Again
                  </AnimatedButton>
                </div>
              )}

              {!loading && !error && goals.length === 0 && (
                <div className="text-center py-16">
                  <div className="inline-block p-6 bg-gradient-to-br from-muted to-muted/50 rounded-3xl mb-6 shadow-lg">
                    <Target className="h-20 w-20 text-muted-foreground/50" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">No goals yet</h3>
                  <p className="text-muted-foreground mb-6 text-lg">Create your first financial goal to get AI-powered recommendations</p>
                  <AnimatedButton 
                    onClick={() => document.querySelector('[value="create"]').click()}
                    size="lg"
                    className="shadow-lg"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Create Your First Goal
                  </AnimatedButton>
                </div>
              )}

              {!loading && !error && goals.length > 0 && (
              <>
              {/* Enhanced Goals Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <Card className="bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border-blue-500/20 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-blue-500/10 rounded-xl">
                        <Target className="h-8 w-8 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground font-medium">Active Goals</p>
                        <p className="text-3xl font-bold text-foreground">{goals.filter(g => g.status === 'active').length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-green-500/10 via-green-500/5 to-transparent border-green-500/20 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-green-500/10 rounded-xl">
                        <TrendingUp className="h-8 w-8 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground font-medium">Total Target</p>
                        <p className="text-3xl font-bold text-foreground">
                          ₹{(goals.reduce((sum, goal) => sum + (goal.target_amount || 0), 0) / 100000).toFixed(1)}L
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border-purple-500/20 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-purple-500/10 rounded-xl">
                        <DollarSign className="h-8 w-8 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground font-medium">Total Saved</p>
                        <p className="text-3xl font-bold text-foreground">
                          ₹{(goals.reduce((sum, goal) => sum + (goal.current_saved || 0), 0) / 100000).toFixed(1)}L
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Enhanced Goals List */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {goals.map((goal) => {
                  const progress = ((goal.current_saved || 0) / goal.target_amount) * 100;
                  const isCompleted = progress >= 100;
                  
                  return (
                    <Card key={goal.goal_id} className="relative overflow-hidden border-2 hover:border-primary/50 transition-all shadow-lg hover:shadow-xl group">
                      {/* Progress background */}
                      <div 
                        className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent transition-all"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                      
                      <CardHeader className="pb-4 relative z-10">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <CardTitle className="flex items-center gap-2 text-xl">
                              {goal.title}
                              {isCompleted && (
                                <div className="flex items-center gap-1 px-2 py-1 bg-green-500/10 rounded-full">
                                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                                  <span className="text-xs font-semibold text-green-600">Completed</span>
                                </div>
                              )}
                            </CardTitle>
                            <CardDescription className="flex items-center gap-2 text-base">
                              <Calendar className="h-4 w-4" />
                              Target: {new Date(goal.target_date).toLocaleDateString('en-IN', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              })}
                            </CardDescription>
                          </div>
                          <Badge 
                            variant={goal.status === 'active' ? 'default' : 'secondary'}
                            className="ml-2"
                          >
                            {goal.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="space-y-4 relative z-10">
                        {/* Progress Section */}
                        <div className="space-y-3 bg-muted/30 rounded-xl p-4 border border-muted">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">Progress</span>
                            <span className="text-lg font-bold text-primary">{progress.toFixed(1)}%</span>
                          </div>
                          <div className="relative">
                            <Progress value={progress} className="h-3" />
                          </div>
                          <div className="flex justify-between text-sm">
                            <div>
                              <p className="text-muted-foreground">Current</p>
                              <p className="font-semibold text-green-600">₹{(goal.current_saved || 0).toLocaleString('en-IN')}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-muted-foreground">Target</p>
                              <p className="font-semibold text-primary">₹{goal.target_amount.toLocaleString('en-IN')}</p>
                            </div>
                          </div>
                        </div>

                        {/* AI Recommendations */}
                        <div className="bg-gradient-to-br from-primary/5 to-purple-500/5 p-4 rounded-xl border border-primary/20">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg flex-shrink-0">
                              <Bot className="h-5 w-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-primary" />
                                AI Recommendations
                              </p>
                              <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                                {goal.description || goal.ai_recommendations || 'AI-powered analysis and recommendations'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          <AnimatedButton 
                            size="sm" 
                            className="flex-1 shadow-md"
                            onClick={() => {
                              const amount = prompt('Enter amount saved (₹):', goal.current_saved || 0);
                              if (amount !== null && !isNaN(amount)) {
                                handleUpdateGoal(goal.goal_id, parseFloat(amount));
                              }
                            }}
                          >
                            <TrendingUp className="h-4 w-4 mr-2" />
                            Update Progress
                          </AnimatedButton>
                          <AnimatedButton 
                            size="sm" 
                            variant="outline"
                            className="border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleDeleteGoal(goal.goal_id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </AnimatedButton>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              </>
              )}
            </TabsContent>

            <TabsContent value="create" className="space-y-6">
              {/* Modern Card Design */}
              <Card className="max-w-5xl mx-auto shadow-2xl border-2 border-primary/20 overflow-hidden">
                {/* Header with Gradient */}
                <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-b-2 border-primary/20 p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 bg-white dark:bg-gray-800 rounded-2xl shadow-lg">
                      <Plus className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-600 to-pink-600 bg-clip-text text-transparent">
                        Create New Financial Goal
                      </h2>
                      <p className="text-muted-foreground mt-1">
                        Set your goal and get <span className="font-semibold text-primary">AI-powered</span> investment strategies tailored for you
                      </p>
                    </div>
                  </div>
                </div>
                
                <CardContent className="p-8">
                  {/* Step Indicator */}
                  <div className="mb-8 flex items-center justify-center gap-2">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${!aiAnalysisResult ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}>
                      <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center font-bold">1</div>
                      <span className="font-semibold">Goal Details</span>
                    </div>
                    <div className="h-0.5 w-8 bg-gradient-to-r from-primary to-purple-500"></div>
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${aiAnalysisResult ? 'bg-primary text-white' : 'bg-gray-200 dark:bg-gray-700 text-muted-foreground'}`}>
                      <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center font-bold">2</div>
                      <span className="font-semibold">Select Strategy</span>
                    </div>
                  </div>

                  {!aiAnalysisResult ? (
                    /* Goal Input Form */
                    <div className="space-y-8">
                      {/* Essential Information Section */}
                      <div className="space-y-6">
                        <div className="flex items-center gap-2 pb-2 border-b-2 border-primary/20">
                          <Target className="h-5 w-5 text-primary" />
                          <h3 className="text-xl font-bold">Essential Information</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Goal Title */}
                          <div className="space-y-3 lg:col-span-2">
                            <Label htmlFor="title" className="text-base font-semibold flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-primary"></div>
                              What's your goal?
                            </Label>
                            <Input
                              id="title"
                              placeholder="e.g., Emergency Fund, Dream Home, Retirement Fund, World Tour"
                              value={newGoal.title}
                              onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                              className="h-14 text-lg border-2 focus:border-primary focus:ring-2 focus:ring-primary/20"
                            />
                            <p className="text-sm text-muted-foreground">Give your goal a meaningful name</p>
                          </div>
                          
                          {/* Target Amount */}
                          <div className="space-y-3">
                            <Label htmlFor="amount" className="text-base font-semibold flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-green-500"></div>
                              How much do you need?
                            </Label>
                            <div className="relative">
                              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">₹</div>
                              <Input
                                id="amount"
                                type="number"
                                placeholder="500000"
                                value={newGoal.amount}
                                onChange={(e) => setNewGoal({ ...newGoal, amount: e.target.value })}
                                className="h-14 text-lg pl-12 border-2 focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                              />
                            </div>
                            <p className="text-sm text-muted-foreground">Enter your target amount</p>
                          </div>
                          
                          {/* Target Date */}
                          <div className="space-y-3">
                            <Label htmlFor="targetDate" className="text-base font-semibold flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                              When do you need it?
                            </Label>
                            <Input
                              id="targetDate"
                              type="date"
                              value={newGoal.targetDate}
                              onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
                              className="h-14 text-lg border-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
                            <p className="text-sm text-muted-foreground">Set your target date</p>
                          </div>
                        </div>
                      </div>

                      {/* Additional Details Section */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b-2 border-purple-500/20">
                          <Sparkles className="h-5 w-5 text-purple-500" />
                          <h3 className="text-xl font-bold">Additional Details (Optional)</h3>
                        </div>
                        
                        <div className="space-y-3">
                          <Label htmlFor="description" className="text-base font-semibold">
                            Any specific requirements or preferences?
                          </Label>
                          <Textarea
                            id="description"
                            placeholder="Tell us more about your goal... Any specific requirements, preferences, or constraints we should know about?"
                            value={newGoal.description}
                            onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                            rows={4}
                            className="border-2 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 resize-none text-base"
                          />
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="pt-4">
                        <AnimatedButton 
                          onClick={handleCreateGoal} 
                          className="w-full h-16 text-xl shadow-2xl bg-gradient-to-r from-primary via-purple-600 to-pink-600 hover:shadow-primary/50 transition-all duration-300"
                          disabled={showAIAnalysis || !newGoal.title || !newGoal.amount || !newGoal.targetDate}
                        >
                          {showAIAnalysis ? (
                            <>
                              <Bot className="h-6 w-6 mr-3 animate-spin" />
                              AI is analyzing your goal...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-6 w-6 mr-3" />
                              Generate AI Investment Plans
                            </>
                          )}
                        </AnimatedButton>
                        
                        {(!newGoal.title || !newGoal.amount || !newGoal.targetDate) && (
                          <p className="text-center text-sm text-muted-foreground mt-3">
                            Please fill in all required fields to continue
                          </p>
                        )}
                      </div>

                      {/* Loading State */}
                      {showAIAnalysis && !aiAnalysisResult && (
                        <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border-2 border-primary/20 rounded-2xl p-6 animate-pulse">
                          <div className="flex items-start gap-4">
                            <div className="p-3 bg-white dark:bg-gray-800 rounded-xl">
                              <Bot className="h-8 w-8 text-primary animate-bounce" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-lg mb-2 text-primary">AI Analysis in Progress</h4>
                              <div className="space-y-2 text-sm text-muted-foreground">
                                <p className="flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  Analyzing your financial goal...
                                </p>
                                <p className="flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  Creating personalized investment strategies...
                                </p>
                                <p className="flex items-center gap-2">
                                  <Bot className="h-4 w-4 text-primary animate-spin" />
                                  Calculating optimal asset allocation...
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* AI Analysis Results */
                    <div className="space-y-6">
                      <div className="text-center space-y-3 py-4">
                        <div className="flex items-center justify-center gap-3">
                          <Sparkles className="h-7 w-7 text-primary animate-pulse" />
                          <h3 className="text-3xl font-bold bg-gradient-to-r from-primary via-purple-600 to-pink-600 bg-clip-text text-transparent">
                            AI Investment Plans Ready
                          </h3>
                        </div>
                        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                          Choose the plan that matches your <span className="font-semibold text-foreground">risk appetite</span> and financial goals
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Low Risk Plan */}
                        <Card 
                          className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl border-2 relative overflow-hidden group ${
                            selectedPlan === 'low' ? 'border-green-500 ring-4 ring-green-200 dark:ring-green-900' : 'hover:border-green-500'
                          }`}
                          onClick={() => setSelectedPlan('low')}
                        >
                          {selectedPlan === 'low' && (
                            <div className="absolute top-0 right-0 bg-gradient-to-bl from-green-500 to-green-600 text-white px-4 py-1.5 text-xs font-bold rounded-bl-xl shadow-lg flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              SELECTED
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-emerald-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <CardHeader className="relative z-10 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-b-2 border-green-200 dark:border-green-800">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="p-2.5 bg-green-500/10 rounded-xl shadow-inner">
                                  <Shield className="h-6 w-6 text-green-600" />
                                </div>
                                <CardTitle className="text-xl text-green-700 dark:text-green-400">Low Risk</CardTitle>
                              </div>
                              <Badge variant="outline" className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700 font-semibold">
                                Safe
                              </Badge>
                            </div>
                            <CardDescription className="text-green-600 dark:text-green-300 font-semibold text-base">
                              Conservative growth at {aiAnalysisResult.goalAnalysis.riskBasedPlans.lowRiskPlan.assumedCAGR}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="relative z-10 pt-6 space-y-4">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Monthly SIP</span>
                                <span className="font-bold text-lg text-green-600">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.lowRiskPlan.actionPlan.requiredMonthlySIP}
                                </span>
                              </div>
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Shortfall/Surplus</span>
                                <span className="font-semibold text-sm">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.lowRiskPlan.actionPlan.savingsShortfallOrSurplus}
                                </span>
                              </div>
                            </div>
                            <div className="p-4 bg-green-50/70 dark:bg-green-950/30 rounded-xl border-2 border-green-200 dark:border-green-800">
                              <p className="text-sm text-muted-foreground leading-relaxed">
                                {aiAnalysisResult.goalAnalysis.riskBasedPlans.lowRiskPlan.actionPlan.analysisSummary}
                              </p>
                            </div>
                            <AnimatedButton 
                              onClick={() => setSelectedPlan('low')} 
                              className="w-full h-11 bg-green-600 hover:bg-green-700 text-white shadow-lg text-base font-semibold"
                            >
                              {selectedPlan === 'low' ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Selected
                                </>
                              ) : (
                                <>
                                  <Shield className="h-4 w-4 mr-2" />
                                  Select Safe Plan
                                </>
                              )}
                            </AnimatedButton>
                          </CardContent>
                        </Card>

                        {/* Medium Risk Plan */}
                        <Card 
                          className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl border-2 relative overflow-hidden group ${
                            selectedPlan === 'medium' ? 'border-blue-500 ring-4 ring-blue-200 dark:ring-blue-900' : 'hover:border-blue-500 ring-2 ring-blue-300 dark:ring-blue-700'
                          }`}
                          onClick={() => setSelectedPlan('medium')}
                        >
                          <div className="absolute top-0 right-0 bg-gradient-to-bl from-blue-500 to-blue-600 text-white px-4 py-1.5 text-xs font-bold rounded-bl-xl shadow-lg flex items-center gap-1">
                            {selectedPlan === 'medium' ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                SELECTED
                              </>
                            ) : (
                              <>
                                <Award className="h-3 w-3" />
                                RECOMMENDED
                              </>
                            )}
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <CardHeader className="relative z-10 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-b-2 border-blue-200 dark:border-blue-800">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="p-2.5 bg-blue-500/10 rounded-xl shadow-inner">
                                  <TrendingUp className="h-6 w-6 text-blue-600" />
                                </div>
                                <CardTitle className="text-xl text-blue-700 dark:text-blue-400">Medium Risk</CardTitle>
                              </div>
                              <Badge variant="outline" className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700 font-semibold">
                                Balanced
                              </Badge>
                            </div>
                            <CardDescription className="text-blue-600 dark:text-blue-300 font-semibold text-base">
                              Balanced growth at {aiAnalysisResult.goalAnalysis.riskBasedPlans.mediumRiskPlan.assumedCAGR}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="relative z-10 pt-6 space-y-4">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Monthly SIP</span>
                                <span className="font-bold text-lg text-blue-600">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.mediumRiskPlan.actionPlan.requiredMonthlySIP}
                                </span>
                              </div>
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Shortfall/Surplus</span>
                                <span className="font-semibold text-sm">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.mediumRiskPlan.actionPlan.savingsShortfallOrSurplus}
                                </span>
                              </div>
                            </div>
                            <div className="p-4 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border-2 border-blue-200 dark:border-blue-800">
                              <p className="text-sm text-muted-foreground leading-relaxed">
                                {aiAnalysisResult.goalAnalysis.riskBasedPlans.mediumRiskPlan.actionPlan.analysisSummary}
                              </p>
                            </div>
                            <AnimatedButton 
                              onClick={() => setSelectedPlan('medium')} 
                              className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white shadow-lg text-base font-semibold"
                            >
                              {selectedPlan === 'medium' ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Selected
                                </>
                              ) : (
                                <>
                                  <Award className="h-4 w-4 mr-2" />
                                  Select Balanced Plan
                                </>
                              )}
                            </AnimatedButton>
                          </CardContent>
                        </Card>

                        {/* High Risk Plan */}
                        <Card 
                          className={`cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl border-2 relative overflow-hidden group ${
                            selectedPlan === 'high' ? 'border-purple-500 ring-4 ring-purple-200 dark:ring-purple-900' : 'hover:border-purple-500'
                          }`}
                          onClick={() => setSelectedPlan('high')}
                        >
                          {selectedPlan === 'high' && (
                            <div className="absolute top-0 right-0 bg-gradient-to-bl from-purple-500 to-purple-600 text-white px-4 py-1.5 text-xs font-bold rounded-bl-xl shadow-lg flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              SELECTED
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-pink-500/5 to-rose-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <CardHeader className="relative z-10 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border-b-2 border-purple-200 dark:border-purple-800">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div className="p-2.5 bg-purple-500/10 rounded-xl shadow-inner">
                                  <Zap className="h-6 w-6 text-purple-600" />
                                </div>
                                <CardTitle className="text-xl text-purple-700 dark:text-purple-400">High Risk</CardTitle>
                              </div>
                              <Badge variant="outline" className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-300 dark:border-purple-700 font-semibold">
                                Aggressive
                              </Badge>
                            </div>
                            <CardDescription className="text-purple-600 dark:text-purple-300 font-semibold text-base">
                              Aggressive growth at {aiAnalysisResult.goalAnalysis.riskBasedPlans.highRiskPlan.assumedCAGR}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="relative z-10 pt-6 space-y-4">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Monthly SIP</span>
                                <span className="font-bold text-lg text-purple-600">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.highRiskPlan.actionPlan.requiredMonthlySIP}
                                </span>
                              </div>
                              <div className="flex items-center justify-between p-3.5 bg-muted/50 rounded-xl border border-muted">
                                <span className="text-sm text-muted-foreground font-medium">Shortfall/Surplus</span>
                                <span className="font-semibold text-sm">
                                  {aiAnalysisResult.goalAnalysis.riskBasedPlans.highRiskPlan.actionPlan.savingsShortfallOrSurplus}
                                </span>
                              </div>
                            </div>
                            <div className="p-4 bg-purple-50/70 dark:bg-purple-950/30 rounded-xl border-2 border-purple-200 dark:border-purple-800">
                              <p className="text-sm text-muted-foreground leading-relaxed">
                                {aiAnalysisResult.goalAnalysis.riskBasedPlans.highRiskPlan.actionPlan.analysisSummary}
                              </p>
                            </div>
                            <AnimatedButton 
                              onClick={() => setSelectedPlan('high')} 
                              className="w-full h-11 bg-purple-600 hover:bg-purple-700 text-white shadow-lg text-base font-semibold"
                            >
                              {selectedPlan === 'high' ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Selected
                                </>
                              ) : (
                                <>
                                  <Zap className="h-4 w-4 mr-2" />
                                  Select Growth Plan
                                </>
                              )}
                            </AnimatedButton>
                          </CardContent>
                        </Card>
                      </div>

                      {selectedPlan && (
                        <div className="flex gap-4 max-w-3xl mx-auto">
                          <AnimatedButton 
                            onClick={() => handleSelectPlan(selectedPlan)}
                            className="flex-1 h-12 text-lg shadow-xl"
                          >
                            <CheckCircle2 className="h-5 w-5 mr-2" />
                            Save Goal with Selected Plan
                          </AnimatedButton>
                          <AnimatedButton 
                            onClick={() => {
                              setAiAnalysisResult(null);
                              setSelectedPlan(null);
                              setShowAIAnalysis(false);
                            }}
                            variant="outline"
                            className="h-12 px-8"
                          >
                            Cancel
                          </AnimatedButton>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Goals;
