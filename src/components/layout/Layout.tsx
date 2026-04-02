import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { useAuthStore } from '../../store/useAuthStore';
import { useExpenseStore } from '../../store/useExpenseStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { QuickAddExpense } from '../QuickAddExpense';

export const Layout = () => {
  const { user } = useAuthStore();
  const { initListeners, clearListeners } = useExpenseStore();
  const { settings } = useSettingsStore();

  useEffect(() => {
    if (user) {
      initListeners(user.uid);
    }
    return () => {
      clearListeners();
    };
  }, [user, initListeners, clearListeners]);

  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.darkMode]);

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans">
      <Sidebar />
      <main className="flex-1 pb-20 md:pb-0 overflow-x-hidden">
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          <Outlet />
        </div>
      </main>
      <BottomNav />
      <QuickAddExpense />
    </div>
  );
};
