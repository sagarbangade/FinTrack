import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { formatInr } from '../utils/indianFormat';
import { getMonthYearString, isFestivalSeason } from '../utils/dateHelpers';
import { generateMonthlyInsight } from '../api/gemini';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Sparkles, AlertTriangle, TrendingUp, TrendingDown, Wallet, Calendar, Receipt, BarChart3, ArrowUpRight, ArrowDownRight, CreditCard, PiggyBank, ArrowRightLeft } from 'lucide-react';
import { startOfMonth, endOfMonth, isWithinInterval, differenceInDays } from 'date-fns';
import { EmptyState } from '../components/ui/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function Dashboard() {
  const { expenses, income } = useExpenseStore();
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  
  const [insight, setInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  const today = new Date();
  const currentMonthStr = getMonthYearString(today);
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const daysInMonth = differenceInDays(monthEnd, monthStart) + 1;
  const daysPassed = differenceInDays(today, monthStart) + 1;
  const daysRemaining = daysInMonth - daysPassed;

  const currentMonthExpenses = useMemo(() => {
    return expenses.filter(e => isWithinInterval(e.date.toDate(), { start: monthStart, end: monthEnd }) && (e.type === 'expense' || !e.type));
  }, [expenses, monthStart, monthEnd]);

  const currentMonthIncomes = useMemo(() => {
    return expenses.filter(e => isWithinInterval(e.date.toDate(), { start: monthStart, end: monthEnd }) && e.type === 'income');
  }, [expenses, monthStart, monthEnd]);

  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + (e.myShare ?? e.amount), 0);
  const avgSpendPerDay = daysPassed > 0 ? totalSpent / daysPassed : 0;

  const currentIncome = income.find(i => i.monthYear === currentMonthStr);
  const legacySalary = currentIncome?.salary || 0;
  const legacyOther = currentIncome?.otherIncome || 0;
  
  const transactionSalary = currentMonthIncomes
    .filter(e => e.category === 'Salary')
    .reduce((sum, e) => sum + (e.myShare ?? e.amount), 0);
    
  const transactionOther = currentMonthIncomes
    .filter(e => e.category !== 'Salary')
    .reduce((sum, e) => sum + (e.myShare ?? e.amount), 0);
    
  // Use max of legacy or transaction salary to prevent double counting while supporting both input methods
  const totalIncome = Math.max(legacySalary, transactionSalary) + legacyOther + transactionOther;
  
  const savings = totalIncome - totalSpent;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;

  const totalLent = useMemo(() => {
    return expenses.filter(e => e.type === 'lent').reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const totalBorrowed = useMemo(() => {
    return expenses.filter(e => e.type === 'borrowed').reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    currentMonthExpenses.forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + (e.myShare ?? e.amount);
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses]);

  const paymentModeTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    currentMonthExpenses.forEach(e => {
      const mode = e.paymentMode || 'Unknown';
      totals[mode] = (totals[mode] || 0) + (e.myShare ?? e.amount);
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses]);

  const accountBalances = useMemo(() => {
    const balances: Record<string, number> = {};
    (settings.accounts || []).forEach(acc => {
      balances[acc.id] = parseFloat(acc.initialBalance.toString()) || 0;
    });
    expenses.forEach(exp => {
      const type = exp.type || 'expense';
      if ((type === 'expense' || type === 'lent') && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) - exp.amount;
      } else if ((type === 'income' || type === 'borrowed') && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) + exp.amount;
      } else if (type === 'transfer') {
        if (exp.accountId) balances[exp.accountId] = (balances[exp.accountId] || 0) - exp.amount;
        if (exp.toAccountId) balances[exp.toAccountId] = (balances[exp.toAccountId] || 0) + exp.amount;
      }
    });
    return balances;
  }, [settings.accounts, expenses]);

  const creditCardDebt = useMemo(() => {
    return (settings.accounts || []).filter(a => a.type === 'credit').reduce((sum, acc) => sum + (accountBalances[acc.id] || 0), 0);
  }, [settings.accounts, accountBalances]);

  const topCategory = categoryTotals.length > 0 ? categoryTotals[0].name : 'None';

  const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#64748b'];

  const handleGenerateInsight = async () => {
    if (!settings.geminiApiKey) {
      setInsight("Please add your Gemini API key in Settings to generate insights.");
      return;
    }
    setLoadingInsight(true);
    const result = await generateMonthlyInsight(settings.geminiApiKey, categoryTotals, { totalIncome, savings });
    setInsight(result);
    setLoadingInsight(false);
  };

  const isFestival = isFestivalSeason(today);

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-muted-foreground">Here's your financial overview for {currentMonthStr}.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="px-3 py-1 text-sm font-normal">
            <Calendar className="w-4 h-4 mr-2 text-muted-foreground" />
            {daysPassed} / {daysInMonth} Days
          </Badge>
        </div>
      </div>

      {isFestival && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-to-r from-orange-500 to-pink-500 rounded-xl p-4 text-white shadow-lg flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div>
            <h3 className="font-bold">Festival Season!</h3>
            <p className="text-sm opacity-90">Watch your spending during the festivities.</p>
          </div>
        </motion.div>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 md:w-auto md:inline-grid">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatInr(totalIncome)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  +20.1% from last month
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
                <ArrowDownRight className="h-4 w-4 text-rose-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatInr(totalSpent)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Avg {formatInr(avgSpendPerDay)}/day
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Savings</CardTitle>
                <PiggyBank className="h-4 w-4 text-indigo-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatInr(savings)}</div>
                <div className="flex items-center gap-2 mt-1">
                  <Progress value={savingsRate} className="h-2" />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{savingsRate.toFixed(1)}%</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Credit Card Debt</CardTitle>
                <CreditCard className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-rose-500">{formatInr(Math.abs(creditCardDebt))}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Across {settings.accounts?.filter(a => a.type === 'credit').length || 0} cards
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Lent / Borrowed</CardTitle>
                <ArrowRightLeft className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-muted-foreground">Lent</p>
                    <div className="text-lg font-bold text-emerald-500">{formatInr(totalLent)}</div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Borrowed</p>
                    <div className="text-lg font-bold text-rose-500">{formatInr(totalBorrowed)}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Spending by Category</CardTitle>
                <CardDescription>
                  Your top expenses this month.
                </CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                {categoryTotals.length === 0 ? (
                  <EmptyState 
                    icon={BarChart3} 
                    title="No spending data" 
                    description="Log some expenses this month to see your category breakdown." 
                  />
                ) : (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryTotals}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.4} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-muted-foreground)', fontSize: 12 }} tickFormatter={(val) => `₹${val/1000}k`} />
                        <RechartsTooltip cursor={{ fill: 'var(--color-muted)', opacity: 0.2 }} contentStyle={{ borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-background)' }} />
                        <Bar dataKey="value" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>AI Financial Insights</CardTitle>
                <CardDescription>
                  Personalized analysis based on your spending.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col h-[300px]">
                  {insight ? (
                    <ScrollArea className="flex-1 pr-4">
                      <div className="space-y-4 text-sm leading-relaxed">
                        {insight.split('\n\n').map((paragraph, i) => (
                          <p key={i}>{paragraph}</p>
                        ))}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-primary" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-semibold">Ready for insights?</h3>
                        <p className="text-sm text-muted-foreground max-w-[250px]">
                          Generate a personalized analysis of your spending habits and get actionable advice.
                        </p>
                      </div>
                      <Button 
                        onClick={handleGenerateInsight}
                        disabled={loadingInsight || categoryTotals.length === 0}
                        className="w-full sm:w-auto"
                      >
                        {loadingInsight ? 'Analyzing...' : 'Generate Insight'}
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Payment Modes</CardTitle>
                <CardDescription>How you are spending your money.</CardDescription>
              </CardHeader>
              <CardContent>
                {paymentModeTotals.length === 0 ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data</div>
                ) : (
                  <div className="h-[300px] flex flex-col">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={paymentModeTotals}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {paymentModeTotals.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          formatter={(value: number) => formatInr(value)}
                          contentStyle={{ borderRadius: '8px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-background)' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 flex flex-wrap justify-center gap-4">
                      {paymentModeTotals.map((entry, index) => (
                        <div key={entry.name} className="flex items-center gap-2 text-sm">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span className="font-medium">{entry.name}</span>
                          <span className="text-muted-foreground">({Math.round((entry.value / totalSpent) * 100)}%)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Top Expenses</CardTitle>
                <CardDescription>Your largest transactions this month.</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px] pr-4">
                  <div className="space-y-4">
                    {currentMonthExpenses
                      .sort((a, b) => (b.myShare ?? b.amount) - (a.myShare ?? a.amount))
                      .slice(0, 10)
                      .map((expense) => (
                        <div key={expense.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                              {expense.category.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{expense.description || expense.category}</p>
                              <p className="text-xs text-muted-foreground">{expense.date.toDate().toLocaleDateString()}</p>
                            </div>
                          </div>
                          <div className="font-semibold text-sm">
                            {formatInr(expense.myShare ?? expense.amount)}
                          </div>
                        </div>
                      ))}
                    {currentMonthExpenses.length === 0 && (
                      <div className="text-center text-muted-foreground text-sm py-8">
                        No expenses recorded this month.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
