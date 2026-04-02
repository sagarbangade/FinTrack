import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { formatInr } from '../utils/indianFormat';
import { getMonthYearString, isFestivalSeason } from '../utils/dateHelpers';
import { generateMonthlyInsight } from '../api/gemini';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Sparkles, AlertTriangle, TrendingUp, TrendingDown, Wallet, Calendar, Receipt, BarChart3 } from 'lucide-react';
import { startOfMonth, endOfMonth, isWithinInterval, differenceInDays } from 'date-fns';
import { EmptyState } from '../components/ui/EmptyState';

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
    return expenses.filter(e => isWithinInterval(e.date.toDate(), { start: monthStart, end: monthEnd }) && e.type === 'expense');
  }, [expenses, monthStart, monthEnd]);

  const currentMonthIncomes = useMemo(() => {
    return expenses.filter(e => isWithinInterval(e.date.toDate(), { start: monthStart, end: monthEnd }) && e.type === 'income');
  }, [expenses, monthStart, monthEnd]);

  const totalSpent = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const avgSpendPerDay = daysPassed > 0 ? totalSpent / daysPassed : 0;

  const currentIncome = income.find(i => i.monthYear === currentMonthStr);
  const legacyTotalIncome = currentIncome ? currentIncome.salary + currentIncome.otherIncome : 0;
  const transactionTotalIncome = currentMonthIncomes.reduce((sum, e) => sum + e.amount, 0);
  const totalIncome = legacyTotalIncome + transactionTotalIncome;
  
  const savings = totalIncome - totalSpent;
  const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    currentMonthExpenses.forEach(e => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [currentMonthExpenses]);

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Spent" value={formatInr(totalSpent)} icon={Wallet} color="text-rose-500" />
        <StatCard title="Avg/Day" value={formatInr(avgSpendPerDay)} icon={TrendingDown} color="text-orange-500" />
        <StatCard title="Top Category" value={topCategory} icon={PieChart} color="text-indigo-500" />
        <StatCard title="Transactions" value={(currentMonthExpenses.length + currentMonthIncomes.length).toString()} icon={Receipt} color="text-blue-500" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Income this Month</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatInr(totalIncome)}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Savings</h3>
          <p className={`text-2xl font-bold ${savings >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatInr(savings)}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Savings Rate</h3>
          <p className={`text-2xl font-bold ${savingsRate >= 20 ? 'text-emerald-500' : savingsRate >= 10 ? 'text-yellow-500' : 'text-rose-500'}`}>
            {savingsRate.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Spending by Category</h3>
          {categoryTotals.length === 0 ? (
            <EmptyState 
              icon={BarChart3} 
              title="No spending data" 
              description="Log some expenses this month to see your category breakdown." 
            />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryTotals}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.2} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} tickFormatter={(val) => `₹${val/1000}k`} />
                  <RechartsTooltip cursor={{ fill: '#f3f4f6', opacity: 0.1 }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">AI Insights</h3>
          </div>
          
          <div className="flex-1 flex flex-col justify-center">
            {insight ? (
              <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">{insight}</p>
            ) : (
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Get personalized insights on your spending habits this month.</p>
                <button 
                  onClick={handleGenerateInsight}
                  disabled={loadingInsight || categoryTotals.length === 0}
                  className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors disabled:opacity-50"
                >
                  {loadingInsight ? 'Analyzing...' : 'Generate Insight'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800"
    >
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg bg-gray-50 dark:bg-gray-800 ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400">{title}</h3>
      </div>
      <p className="text-lg md:text-xl font-bold text-gray-900 dark:text-white truncate">{value}</p>
    </motion.div>
  );
}
