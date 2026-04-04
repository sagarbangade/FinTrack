import { useState, useMemo } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { getMonthYearString } from '../utils/dateHelpers';
import { formatInr } from '../utils/indianFormat';
import { setIncome } from '../api/income';
import { addExpense } from '../api/expenses';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'react-hot-toast';
import { EmptyState } from '../components/ui/EmptyState';
import { PiggyBank, Landmark, CheckCircle2, Sparkles } from 'lucide-react';
import { RecurringExpense } from '../types';

export default function Savings() {
  const { income, expenses, recurring } = useExpenseStore();
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  
  const currentMonth = getMonthYearString(new Date());
  const currentIncomeDoc = income.find(i => i.monthYear === currentMonth);
  
  const [salary, setSalary] = useState(currentIncomeDoc?.salary?.toString() || '');
  const [otherIncome, setOtherIncome] = useState(currentIncomeDoc?.otherIncome?.toString() || '');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [logAsTransaction, setLogAsTransaction] = useState(true);

  const accounts = settings.accounts || [];

  const handleSaveIncome = async () => {
    if (!user) return;
    try {
      // 1. Save the monthly summary (for history chart)
      await setIncome(user.uid, currentMonth, Number(salary), Number(otherIncome));
      
      // 2. Optionally log as a transaction to a specific bank account
      if (logAsTransaction && selectedAccountId && Number(salary) > 0) {
        await addExpense(user.uid, {
          amount: Number(salary),
          category: 'Salary',
          note: `Monthly Salary for ${currentMonth}`,
          paymentMode: accounts.find(a => a.id === selectedAccountId)?.name || 'Bank',
          accountId: selectedAccountId,
          isShared: false,
          sharedPeople: 1,
          myShare: Number(salary),
          isNeed: false,
          date: new Date() as any,
          type: 'income'
        });
        toast.success('Income saved and added to account balance');
      } else {
        toast.success('Income summary saved');
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to save income');
    }
  };

  const recurringIncomes = useMemo(() => {
    return (recurring || []).filter(r => r.category === 'Salary' || r.category === 'Income');
  }, [recurring]);

  const handleQuickLog = async (template: RecurringExpense) => {
    if (!user) return;
    try {
      // 1. Save the monthly summary
      await setIncome(user.uid, currentMonth, template.amount, 0);
      
      // 2. Log as a transaction
      if (template.accountId) {
        await addExpense(user.uid, {
          amount: template.amount,
          category: template.category,
          note: `Quick Log: ${template.name} for ${currentMonth}`,
          paymentMode: accounts.find(a => a.id === template.accountId)?.name || 'Bank',
          accountId: template.accountId,
          isShared: false,
          sharedPeople: 1,
          myShare: template.amount,
          isNeed: false,
          date: new Date() as any,
          type: 'income'
        });
        toast.success(`${template.name} logged successfully!`);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to quick log income');
    }
  };

  const monthlyData = useMemo(() => {
    const monthsMap: Record<string, { income: number, expense: number, legacySalary: number, transactionSalary: number }> = {};
    
    // Add summary income
    income.forEach(inc => {
      if (!monthsMap[inc.monthYear]) monthsMap[inc.monthYear] = { income: 0, expense: 0, legacySalary: 0, transactionSalary: 0 };
      monthsMap[inc.monthYear].income += inc.salary + inc.otherIncome;
      monthsMap[inc.monthYear].legacySalary = inc.salary;
    });

    // Add transaction income and expenses
    expenses.forEach(e => {
      const d = e.date.toDate();
      const monthYear = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!monthsMap[monthYear]) monthsMap[monthYear] = { income: 0, expense: 0, legacySalary: 0, transactionSalary: 0 };
      
      const type = e.type || 'expense';
      if (type === 'income') {
        if (e.category === 'Salary') {
          monthsMap[monthYear].transactionSalary += (e.myShare ?? e.amount);
        } else {
          monthsMap[monthYear].income += (e.myShare ?? e.amount);
        }
      } else if (type === 'expense') {
        monthsMap[monthYear].expense += (e.myShare ?? e.amount);
      }
    });

    return Object.entries(monthsMap).map(([month, data]) => {
      const effectiveSalary = Math.max(data.legacySalary, data.transactionSalary);
      const finalIncome = data.income + (effectiveSalary > data.legacySalary ? effectiveSalary - data.legacySalary : 0);
      
      return {
        month,
        Income: finalIncome,
        Savings: finalIncome - data.expense
      };
    }).sort((a, b) => a.month.localeCompare(b.month));
  }, [income, expenses]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Savings & Income</h1>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Landmark className="w-5 h-5 text-indigo-500" />
          Log Monthly Income ({currentMonth})
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Log your base salary here. Since your income might change, you can update this manually each month.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Salary (₹)</label>
            <input 
              type="number" 
              value={salary}
              onChange={e => setSalary(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Other Income (₹)</label>
            <input 
              type="number" 
              value={otherIncome}
              onChange={e => setOtherIncome(e.target.value)}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deposit To</label>
            <select
              value={selectedAccountId}
              onChange={e => setSelectedAccountId(e.target.value)}
              disabled={!logAsTransaction}
              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white disabled:opacity-50"
            >
              <option value="">Select Account...</option>
              {accounts.map(a => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>
          <button 
            onClick={handleSaveIncome}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-indigo-700 h-[42px] flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Save Income
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <input 
            type="checkbox" 
            id="logAsTransaction"
            checked={logAsTransaction}
            onChange={e => setLogAsTransaction(e.target.checked)}
            className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
          />
          <label htmlFor="logAsTransaction" className="text-sm text-gray-600 dark:text-gray-400">
            Also log salary as a transaction to update account balance
          </label>
        </div>

        {recurringIncomes.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              Quick Log Templates
            </h3>
            <div className="flex flex-wrap gap-3">
              {recurringIncomes.map(template => (
                <button
                  key={template.id}
                  onClick={() => {
                    setSalary(template.amount.toString());
                    setSelectedAccountId(template.accountId || '');
                    setLogAsTransaction(true);
                    toast.success(`Template "${template.name}" applied. Review and click Save.`);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl text-sm font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors border border-indigo-100 dark:border-indigo-800/50"
                >
                  {template.name} (₹{template.amount})
                </button>
              ))}
            </div>
          </div>
        )}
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
          <div className="space-y-6">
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

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Month</th>
                    <th className="px-4 py-3 font-medium text-right">Income</th>
                    <th className="px-4 py-3 font-medium text-right">Savings</th>
                    <th className="px-4 py-3 font-medium text-right">Savings Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {[...monthlyData].reverse().slice(0, 6).map((data) => {
                    const savingsRate = data.Income > 0 ? (data.Savings / data.Income) * 100 : 0;
                    return (
                      <tr key={data.month} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{data.month}</td>
                        <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{formatInr(data.Income)}</td>
                        <td className={`px-4 py-3 text-right font-medium ${data.Savings >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {formatInr(data.Savings)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                            savingsRate >= 30 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                            savingsRate >= 10 ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                            'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                          }`}>
                            {savingsRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
