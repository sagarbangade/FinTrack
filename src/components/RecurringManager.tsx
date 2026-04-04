import React, { useState } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { Plus, Trash2, Calendar, Wallet, Sparkles } from 'lucide-react';
import { addRecurring, deleteRecurring } from '../api/recurring';
import { toast } from 'react-hot-toast';
import { RecurringExpense } from '../types';
import { formatInr } from '../utils/indianFormat';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";

export const RecurringManager: React.FC = () => {
  const { recurring } = useExpenseStore();
  const { user } = useAuthStore();
  const { settings, updateSettings } = useSettingsStore();
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Salary');
  const [accountId, setAccountId] = useState('');
  const [dayOfMonth, setDayOfMonth] = useState(1);

  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const accounts = settings.accounts || [];
  const allCategories = [...(settings.incomeCategories || []), ...settings.categories];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name || !amount || !accountId) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      await addRecurring(user.uid, {
        name,
        amount: Number(amount),
        category,
        paymentMode: accounts.find(a => a.id === accountId)?.name || 'Bank',
        accountId,
        dayOfMonth,
        isActive: true,
        autoLog: false
      });
      toast.success('Recurring transaction added');
      setIsAdding(false);
      setName('');
      setAmount('');
    } catch (error) {
      toast.error('Failed to add recurring transaction');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteRecurring(user.uid, id);
      toast.success('Deleted');
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Recurring Transactions
          </CardTitle>
          <CardDescription>Manage your automated monthly transactions.</CardDescription>
        </div>
        <Button variant="outline" size="icon" onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {isAdding && (
          <form onSubmit={handleAdd} className="p-4 bg-muted/50 rounded-xl space-y-4 border">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rec-name">Name</Label>
                <Input
                  id="rec-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Monthly Salary"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rec-amount">Amount (₹)</Label>
                <Input
                  id="rec-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rec-category">Category</Label>
                {isCreatingCategory ? (
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="New category name"
                      value={newCategoryName}
                      onChange={e => setNewCategoryName(e.target.value)}
                      autoFocus
                    />
                    <Button 
                      type="button" 
                      onClick={() => {
                        if (newCategoryName.trim()) {
                          const newCat = {
                            id: Date.now().toString(),
                            name: newCategoryName.trim(),
                            emoji: '🏷️',
                            isNeed: false
                          };
                          // Default to expense category for recurring
                          updateSettings({ categories: [...settings.categories, newCat] });
                          setCategory(newCat.name);
                          setIsCreatingCategory(false);
                          setNewCategoryName('');
                        } else {
                          setIsCreatingCategory(false);
                        }
                      }}
                    >
                      Add
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => {
                        setIsCreatingCategory(false);
                        setNewCategoryName('');
                        setCategory('Salary');
                      }} 
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={category}
                    onValueChange={(v) => {
                      if (v === 'CREATE_NEW') {
                        setIsCreatingCategory(true);
                        setCategory('');
                      } else {
                        setCategory(v);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Categories</SelectLabel>
                        {allCategories.map(c => (
                          <SelectItem key={c.name} value={c.name}>{c.emoji} {c.name}</SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectItem value="CREATE_NEW" className="font-medium text-primary">+ Create New Category</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="rec-account">Account</Label>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Account..." />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map(a => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
              <Button type="submit">
                Add Recurring
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {recurring.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border rounded-xl border-dashed">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No recurring transactions set up.</p>
            </div>
          ) : (
            recurring.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${item.category === 'Salary' || item.category === 'Income' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-primary/10 text-primary'}`}>
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">{item.name}</h4>
                    <p className="text-xs text-muted-foreground">
                      {item.category} • {accounts.find(a => a.id === item.accountId)?.name || 'Unknown Account'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatInr(item.amount)}</p>
                    <p className="text-[10px] text-muted-foreground">Monthly</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(item.id)}
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};
