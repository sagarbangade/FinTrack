import React, { useState, useMemo } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { Plus, Trash2, Wallet, CreditCard, Landmark, Banknote, Edit2, Info, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Account } from '../types';
import { formatInr } from '../utils/indianFormat';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const ACCOUNT_ICONS = {
  bank: Landmark,
  credit: CreditCard,
  cash: Banknote,
  wallet: Wallet,
};

export default function Accounts() {
  const { settings, updateSettings } = useSettingsStore();
  const { expenses } = useExpenseStore();
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<Account['type']>('bank');
  const [newBalance, setNewBalance] = useState('');

  const accounts = settings.accounts || [];

  const accountBalances = useMemo(() => {
    const balances: Record<string, number> = {};
    
    // Initialize with initial balances
    accounts.forEach(acc => {
      balances[acc.id] = parseFloat(acc.initialBalance.toString()) || 0;
    });

    // Calculate from transactions
    expenses.forEach(exp => {
      const type = exp.type || 'expense';
      if ((type === 'expense' || type === 'lent') && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) - exp.amount;
      } else if ((type === 'income' || type === 'borrowed') && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) + exp.amount;
      } else if (type === 'transfer') {
        if (exp.accountId) {
          balances[exp.accountId] = (balances[exp.accountId] || 0) - exp.amount;
        }
        if (exp.toAccountId) {
          balances[exp.toAccountId] = (balances[exp.toAccountId] || 0) + exp.amount;
        }
      }
    });

    return balances;
  }, [accounts, expenses]);

  const peopleBalances = useMemo(() => {
    const balances: Record<string, { name: string, balance: number, nextExpectedReturnDate?: Date }> = {};
    expenses.forEach(exp => {
      if ((exp.type === 'lent' || exp.type === 'borrowed') && exp.personName) {
        const key = exp.personName.toLowerCase().trim();
        if (!balances[key]) balances[key] = { name: exp.personName.trim(), balance: 0 };
        
        if (exp.type === 'lent') {
          balances[key].balance += exp.amount;
        } else if (exp.type === 'borrowed') {
          balances[key].balance -= exp.amount;
        }

        if (exp.expectedReturnDate) {
          const expDate = exp.expectedReturnDate.toDate();
          if (!balances[key].nextExpectedReturnDate || expDate < balances[key].nextExpectedReturnDate!) {
            balances[key].nextExpectedReturnDate = expDate;
          }
        }
      }
    });
    return Object.values(balances)
      .filter(p => Math.abs(p.balance) > 0.01) // ignore floating point zero
      .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  }, [expenses]);

  const getTransactionSum = (accountId: string) => {
    return expenses.reduce((sum, exp) => {
      const type = exp.type || 'expense';
      if ((type === 'expense' || type === 'lent') && exp.accountId === accountId) {
        return sum - exp.amount;
      } else if ((type === 'income' || type === 'borrowed') && exp.accountId === accountId) {
        return sum + exp.amount;
      } else if (type === 'transfer') {
        if (exp.accountId === accountId) {
          return sum - exp.amount;
        }
        if (exp.toAccountId === accountId) {
          return sum + exp.amount;
        }
      }
      return sum;
    }, 0);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setNewName('');
    setNewType('bank');
    setNewBalance('');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (account: Account) => {
    setEditingId(account.id);
    setNewName(account.name);
    setNewType(account.type);
    // Show current balance when editing
    const currentBalance = accountBalances[account.id] || 0;
    setNewBalance(currentBalance.toString());
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Account name is required');
      return;
    }

    if (editingId) {
      const transactionSum = getTransactionSum(editingId);
      const desiredCurrentBalance = parseFloat(newBalance) || 0;
      // initialBalance + transactionSum = currentBalance
      // initialBalance = currentBalance - transactionSum
      const calculatedInitialBalance = desiredCurrentBalance - transactionSum;

      const updatedAccounts = accounts.map(acc => 
        acc.id === editingId 
          ? { ...acc, name: newName.trim(), type: newType, initialBalance: calculatedInitialBalance }
          : acc
      );
      updateSettings({ accounts: updatedAccounts });
      toast.success('Account updated');
    } else {
      const newAccount: Account = {
        id: Date.now().toString(),
        name: newName.trim(),
        type: newType,
        initialBalance: parseFloat(newBalance) || 0,
      };
      updateSettings({ accounts: [...accounts, newAccount] });
      toast.success('Account added');
    }
    
    setIsFormOpen(false);
  };

  const handleDeleteAccount = (id: string) => {
    // Check if account has transactions
    const hasTransactions = expenses.some(e => e.accountId === id || e.toAccountId === id);
    if (hasTransactions) {
      toast.error('Cannot delete account with existing transactions. Please delete or reassign them first.');
      return;
    }

    updateSettings({ accounts: accounts.filter(a => a.id !== id) });
    toast.success('Account deleted');
  };

  const totalAssets = accounts.filter(a => a.type !== 'credit').reduce((sum, acc) => sum + (accountBalances[acc.id] || 0), 0);
  const totalDebt = accounts.filter(a => a.type === 'credit').reduce((sum, acc) => sum + (accountBalances[acc.id] || 0), 0);
  
  const totalReceivables = expenses.filter(e => e.type === 'lent').reduce((sum, e) => sum + e.amount, 0);
  const totalPayables = expenses.filter(e => e.type === 'borrowed').reduce((sum, e) => sum + e.amount, 0);

  const netWorth = totalAssets + totalDebt + totalReceivables - totalPayables; // debt is usually negative, but if they enter it as negative, we add. If they enter positive balance for credit card, we should subtract.
  // Standard accounting: if balance is negative, it's debt. So adding it reduces net worth.

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24 md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Accounts</h1>
          <p className="text-muted-foreground">Manage your bank accounts, credit cards, and wallets.</p>
        </div>
        <Button onClick={handleOpenAdd} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Account
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net Worth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatInr(netWorth)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Assets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-500">{formatInr(totalAssets)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Credit Card Debt</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-rose-500">{formatInr(Math.abs(totalDebt))}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">To Receive (Lent)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-500">{formatInr(totalReceivables)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">To Pay (Borrowed)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-rose-500">{formatInr(totalPayables)}</div>
          </CardContent>
        </Card>
      </div>

      <Alert className="bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800">
        <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <AlertTitle className="text-indigo-800 dark:text-indigo-300">How to handle Credit Cards?</AlertTitle>
        <AlertDescription className="text-indigo-700 dark:text-indigo-400 mt-2">
          <ul className="list-disc pl-4 space-y-1 text-sm">
            <li><strong>Initial Balance:</strong> Set your current debt as a <strong>negative</strong> value (e.g., -15000).</li>
            <li><strong>Purchases:</strong> Log them as <strong>Expenses</strong> using the Credit Card account. This will increase your debt.</li>
            <li><strong>Bill Payment:</strong> Use the <strong>Transfer</strong> feature. Transfer from your Bank Account to your Credit Card. This will reduce your debt.</li>
          </ul>
        </AlertDescription>
      </Alert>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Account' : 'New Account'}</DialogTitle>
            <DialogDescription>
              {editingId ? 'Update your account details below.' : 'Add a new account to track your finances.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. HDFC Bank"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Type</Label>
              <Select value={newType} onValueChange={(v) => setNewType(v as Account['type'])}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank">Bank Account</SelectItem>
                  <SelectItem value="credit">Credit Card</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="wallet">Digital Wallet</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="balance">
                {editingId ? 'Current Balance' : 'Initial Balance'}
              </Label>
              <Input
                id="balance"
                type="number"
                step="0.01"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                placeholder="0"
              />
              {newType === 'credit' && <p className="text-xs text-muted-foreground">Use negative value for debt</p>}
              {editingId && <p className="text-[10px] text-muted-foreground">Adjusting this will update the account's initial balance to match your current reality.</p>}
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingId ? 'Update Account' : 'Save Account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {['bank', 'cash', 'wallet', 'credit'].map(type => {
          const typeAccounts = accounts.filter(a => a.type === type);
          if (typeAccounts.length === 0) return null;

          return (
            <Card key={type} className="overflow-hidden">
              <div className="bg-muted/50 px-4 py-3 border-b">
                <h3 className="text-sm font-semibold text-muted-foreground capitalize flex items-center gap-2">
                  {type === 'credit' ? <CreditCard className="w-4 h-4 text-rose-500" /> : 
                   type === 'bank' ? <Landmark className="w-4 h-4 text-blue-500" /> : 
                   type === 'cash' ? <Banknote className="w-4 h-4 text-emerald-500" /> : 
                   <Wallet className="w-4 h-4 text-purple-500" />}
                  {type === 'credit' ? 'Credit Cards' : type === 'bank' ? 'Bank Accounts' : type === 'cash' ? 'Cash' : 'Digital Wallets'}
                </h3>
              </div>
              <div className="divide-y">
                {typeAccounts.map(account => {
                  const Icon = ACCOUNT_ICONS[account.type] || Wallet;
                  const balance = accountBalances[account.id] || 0;
                  const isDebt = account.type === 'credit' || balance < 0;

                  return (
                    <div key={account.id} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${
                          account.type === 'credit' ? 'bg-rose-500/10 text-rose-500' :
                          account.type === 'bank' ? 'bg-blue-500/10 text-blue-500' :
                          'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-medium">{account.name}</h3>
                          <p className="text-xs text-muted-foreground capitalize">{account.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className={`font-bold ${isDebt ? 'text-rose-500' : 'text-emerald-500'}`}>
                            {formatInr(balance)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(account)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDeleteAccount(account.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
        {accounts.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Wallet className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
              <p className="text-muted-foreground text-lg font-medium">No accounts added yet</p>
              <p className="text-sm text-muted-foreground mb-4">Add your first account to start tracking balances.</p>
              <Button onClick={handleOpenAdd}>Add Account</Button>
            </CardContent>
          </Card>
        )}
      </div>

      {peopleBalances.length > 0 && (
        <div className="space-y-4 pt-4">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">People & Settlements</h2>
          <Card className="overflow-hidden">
            <div className="bg-muted/50 px-4 py-3 border-b flex justify-between items-center">
              <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" />
                Active Balances
              </h3>
              <span className="text-xs text-muted-foreground">To settle, log a counter-transaction</span>
            </div>
            <div className="divide-y">
              {peopleBalances.map(person => (
                <div key={person.name} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
                      {person.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-medium">{person.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {person.balance > 0 ? 'Owes you' : 'You owe'}
                        {person.nextExpectedReturnDate && ` • Due ${format(person.nextExpectedReturnDate, 'MMM d, yyyy')}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${person.balance > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {formatInr(Math.abs(person.balance))}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
