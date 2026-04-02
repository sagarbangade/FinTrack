import { collection, doc, setDoc, getDoc, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Income } from '../types';

export const getIncomeRef = (uid: string) => collection(db, `users/${uid}/income`);

export const setIncome = async (uid: string, monthYear: string, salary: number, otherIncome: number) => {
  const ref = doc(db, `users/${uid}/income/${monthYear}`);
  return setDoc(ref, {
    monthYear,
    salary,
    otherIncome,
    createdAt: Timestamp.now()
  });
};
