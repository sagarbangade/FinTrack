import { useState, useMemo } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { formatInr } from '../utils/indianFormat';
import { format } from 'date-fns';
import { Search, Trash2, Receipt, ArrowUpDown, Users, Edit2, ArrowRightLeft, Filter, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { deleteExpense } from '../api/expenses';
import { toast } from 'react-hot-toast';
import { EmptyState } from '../components/ui/EmptyState';
import { motion, AnimatePresence } from 'motion/react';
import { Expense } from '../types';
import { EditTransactionModal } from '../components/EditTransactionModal';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

export default function Transactions() {
  const { expenses } = useExpenseStore();
  const { user } = useAuthStore();
  const { settings } = useSettingsStore();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'income' | 'transfer' | 'lent' | 'borrowed'>('all');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [editingTransaction, setEditingTransaction] = useState<Expense | null>(null);

  const getCategoryEmoji = (expense: Expense) => {
    if (expense.type === 'transfer') return '🔄';
    if (expense.type === 'lent') return '📤';
    if (expense.type === 'borrowed') return '📥';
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
                            e.category.toLowerCase().includes(search.toLowerCase()) ||
                            (e.personName && e.personName.toLowerCase().includes(search.toLowerCase()));
      const matchesType = filterType === 'all' ? true : (e.type || 'expense') === filterType;
      const matchesAccount = selectedAccountId === 'all' ? true : (e.accountId === selectedAccountId || e.toAccountId === selectedAccountId);
      return matchesSearch && matchesType && matchesAccount;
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
          <Button 
            variant="destructive" size="sm"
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
          </Button>
          <Button 
            variant="outline" size="sm"
            onClick={() => toast.dismiss(t.id)}
          >
            Cancel
          </Button>
        </div>
      </div>
    ), { duration: 5000 });
  };

  return (
    <div className="space-y-8 pb-24 md:pb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Transactions</h1>
          <p className="text-muted-foreground">View and manage your financial history.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Accounts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {settings.accounts?.map(a => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    <span className="hidden sm:inline capitalize">{filterType}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={filterType} onValueChange={(v) => setFilterType(v as any)}>
                    <DropdownMenuRadioItem value="all">All</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="expense">Expense</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="income">Income</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="transfer">Transfer</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="lent">Lent</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="borrowed">Borrowed</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <ArrowUpDown className="h-4 w-4" />
                    <span className="hidden sm:inline">Sort</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                    <DropdownMenuRadioItem value="date-desc">Newest First</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="date-asc">Oldest First</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="amount-desc">Amount: High to Low</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="amount-asc">Amount: Low to High</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardContent>
      </Card>

      {expenses.length === 0 ? (
        <EmptyState 
          icon={Receipt} 
          title="No transactions yet" 
          description="You haven't logged any transactions. Use the + button to add your first one!" 
        />
      ) : processedExpenses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
            <p className="text-muted-foreground text-lg font-medium">No transactions found</p>
            <p className="text-sm text-muted-foreground">Try adjusting your filters or search query.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedExpenses).map(([groupName, groupExpenses]: [string, Expense[]]) => (
            <Card key={groupName} className="overflow-hidden">
              <div className="bg-muted/50 px-4 py-2 border-b">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {groupName}
                </h3>
              </div>
              <div className="divide-y">
                <AnimatePresence initial={false}>
                  {groupExpenses.map((expense) => (
                    <motion.div 
                      key={expense.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors group"
                    >
                      <div className="flex items-center gap-4 overflow-hidden">
                        <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-lg ${expense.type === 'income' ? 'bg-emerald-500/10' : expense.type === 'transfer' ? 'bg-blue-500/10' : expense.type === 'lent' ? 'bg-orange-500/10' : expense.type === 'borrowed' ? 'bg-teal-500/10' : 'bg-primary/10'}`}>
                          {getCategoryEmoji(expense)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate flex items-center gap-2">
                            {expense.type === 'transfer' ? 'Transfer' : expense.type === 'lent' ? `Lent to ${expense.personName}` : expense.type === 'borrowed' ? `Borrowed from ${expense.personName}` : expense.category}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{format(expense.date.toDate(), 'h:mm a')}</span>
                            {expense.type === 'transfer' ? (
                              <>
                                <span className="text-xs text-muted-foreground/50">•</span>
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  {getAccountName(expense.accountId)} <ArrowRightLeft className="w-3 h-3" /> {getAccountName(expense.toAccountId)}
                                </span>
                              </>
                            ) : expense.accountId ? (
                              <>
                                <span className="text-xs text-muted-foreground/50">•</span>
                                <span className="text-xs text-muted-foreground">{getAccountName(expense.accountId)}</span>
                              </>
                            ) : null}
                            {expense.note && (
                              <>
                                <span className="text-xs text-muted-foreground/50">•</span>
                                <p className="text-sm text-muted-foreground truncate max-w-[200px] sm:max-w-xs">{expense.note}</p>
                              </>
                            )}
                            {expense.expectedReturnDate && (
                              <>
                                <span className="text-xs text-muted-foreground/50">•</span>
                                <span className="text-xs text-orange-500 dark:text-orange-400 font-medium">
                                  Due: {format(expense.expectedReturnDate.toDate(), 'MMM d, yyyy')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 shrink-0 pl-4">
                        <div className="hidden md:flex flex-col items-end">
                          {expense.type !== 'transfer' && (
                            <Badge variant="secondary" className="font-normal">
                              {expense.paymentMode}
                            </Badge>
                          )}
                          {expense.isShared && (
                            <span className="flex items-center gap-1 text-xs text-primary mt-1">
                              <Users className="w-3 h-3" />
                              1/{expense.sharedPeople}
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${expense.type === 'income' || expense.type === 'borrowed' ? 'text-emerald-500' : expense.type === 'transfer' ? 'text-blue-500' : expense.type === 'lent' ? 'text-orange-500' : ''}`}>
                            {expense.type === 'income' || expense.type === 'borrowed' ? '+' : expense.type === 'transfer' ? '' : '-'}{formatInr(expense.amount)}
                          </p>
                          {expense.isShared && (
                            <p className="text-xs text-muted-foreground md:hidden flex items-center justify-end gap-1 mt-0.5">
                              <Users className="w-3 h-3" /> 1/{expense.sharedPeople}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(expense)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(expense.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </Card>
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
