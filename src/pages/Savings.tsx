import { useState, useMemo } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { getMonthYearString } from '../utils/dateHelpers';
import { formatInr } from '../utils/indianFormat';
import { setIncome } from '../api/income';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'react-hot-toast';
import { EmptyState } from '../components/ui/EmptyState';
import { PiggyBank } from 'lucide-react';

export default function Savings() {
  const { income, expenses } = useExpenseStore();
  const { user } = useAuthStore();
  
  const currentMonth = getMonthYearString(new Date());
  const currentIncomeDoc = income.find(i => i.monthYear === currentMonth);
  
  const [salary, setSalary] = useState(currentIncomeDoc?.salary?.toString() || '');
  const [otherIncome, setOtherIncome] = useState(currentIncomeDoc?.otherIncome?.toString() || '');

  const handleSaveIncome = async () => {
    if (!user) return;
    try {
      await setIncome(user.uid, currentMonth, Number(salary), Number(otherIncome));
      toast.success('Income saved for this month');
    } catch (e) {
      toast.error('Failed to save income');
    }
  };

  const monthlyData = useMemo(() => {
    const monthsMap: Record<string, { income: number, expense: number }> = {};
    
    // Add legacy income
    income.forEach(inc => {
      if (!monthsMap[inc.monthYear]) monthsMap[inc.monthYear] = { income: 0, expense: 0 };
      monthsMap[inc.monthYear].income += inc.salary + inc.otherIncome;
    });

    // Add transaction income and expenses
    expenses.forEach(e => {
      const d = e.date.toDate();
      const monthYear = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthsMap[monthYear]) monthsMap[monthYear] = { income: 0, expense: 0 };
      
      if (e.type === 'income') {
        monthsMap[monthYear].income += e.amount;
      } else {
        monthsMap[monthYear].expense += e.amount;
      }
    });

    return Object.entries(monthsMap).map(([month, data]) => ({
      month,
      Income: data.income,
      Savings: data.income - data.expense
    })).sort((a, b) => a.month.localeCompare(b.month));
  }, [income, expenses]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Savings & Income</h1>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Log Monthly Income ({currentMonth})</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">You can log your base salary here, or use the + button to add individual income transactions.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Salary (₹)</label>
            <input 
              type="number" 
              value={salary}
              onChange={e => setSalary(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Other Income (₹)</label>
            <input 
              type="number" 
              value={otherIncome}
              onChange={e => setOtherIncome(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>
          <button 
            onClick={handleSaveIncome}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-indigo-700 h-[42px]"
          >
            Save Income
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Savings History</h2>
        {monthlyData.length === 0 ? (
          <EmptyState 
            icon={PiggyBank} 
            title="No savings history" 
            description="Log your income above or add income transactions to start tracking your savings rate over time." 
          />
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.2} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip cursor={{ fill: '#f3f4f6', opacity: 0.1 }} contentStyle={{ borderRadius: '8px', border: 'none' }} />
                <Bar dataKey="Income" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Savings" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
