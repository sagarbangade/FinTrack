import { useState, useMemo } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { formatInr } from '../utils/indianFormat';
import { format } from 'date-fns';
import { Search, Trash2, Receipt, ArrowUpDown, Users, Edit2, ArrowRightLeft } from 'lucide-react';
import { deleteExpense } from '../api/expenses';
import { toast } from 'react-hot-toast';
import { EmptyState } from '../components/ui/EmptyState';
import { motion, AnimatePresence } from 'motion/react';
import { Expense } from '../types';
import { EditTransactionModal } from '../components/EditTransactionModal';

export default function Transactions() {
  const { expenses } = useExpenseStore();
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null);

  const getCategoryEmoji = (expense: Expense) => {
    if (expense.type === 'transfer') return '🔄';
    if (expense.type === 'income') {
      const cat = (settings.incomeCategories || []).find(c => c.name === expense.category);
      return cat ? cat.emoji : '💵';
    }
    const cat = settings.categories.find(c => c.name === expense.category);
    return cat ? cat.emoji : '🏷️';
  };

  const getAccountName = (accountId?: string) => {
    if (!accountId) return '';
    const account = settings.accounts?.find(a => a.id === accountId);
    return account ? account.name : '';
  };

  const processedExpenses = useMemo(() => {
    let result = expenses.filter(e => {
      const matchesSearch = e.note.toLowerCase().includes(search.toLowerCase()) || 
                            e.category.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === 'all' ? true : e.type === filterType;
      return matchesSearch && matchesType;
    });

    result.sort((a, b) => {
      if (sortBy === 'date-desc') return b.date.toDate().getTime() - a.date.toDate().getTime();
      if (sortBy === 'date-asc') return a.date.toDate().getTime() - b.date.toDate().getTime();
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      return 0;
    });

    return result;
  }, [expenses, search, sortBy, filterType]);

  const groupedExpenses = useMemo(() => {
    if (sortBy.includes('amount')) return { 'All Transactions': processedExpenses } as Record<string, Expense[]>;
    
    const groups: Record<string, Expense[]> = {};
    processedExpenses.forEach(exp => {
      const dateStr = format(exp.date.toDate(), 'dd MMM yyyy');
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(exp);
    });
    return groups;
  }, [processedExpenses, sortBy]);

  const handleDelete = async (id: string) => {
    toast((t) => (
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Delete this transaction?</p>
        <div className="flex gap-2">
          <button 
            className="bg-rose-500 text-white px-3 py-1 rounded text-xs font-medium"
            onClick={async () => {
              toast.dismiss(t.id);
              if (user) {
                try {
                  await deleteExpense(user.uid, id);
                  toast.success('Transaction deleted');
                } catch (e) {
                  toast.error('Failed to delete');
                }
              }
            }}
          >
            Delete
          </button>
          <button 
            className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded text-xs font-medium"
            onClick={() => toast.dismiss(t.id)}
          >
            Cancel
          </button>
        </div>
      </div>
    ), { duration: 5000 });
  };

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Transactions</h1>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-x-auto">
            {(['all', 'expense', 'income', 'transfer'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize whitespace-nowrap ${filterType === type ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
              >
                {type}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64 pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full sm:w-auto appearance-none pl-10 pr-8 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="amount-desc">Amount: High to Low</option>
              <option value="amount-asc">Amount: Low to High</option>
            </select>
            <ArrowUpDown className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
        </div>
      </div>

      {expenses.length === 0 ? (
        <EmptyState 
          icon={Receipt} 
          title="No transactions yet" 
          description="You haven't logged any transactions. Use the + button to add your first one!" 
        />
      ) : processedExpenses.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
          <p className="text-gray-500 dark:text-gray-400">No transactions match your search.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedExpenses).map(([groupName, groupExpenses]: [string, Expense[]]) => (
            <div key={groupName} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
              <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-2 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {groupName}
                </h3>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                <AnimatePresence initial={false}>
                  {groupExpenses.map((expense) => (
                    <motion.div 
                      key={expense.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group"
                    >
                      <div className="flex items-center gap-4 overflow-hidden">
                        <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-lg ${expense.type === 'income' ? 'bg-emerald-50 dark:bg-emerald-900/30' : expense.type === 'transfer' ? 'bg-blue-50 dark:bg-blue-900/30' : 'bg-indigo-50 dark:bg-indigo-900/30'}`}>
                          {getCategoryEmoji(expense)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 dark:text-white truncate">
                            {expense.type === 'transfer' ? 'Transfer' : expense.category}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400">{format(expense.date.toDate(), 'h:mm a')}</span>
                            {expense.type === 'transfer' ? (
                              <>
                                <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                  {getAccountName(expense.accountId)} <ArrowRightLeft className="w-3 h-3" /> {getAccountName(expense.toAccountId)}
                                </span>
                              </>
                            ) : expense.accountId ? (
                              <>
                                <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">{getAccountName(expense.accountId)}</span>
                              </>
                            ) : null}
                            {expense.note && (
                              <>
                                <span className="text-xs text-gray-300 dark:text-gray-600">•</span>
                                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{expense.note}</p>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 shrink-0 pl-4">
                        <div className="hidden md:flex flex-col items-end">
                          {expense.type !== 'transfer' && (
                            <span className="text-xs font-medium px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md text-gray-600 dark:text-gray-300">
                              {expense.paymentMode}
                            </span>
                          )}
                          {expense.isShared && (
                            <span className="flex items-center gap-1 text-xs text-indigo-500 dark:text-indigo-400 mt-1">
                              <Users className="w-3 h-3" />
                              1/{expense.sharedPeople}
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${expense.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : expense.type === 'transfer' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'}`}>
                            {expense.type === 'income' ? '+' : expense.type === 'transfer' ? '' : '-'}{formatInr(expense.amount)}
                          </p>
                          {expense.isShared && (
                            <p className="text-xs text-gray-500 md:hidden flex items-center justify-end gap-1 mt-0.5">
                              <Users className="w-3 h-3" /> 1/{expense.sharedPeople}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => setEditingTransaction(expense)} 
                            className="p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-full transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(expense.id)} 
                            className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-full transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}
      <EditTransactionModal 
        isOpen={!!editingTransaction} 
        onClose={() => setEditingTransaction(null)} 
        transaction={editingTransaction} 
      />
    </div>
  );
}
