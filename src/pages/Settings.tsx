import { useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useAuthStore } from '../store/useAuthStore';
import { LogOut, User, Moon, Sun, Download } from 'lucide-react';
import { exportToCsv } from '../utils/csvExport';
import { useExpenseStore } from '../store/useExpenseStore';
import { toast } from 'react-hot-toast';
import { CategoryManager } from '../components/CategoryManager';

export default function Settings() {
  const { settings, updateSettings } = useSettingsStore();
  const { user, logout } = useAuthStore();
  const { expenses } = useExpenseStore();
  const [apiKey, setApiKey] = useState(settings.geminiApiKey || '');

  const handleSaveApiKey = () => {
    updateSettings({ geminiApiKey: apiKey });
    toast.success('API Key saved to local storage.');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-24 md:pb-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-500" />
          Profile
        </h2>
        <div className="flex items-center gap-4 mb-6">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="w-16 h-16 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-xl font-bold">
              {user?.displayName?.charAt(0) || 'U'}
            </div>
          )}
          <div>
            <p className="text-lg font-medium text-gray-900 dark:text-white">{user?.displayName}</p>
            <p className="text-gray-500 dark:text-gray-400">{user?.email}</p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-50 dark:hover:bg-rose-900/30 px-4 py-2 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      <CategoryManager />

      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 space-y-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Preferences</h2>
        
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-900 dark:text-white">Dark Mode</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Toggle dark theme</p>
          </div>
          <button 
            onClick={() => updateSettings({ darkMode: !settings.darkMode })}
            className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
          >
            {settings.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-800 pt-6">
          <p className="font-medium text-gray-900 dark:text-white mb-2">Gemini API Key</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Required for AI insights. Stored locally in your browser.</p>
          <div className="flex gap-2">
            <input 
              type="password" 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="flex-1 px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
            <button 
              onClick={handleSaveApiKey}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              Save
            </button>
          </div>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-800 pt-6">
          <p className="font-medium text-gray-900 dark:text-white mb-2">Data Export</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Download all your transactions as a CSV file.</p>
          <button 
            onClick={() => exportToCsv(expenses, 'fintrack-export.csv')}
            className="flex items-center gap-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
