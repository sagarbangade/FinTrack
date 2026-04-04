import { Timestamp } from 'firebase/firestore';

export interface Account {
  id: string;
  name: string;
  type: 'bank' | 'credit' | 'cash' | 'wallet';
  initialBalance: number;
}

export interface Expense {
  id: string;
  date: Timestamp;
  amount: number;
  category: string;
  note: string;
  paymentMode: string; // Legacy support
  accountId?: string; // New: which account this transaction belongs to
  toAccountId?: string; // New: for transfers
  personName?: string; // New: for lent/borrowed
  expectedReturnDate?: Timestamp; // New: for lent/borrowed
  isShared: boolean;
  sharedPeople: number;
  myShare: number;
  isNeed: boolean;
  createdAt: Timestamp;
  type?: 'expense' | 'income' | 'transfer' | 'lent' | 'borrowed';
}

export interface RecurringExpense {
  id: string;
  name: string;
  amount: number;
  category: string;
  paymentMode: string;
  accountId?: string;
  dayOfMonth: number;
  isActive: boolean;
  autoLog: boolean;
}

export interface Income {
  id?: string;
  monthYear: string; // e.g., "2024-04"
  salary: number;
  otherIncome: number;
  createdAt: Timestamp;
}

export interface Budget {
  id: string;
  category: string;
  amount: number;
  monthYear: string; // e.g., "2024-04"
}

export interface Investment {
  id: string;
  date: Timestamp;
  type: string;
  amount: number;
  note: string;
  financialYear: string; // e.g., "2024-2025"
  createdAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  emoji: string;
  isNeed: boolean;
}

export interface UserSettings {
  salaryDay: number;
  categories: Category[];
  incomeCategories?: Category[];
  accounts?: Account[];
  paymentModes?: string[];
  geminiApiKey?: string;
  darkMode: boolean;
}
