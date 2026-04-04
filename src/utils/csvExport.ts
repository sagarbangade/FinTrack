import { Expense } from '../types';
import { format } from 'date-fns';

export const exportToCsv = (expenses: Expense[], filename: string) => {
  const headers = ['Date', 'Category', 'Amount', 'My Share', 'Note', 'Payment Mode', 'Is Need', 'Shared'];
  const rows = expenses.map(e => [
    format(e.date.toDate(), 'yyyy-MM-dd'),
    e.category,
    e.amount.toString(),
    (e.myShare ?? e.amount).toString(),
    e.note,
    e.paymentMode,
    e.isNeed ? 'Yes' : 'No',
    e.isShared ? 'Yes' : 'No'
  ]);
  
  const csvContent = [
    headers.join(','),
    ...rows.map(e => e.join(','))
  ].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
