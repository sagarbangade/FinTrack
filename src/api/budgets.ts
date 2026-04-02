import { collection, doc, setDoc, deleteDoc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Budget } from '../types';

export const getBudgetsRef = (uid: string, monthYear: string) => collection(db, `users/${uid}/budgets/${monthYear}/categories`);

export const setBudget = async (uid: string, monthYear: string, category: string, amount: number) => {
  const ref = doc(db, `users/${uid}/budgets/${monthYear}/categories/${category}`);
  return setDoc(ref, { category, amount, monthYear });
};

export const deleteBudget = async (uid: string, monthYear: string, category: string) => {
  const ref = doc(db, `users/${uid}/budgets/${monthYear}/categories/${category}`);
  return deleteDoc(ref);
};
