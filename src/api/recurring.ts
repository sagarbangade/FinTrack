import { collection, doc, setDoc, deleteDoc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { RecurringExpense } from '../types';

export const getRecurringRef = (uid: string) => collection(db, `users/${uid}/recurring`);

export const addRecurring = async (uid: string, recurring: Omit<RecurringExpense, 'id'>) => {
  const ref = getRecurringRef(uid);
  return addDoc(ref, recurring);
};

export const updateRecurring = async (uid: string, id: string, data: Partial<RecurringExpense>) => {
  const ref = doc(db, `users/${uid}/recurring/${id}`);
  return updateDoc(ref, data);
};

export const deleteRecurring = async (uid: string, id: string) => {
  const ref = doc(db, `users/${uid}/recurring/${id}`);
  return deleteDoc(ref);
};
