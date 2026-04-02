import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { getMonthYearString } from '../utils/dateHelpers';
import { formatInr } from '../utils/indianFormat';
import { setBudget } from '../api/budgets';
import { isWithinInterval, startOfMonth, endOfMonth } from 'date-fns';

export default function Budget() {
  const { user } = useAuthStore();
  const { budgets, initListeners } = useBudgetStore();
  const { expenses } = useExpenseStore();
  const { settings } = useSettingsStore();
  
  const [currentMonth] = useState(getMonthYearString(new Date()));
  const [editCategory, setEditCategory] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');

  useEffect(() => {
    if (user) {
      initListeners(user.uid, currentMonth);
    }
  }, [user, currentMonth, initListeners]);

  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(new Date());

  const currentMonthExpenses = expenses.filter(e => 
    isWithinInterval(e.date.toDate(), { start: monthStart, end: monthEnd })
  );

  const handleSaveBudget = async (category: string) => {
    if (!user) return;
    await setBudget(user.uid, currentMonth, category, Number(editAmount));
    setEditCategory(null);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Monthly Budget</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {settings.categories.map(cat => {
          const budget = budgets.find(b => b.category === cat.name);
          const budgetAmount = budget?.amount || 0;
          const spent = currentMonthExpenses.filter(e => e.category === cat.name).reduce((sum, e) => sum + e.amount, 0);
          const percent = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;
          
          let progressColor = 'bg-emerald-500';
          if (percent >= 90) progressColor = 'bg-rose-500';
          else if (percent >= 70) progressColor = 'bg-yellow-500';

          return (
            <div key={cat.id} className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{cat.emoji}</span>
                  <h3 className="font-medium text-gray-900 dark:text-white">{cat.name}</h3>
                </div>
                {editCategory === cat.name ? (
                  <div className="flex gap-2">
                    <input 
                      type="number" 
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-20 px-2 py-1 text-sm border rounded dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                      autoFocus
                    />
                    <button onClick={() => handleSaveBudget(cat.name)} className="text-xs bg-indigo-600 text-white px-2 py-1 rounded">Save</button>
                  </div>
                ) : (
                  <button 
                    onClick={() => { setEditCategory(cat.name); setEditAmount(budgetAmount.toString()); }}
                    className="text-sm text-indigo-600 dark:text-indigo-400 font-medium"
                  >
                    {budgetAmount > 0 ? formatInr(budgetAmount) : 'Set Budget'}
                  </button>
                )}
              </div>

              {budgetAmount > 0 && (
                <div>
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                    <span>Spent: {formatInr(spent)}</span>
                    <span>{Math.min(percent, 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${progressColor} transition-all duration-500`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>
                  {percent >= 90 && (
                    <p className="text-xs text-rose-500 mt-2 font-medium">⚠️ Nearing budget limit</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
