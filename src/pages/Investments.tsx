import React, { useState } from 'react';
import { useExpenseStore } from '../store/useExpenseStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatInr } from '../utils/indianFormat';
import { getFinancialYear } from '../utils/dateHelpers';
import { addInvestment, deleteInvestment } from '../api/investments';
import { Trash2, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';
import { EmptyState } from '../components/ui/EmptyState';

export default function Investments() {
  const { investments } = useExpenseStore();
  const { user } = useAuthStore();
  
  const currentFY = getFinancialYear();
  const fyInvestments = investments.filter(i => i.financialYear === currentFY);
  const totalInvested = fyInvestments.reduce((sum, i) => sum + i.amount, 0);
  const limit80C = 150000;
  const remaining80C = Math.max(0, limit80C - totalInvested);
  const percent80C = Math.min(100, (totalInvested / limit80C) * 100);

  const [type, setType] = useState('ELSS');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addInvestment(user.uid, {
        type,
        amount: Number(amount),
        note,
        financialYear: currentFY,
        date: new Date() as any
      });
      setAmount('');
      setNote('');
      toast.success('Investment logged');
    } catch (error) {
      toast.error('Failed to log investment');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteInvestment(user.uid, id);
      toast.success('Investment deleted');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">80C Investments</h1>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div className="flex justify-between items-end mb-2">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Invested (FY {currentFY})</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{formatInr(totalInvested)}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 dark:text-gray-400">Remaining Limit</p>
            <p className="text-lg font-medium text-emerald-600 dark:text-emerald-400">{formatInr(remaining80C)}</p>
          </div>
        </div>
        <div className="h-3 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden mt-4">
          <div 
            className="h-full bg-indigo-500 transition-all duration-1000"
            style={{ width: `${percent80C}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-4 text-center">Disclaimer: For awareness only, not financial advice.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Add Investment</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select 
                value={type} onChange={e => setType(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              >
                <option value="ELSS">ELSS Mutual Fund</option>
                <option value="PPF">PPF</option>
                <option value="EPF">EPF</option>
                <option value="LIC">Life Insurance (LIC)</option>
                <option value="Tax-saving FD">Tax-saving FD</option>
                <option value="NSC">NSC</option>
                <option value="Tuition Fees">Tuition Fees</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount (₹)</label>
              <input 
                type="number" required min="1" value={amount} onChange={e => setAmount(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Note</label>
              <input 
                type="text" value={note} onChange={e => setNote(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              />
            </div>
            <button type="submit" className="w-full bg-indigo-600 text-white py-2 rounded-xl font-medium hover:bg-indigo-700">
              Log Investment
            </button>
          </form>
        </div>

        <div className="md:col-span-2">
          {fyInvestments.length === 0 ? (
            <EmptyState 
              icon={ShieldCheck} 
              title="No investments logged" 
              description={`You haven't logged any 80C investments for FY ${currentFY} yet.`} 
            />
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-right">Amount</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {fyInvestments.map(inv => (
                    <tr key={inv.id}>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-300">{format(inv.date.toDate(), 'dd MMM yyyy')}</td>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-300">
                        <span className="font-medium">{inv.type}</span>
                        {inv.note && <p className="text-xs text-gray-500">{inv.note}</p>}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white text-right">{formatInr(inv.amount)}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleDelete(inv.id)} className="text-rose-500 hover:text-rose-700">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
