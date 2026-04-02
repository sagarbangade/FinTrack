import { collection, doc, setDoc, deleteDoc, updateDoc, addDoc, query, orderBy, limit, startAfter, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Expense } from '../types';

export const getExpensesRef = (uid: string) => collection(db, `users/${uid}/expenses`);

export const addExpense = async (uid: string, expense: Omit<Expense, 'id' | 'createdAt'>) => {
  const ref = getExpensesRef(uid);
  return addDoc(ref, {
    ...expense,
    createdAt: Timestamp.now()
  });
};

export const updateExpense = async (uid: string, id: string, data: Partial<Expense>) => {
  const ref = doc(db, `users/${uid}/expenses/${id}`);
  return updateDoc(ref, data);
};

export const deleteExpense = async (uid: string, id: string) => {
  const ref = doc(db, `users/${uid}/expenses/${id}`);
  return deleteDoc(ref);
};
