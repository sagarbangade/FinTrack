import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserSettings, Account } from '../types';

interface SettingsState {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
}

const defaultCategories = [
  { id: '1', name: 'Food', emoji: '🍔', isNeed: true },
  { id: '2', name: 'Rent', emoji: '🏠', isNeed: true },
  { id: '3', name: 'Transport', emoji: '🚗', isNeed: true },
  { id: '4', name: 'Entertainment', emoji: '🎬', isNeed: false },
  { id: '5', name: 'Shopping', emoji: '🛍️', isNeed: false },
  { id: '6', name: 'Health', emoji: '💊', isNeed: true },
  { id: '7', name: 'Utilities', emoji: '⚡', isNeed: true },
  { id: '8', name: 'Subscriptions', emoji: '📱', isNeed: false },
  { id: '9', name: 'EMI', emoji: '🏦', isNeed: true },
  { id: '10', name: 'Investment', emoji: '💰', isNeed: true },
  { id: '11', name: 'Credit Card Bill', emoji: '💳', isNeed: true },
  { id: '12', name: 'Other', emoji: '📦', isNeed: false },
];

const defaultIncomeCategories = [
  { id: 'inc1', name: 'Salary', emoji: '💰', isNeed: false },
  { id: 'inc2', name: 'Freelance', emoji: '💻', isNeed: false },
  { id: 'inc3', name: 'Investments', emoji: '📈', isNeed: false },
  { id: 'inc4', name: 'Refund', emoji: '💸', isNeed: false },
  { id: 'inc5', name: 'Other', emoji: '💵', isNeed: false }
];

const defaultAccounts: Account[] = [
  { id: 'acc1', name: 'Cash', type: 'cash', initialBalance: 0 },
  { id: 'acc2', name: 'Bank Account', type: 'bank', initialBalance: 0 },
];

const defaultPaymentModes = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash'];

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: {
        salaryDay: 1,
        categories: defaultCategories,
        incomeCategories: defaultIncomeCategories,
        accounts: defaultAccounts,
        paymentModes: defaultPaymentModes,
        darkMode: true,
      },
      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
    }),
    {
      name: 'expense-tracker-settings',
    }
  )
);
