import { collection, doc, setDoc, deleteDoc, updateDoc, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Investment } from '../types';

export const getInvestmentsRef = (uid: string) => collection(db, `users/${uid}/investments`);

export const addInvestment = async (uid: string, investment: Omit<Investment, 'id' | 'createdAt'>) => {
  const ref = getInvestmentsRef(uid);
  return addDoc(ref, {
    ...investment,
    createdAt: Timestamp.now()
  });
};

export const deleteInvestment = async (uid: string, id: string) => {
  const ref = doc(db, `users/${uid}/investments/${id}`);
  return deleteDoc(ref);
};
