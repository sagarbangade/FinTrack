import { create } from 'zustand';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Expense, RecurringExpense, Income, Investment } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

interface ExpenseState {
  expenses: Expense[];
  recurring: RecurringExpense[];
  income: Income[];
  investments: Investment[];
  loading: boolean;
  unsubscribeExpenses: (() => void) | null;
  unsubscribeRecurring: (() => void) | null;
  unsubscribeIncome: (() => void) | null;
  unsubscribeInvestments: (() => void) | null;
  initListeners: (uid: string) => void;
  clearListeners: () => void;
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  recurring: [],
  income: [],
  investments: [],
  loading: true,
  unsubscribeExpenses: null,
  unsubscribeRecurring: null,
  unsubscribeIncome: null,
  unsubscribeInvestments: null,

  initListeners: (uid: string) => {
    get().clearListeners();
    set({ loading: true });

    const expensesPath = `users/${uid}/expenses`;
    const expensesQuery = query(collection(db, expensesPath), orderBy('date', 'desc'));
    const unsubExp = onSnapshot(expensesQuery, (snapshot) => {
      const expenses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Expense));
      set({ expenses, loading: false });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, expensesPath);
    });

    const recurringPath = `users/${uid}/recurring`;
    const unsubRec = onSnapshot(collection(db, recurringPath), (snapshot) => {
      const recurring = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RecurringExpense));
      set({ recurring });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, recurringPath);
    });

    const incomePath = `users/${uid}/income`;
    const unsubInc = onSnapshot(collection(db, incomePath), (snapshot) => {
      const income = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Income));
      set({ income });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, incomePath);
    });

    const investmentsPath = `users/${uid}/investments`;
    const unsubInv = onSnapshot(collection(db, investmentsPath), (snapshot) => {
      const investments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Investment));
      set({ investments });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, investmentsPath);
    });

    set({
      unsubscribeExpenses: unsubExp,
      unsubscribeRecurring: unsubRec,
      unsubscribeIncome: unsubInc,
      unsubscribeInvestments: unsubInv
    });
  },

  clearListeners: () => {
    const { unsubscribeExpenses, unsubscribeRecurring, unsubscribeIncome, unsubscribeInvestments } = get();
    if (unsubscribeExpenses) unsubscribeExpenses();
    if (unsubscribeRecurring) unsubscribeRecurring();
    if (unsubscribeIncome) unsubscribeIncome();
    if (unsubscribeInvestments) unsubscribeInvestments();
    set({
      unsubscribeExpenses: null,
      unsubscribeRecurring: null,
      unsubscribeIncome: null,
      unsubscribeInvestments: null,
      expenses: [],
      recurring: [],
      income: [],
      investments: []
    });
  }
}));
