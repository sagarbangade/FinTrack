import React, { useState } from 'react';
import { Plus, X, ArrowRightLeft, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import DatePicker from 'react-datepicker';
import { addExpense } from '../api/expenses';
import { useAuthStore } from '../store/useAuthStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { parseNaturalLanguage } from '../utils/nlpParser';

export const QuickAddExpense = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [type, setType] = useState<'expense' | 'income' | 'transfer' | 'lent' | 'borrowed'>('expense');
  const { user } = useAuthStore();
  const { settings, updateSettings } = useSettingsStore();
  const { register, handleSubmit, reset, setValue, watch, control, formState: { errors } } = useForm({
    defaultValues: {
      amount: '',
      category: '',
      note: '',
      paymentMode: 'UPI',
      accountId: '',
      toAccountId: '',
      personName: '',
      isShared: false,
      sharedPeople: 2,
      date: new Date(),
      expectedReturnDate: null
    }
  });
  const [nlpInput, setNlpInput] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isCreatingPaymentMode, setIsCreatingPaymentMode] = useState(false);
  const [newPaymentModeName, setNewPaymentModeName] = useState('');

  const accounts = settings.accounts || [];
  const paymentModes = settings.paymentModes || ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash'];

  const onSubmit = async (data: any) => {
    if (!user) return;
    
    if (type === 'transfer' && data.accountId === data.toAccountId) {
      toast.error("From and To accounts cannot be the same");
      return;
    }

    setIsSubmitting(true);

    const expenseData: any = {
      amount: Number(data.amount),
      category: type === 'transfer' ? 'Transfer' : (type === 'lent' ? 'Lent' : (type === 'borrowed' ? 'Borrowed' : data.category)),
      note: data.note || '',
      paymentMode: data.paymentMode || 'UPI',
      isShared: type === 'expense' ? (data.isShared || false) : false,
      sharedPeople: type === 'expense' ? (Number(data.sharedPeople) || 1) : 1,
      myShare: type === 'expense' && data.isShared ? Number(data.amount) / Number(data.sharedPeople) : Number(data.amount),
      isNeed: type === 'expense' ? (settings.categories.find(c => c.name === data.category)?.isNeed ?? true) : false,
      date: data.date ? new Date(data.date) : new Date() as any,
      type: type
    };

    if (data.accountId) expenseData.accountId = data.accountId;
    if (type === 'transfer' && data.toAccountId) expenseData.toAccountId = data.toAccountId;
    if ((type === 'lent' || type === 'borrowed') && data.personName) expenseData.personName = data.personName;
    if ((type === 'lent' || type === 'borrowed') && data.expectedReturnDate) expenseData.expectedReturnDate = new Date(data.expectedReturnDate);

    try {
      await addExpense(user.uid, expenseData);
      setIsOpen(false);
      reset({
        amount: '',
        category: '',
        note: '',
        paymentMode: 'UPI',
        accountId: '',
        toAccountId: '',
        personName: '',
        isShared: false,
        sharedPeople: 2,
        date: new Date(),
        expectedReturnDate: null
      });
      setNlpInput('');
      toast.success(
        type === 'transfer' ? 'Transfer added successfully!' : 
        type === 'expense' ? 'Expense added successfully!' : 
        type === 'lent' ? 'Lent record added!' :
        type === 'borrowed' ? 'Borrowed record added!' :
        'Income added successfully!'
      );
    } catch (error) {
      console.error("Error adding transaction:", error);
      toast.error("Failed to add transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onError = () => {
    toast.error("Please fill all required fields correctly");
  };

  const handleNlpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setNlpInput(val);
    const parsed = parseNaturalLanguage(val);
    if (parsed) {
      setValue('amount', parsed.amount.toString());
      setValue('category', parsed.category);
      setValue('note', parsed.note);
    }
  };

  const categories = type === 'expense' ? settings.categories : (settings.incomeCategories || []);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 md:bottom-8 right-4 md:right-8 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 z-40"
      >
        <Plus className="w-6 h-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/50 z-50"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 md:left-auto md:right-8 md:bottom-8 md:w-[400px] bg-white dark:bg-gray-900 rounded-t-3xl md:rounded-3xl shadow-2xl z-50 p-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Transaction</h2>
                <button onClick={() => setIsOpen(false)} className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => { setType('expense'); reset({ date: new Date() }); setNlpInput(''); }}
                  className={`flex-1 min-w-[30%] py-1.5 text-sm font-medium rounded-lg transition-colors ${type === 'expense' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => { setType('income'); reset({ date: new Date() }); setNlpInput(''); }}
                  className={`flex-1 min-w-[30%] py-1.5 text-sm font-medium rounded-lg transition-colors ${type === 'income' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => { setType('transfer'); reset({ date: new Date() }); setNlpInput(''); }}
                  className={`flex-1 min-w-[30%] py-1.5 text-sm font-medium rounded-lg transition-colors ${type === 'transfer' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Transfer
                </button>
                <button
                  type="button"
                  onClick={() => { setType('lent'); reset({ date: new Date() }); setNlpInput(''); }}
                  className={`flex-1 min-w-[30%] py-1.5 text-sm font-medium rounded-lg transition-colors ${type === 'lent' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Lent
                </button>
                <button
                  type="button"
                  onClick={() => { setType('borrowed'); reset({ date: new Date() }); setNlpInput(''); }}
                  className={`flex-1 min-w-[30%] py-1.5 text-sm font-medium rounded-lg transition-colors ${type === 'borrowed' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                >
                  Borrowed
                </button>
              </div>

              {type === 'expense' && (
                <div className="mb-6">
                  <input
                    type="text"
                    placeholder="Quick log: e.g. '150 auto'"
                    value={nlpInput}
                    onChange={handleNlpChange}
                    className="w-full px-4 py-3 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white placeholder-indigo-300 dark:placeholder-indigo-700"
                  />
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit, onError)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Amount (₹)</label>
                    <input
                      {...register('amount', { required: true, min: 1 })}
                      type="number"
                      className={`w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border ${errors.amount ? 'border-rose-500' : 'border-gray-200 dark:border-gray-700'} rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white`}
                    />
                  </div>
                  {type !== 'transfer' && type !== 'lent' && type !== 'borrowed' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Category</label>
                      {isCreatingCategory ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="New category name"
                            value={newCategoryName}
                            onChange={e => setNewCategoryName(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                            autoFocus
                          />
                          <button 
                            type="button" 
                            onClick={() => {
                              if (newCategoryName.trim()) {
                                const newCat = {
                                  id: Date.now().toString(),
                                  name: newCategoryName.trim(),
                                  emoji: '🏷️',
                                  isNeed: false
                                };
                                if (type === 'expense') {
                                  updateSettings({ categories: [...settings.categories, newCat] });
                                } else {
                                  updateSettings({ incomeCategories: [...(settings.incomeCategories || []), newCat] });
                                }
                                setValue('category', newCat.name);
                                setIsCreatingCategory(false);
                                setNewCategoryName('');
                              } else {
                                setIsCreatingCategory(false);
                              }
                            }}
                            className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium"
                          >
                            Add
                          </button>
                          <button 
                            type="button" 
                            onClick={() => {
                              setIsCreatingCategory(false);
                              setNewCategoryName('');
                              setValue('category', '');
                            }} 
                            className="px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <select
                          {...register('category', { 
                            required: true,
                            onChange: (e) => {
                              if (e.target.value === 'CREATE_NEW') {
                                setIsCreatingCategory(true);
                                setValue('category', '');
                              }
                            }
                          })}
                          className={`w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border ${errors.category ? 'border-rose-500' : 'border-gray-200 dark:border-gray-700'} rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white`}
                        >
                          <option value="">Select...</option>
                          {categories.map(c => (
                            <option key={c.name} value={c.name}>{c.emoji} {c.name}</option>
                          ))}
                          <option value="CREATE_NEW" className="font-medium text-indigo-600 dark:text-indigo-400">+ Create New Category</option>
                        </select>
                      )}
                    </div>
                  )}
                  {(type === 'lent' || type === 'borrowed') && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Person Name</label>
                        <input
                          {...register('personName', { required: true })}
                          type="text"
                          placeholder={type === 'lent' ? 'Who did you lend to?' : 'Who did you borrow from?'}
                          className={`w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border ${errors.personName ? 'border-rose-500' : 'border-gray-200 dark:border-gray-700'} rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Expected Return Date</label>
                        <Controller
                          control={control}
                          name="expectedReturnDate"
                          render={({ field }) => (
                            <DatePicker
                              selected={field.value}
                              onChange={(date) => field.onChange(date)}
                              dateFormat="MMM d, yyyy"
                              placeholderText="Optional"
                              isClearable
                              withPortal
                              className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {type === 'transfer' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">From Account</label>
                        <select
                          {...register('accountId', { required: true })}
                          className={`w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border ${errors.accountId ? 'border-rose-500' : 'border-gray-200 dark:border-gray-700'} rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white`}
                        >
                          <option value="">Select...</option>
                          {accounts.map(a => (
                            <option key={a.id} value={a.id}>{a.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">To Account</label>
                        <select
                          {...register('toAccountId', { required: true })}
                          className={`w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border ${errors.toAccountId ? 'border-rose-500' : 'border-gray-200 dark:border-gray-700'} rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white`}
                        >
                          <option value="">Select...</option>
                          {accounts.map(a => (
                            <option key={a.id} value={a.id}>{a.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {accounts.find(a => a.id === watch('toAccountId'))?.type === 'credit' && (
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl">
                        <p className="text-xs text-blue-700 dark:text-blue-400 flex items-center gap-2">
                          <CreditCard className="w-3 h-3" />
                          Paying a Credit Card bill? This will reduce your debt.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Account</label>
                      <select
                        {...register('accountId')}
                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                      >
                        <option value="">Select Account...</option>
                        {accounts.map(a => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Payment Mode</label>
                      {isCreatingPaymentMode ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="New mode"
                            value={newPaymentModeName}
                            onChange={e => setNewPaymentModeName(e.target.value)}
                            className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                            autoFocus
                          />
                          <button 
                            type="button" 
                            onClick={() => {
                              if (newPaymentModeName.trim()) {
                                const newMode = newPaymentModeName.trim();
                                updateSettings({ paymentModes: [...paymentModes, newMode] });
                                setValue('paymentMode', newMode);
                                setIsCreatingPaymentMode(false);
                                setNewPaymentModeName('');
                              } else {
                                setIsCreatingPaymentMode(false);
                              }
                            }}
                            className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium"
                          >
                            Add
                          </button>
                          <button 
                            type="button" 
                            onClick={() => {
                              setIsCreatingPaymentMode(false);
                              setNewPaymentModeName('');
                              setValue('paymentMode', 'UPI');
                            }} 
                            className="px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <select
                          {...register('paymentMode', {
                            onChange: (e) => {
                              if (e.target.value === 'CREATE_NEW') {
                                setIsCreatingPaymentMode(true);
                                setValue('paymentMode', '');
                              }
                            }
                          })}
                          className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                        >
                          {paymentModes.map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                          <option value="CREATE_NEW" className="font-medium text-indigo-600 dark:text-indigo-400">+ Create New Mode</option>
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {type === 'expense' && (
                  <div className="flex items-center mt-2">
                    <input
                      type="checkbox"
                      {...register('isShared')}
                      id="isShared"
                      className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                    />
                    <label htmlFor="isShared" className="ml-2 text-sm text-gray-700 dark:text-gray-300">Shared Expense</label>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Date & Time</label>
                    <Controller
                      control={control}
                      name="date"
                      render={({ field }) => (
                        <DatePicker
                          selected={field.value}
                          onChange={(date) => field.onChange(date)}
                          showTimeSelect
                          timeFormat="h:mm aa"
                          timeIntervals={15}
                          dateFormat="MMM d, yyyy h:mm aa"
                          withPortal
                          className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Note</label>
                    <input
                      {...register('note')}
                      type="text"
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>
                </div>

                {type === 'expense' && watch('isShared') && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Total People (including you)</label>
                    <input
                      {...register('sharedPeople', { min: 2 })}
                      type="number"
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full text-white py-3 rounded-xl font-medium transition-colors mt-4 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''} ${type === 'transfer' ? 'bg-blue-600 hover:bg-blue-700' : type === 'expense' ? 'bg-indigo-600 hover:bg-indigo-700' : type === 'lent' ? 'bg-orange-600 hover:bg-orange-700' : type === 'borrowed' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                >
                  {isSubmitting ? 'Saving...' : `Save ${type === 'transfer' ? 'Transfer' : type === 'expense' ? 'Expense' : type === 'lent' ? 'Lent Record' : type === 'borrowed' ? 'Borrowed Record' : 'Income'}`}
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
