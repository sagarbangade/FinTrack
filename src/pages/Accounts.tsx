import React, { useState, useMemo } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useExpenseStore } from '../store/useExpenseStore';
import { Plus, Trash2, Wallet, CreditCard, Landmark, Banknote, Edit2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Account } from '../types';
import { formatInr } from '../utils/indianFormat';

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
      balances[acc.id] = acc.initialBalance || 0;
    });

    // Calculate from transactions
    expenses.forEach(exp => {
      if (exp.type === 'expense' && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) - exp.amount;
      } else if (exp.type === 'income' && exp.accountId) {
        balances[exp.accountId] = (balances[exp.accountId] || 0) + exp.amount;
      } else if (exp.type === 'transfer') {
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
    setNewBalance(account.initialBalance.toString());
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Account name is required');
      return;
    }

    if (editingId) {
      const updatedAccounts = accounts.map(acc => 
        acc.id === editingId 
          ? { ...acc, name: newName.trim(), type: newType, initialBalance: Number(newBalance) || 0 }
          : acc
      );
      updateSettings({ accounts: updatedAccounts });
      toast.success('Account updated');
    } else {
      const newAccount: Account = {
        id: Date.now().toString(),
        name: newName.trim(),
        type: newType,
        initialBalance: Number(newBalance) || 0,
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
  const netWorth = totalAssets + totalDebt; // debt is usually negative, but if they enter it as negative, we add. If they enter positive balance for credit card, we should subtract.
  // Standard accounting: if balance is negative, it's debt. So adding it reduces net worth.

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-24 md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Accounts</h1>
        <button
          onClick={handleOpenAdd}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Account
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Net Worth</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatInr(netWorth)}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Assets</h3>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatInr(totalAssets)}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Credit Card Debt</h3>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{formatInr(Math.abs(totalDebt))}</p>
        </div>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 space-y-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{editingId ? 'Edit Account' : 'New Account'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. HDFC Bank"
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as Account['type'])}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="bank">Bank Account</option>
                <option value="credit">Credit Card</option>
                <option value="cash">Cash</option>
                <option value="wallet">Digital Wallet</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Initial Balance</label>
              <input
                type="number"
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
              {newType === 'credit' && <p className="text-xs text-gray-500 mt-1">Use negative value for debt</p>}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              {editingId ? 'Update Account' : 'Save Account'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {accounts.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No accounts added yet.
            </div>
          ) : (
            accounts.map(account => {
              const Icon = ACCOUNT_ICONS[account.type] || Wallet;
              const balance = accountBalances[account.id] || 0;
              const isDebt = account.type === 'credit' || balance < 0;

              return (
                <div key={account.id} className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${
                      account.type === 'credit' ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400' :
                      account.type === 'bank' ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                      'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">{account.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{account.type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={`font-bold ${isDebt ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {formatInr(balance)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(account)}
                        className="p-2 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteAccount(account.id)}
                        className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
