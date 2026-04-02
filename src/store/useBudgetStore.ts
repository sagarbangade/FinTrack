import { create } from 'zustand';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Budget } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrorHandler';

interface BudgetState {
  budgets: Budget[];
  unsubscribeBudgets: (() => void) | null;
  initListeners: (uid: string, monthYear: string) => void;
  clearListeners: () => void;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
  unsubscribeBudgets: null,

  initListeners: (uid: string, monthYear: string) => {
    get().clearListeners();

    const path = `users/${uid}/budgets/${monthYear}/categories`;
    const unsub = onSnapshot(collection(db, path), (snapshot) => {
      const budgets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Budget));
      set({ budgets });
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    set({ unsubscribeBudgets: unsub });
  },

  clearListeners: () => {
    const { unsubscribeBudgets } = get();
    if (unsubscribeBudgets) unsubscribeBudgets();
    set({ unsubscribeBudgets: null, budgets: [] });
  }
}));
