import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useBudgetStore } from '../store/useBudgetStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { getMonthYearString } from '../utils/dateHelpers';
import { formatInr } from '../utils/indianFormat';
import { setBudget } from '../api/budgets';
import { isWithinInterval, startOfMonth, endOfMonth } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from 'lucide-react';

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
    <div className="max-w-6xl mx-auto space-y-8 pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Monthly Budget</h1>
        <p className="text-muted-foreground">Set and track your spending limits for {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {settings.categories.map(cat => {
          const budget = budgets.find(b => b.category === cat.name);
          const budgetAmount = budget?.amount || 0;
          const spent = currentMonthExpenses.filter(e => e.category === cat.name).reduce((sum, e) => sum + (e.myShare ?? e.amount), 0);
          const percent = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;
          
          let progressColor = '';
          if (percent >= 90) progressColor = 'bg-destructive';
          else if (percent >= 70) progressColor = 'bg-yellow-500';

          return (
            <Card key={cat.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span className="text-xl">{cat.emoji}</span>
                    {cat.name}
                  </CardTitle>
                  {editCategory === cat.name ? (
                    <div className="flex gap-2 items-center">
                      <Input 
                        type="number" 
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="w-24 h-8 text-sm"
                        autoFocus
                      />
                      <Button size="sm" onClick={() => handleSaveBudget(cat.name)}>Save</Button>
                    </div>
                  ) : (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => { setEditCategory(cat.name); setEditAmount(budgetAmount.toString()); }}
                      className="text-primary font-medium"
                    >
                      {budgetAmount > 0 ? formatInr(budgetAmount) : 'Set Budget'}
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {budgetAmount > 0 ? (
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Spent: <span className="font-medium text-foreground">{formatInr(spent)}</span></span>
                      <span className="font-medium">{Math.min(percent, 100).toFixed(0)}%</span>
                    </div>
                    <Progress 
                      value={Math.min(percent, 100)} 
                      className="h-2" 
                      indicatorClassName={progressColor}
                    />
                    {percent >= 90 && (
                      <div className="flex items-center gap-1.5 text-xs text-destructive font-medium mt-2">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Nearing budget limit
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground py-2">
                    No budget set for this category.
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
