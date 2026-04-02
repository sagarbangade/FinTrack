import React, { useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { Plus, Trash2, Tag } from 'lucide-react';
import { toast } from 'react-hot-toast';

export const CategoryManager = () => {
  const { settings, updateSettings } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('📌');
  const [newCatIsNeed, setNewCatIsNeed] = useState(false);

  const categories = activeTab === 'expense' ? settings.categories : (settings.incomeCategories || []);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      toast.error('Category name is required');
      return;
    }

    const newCategory = {
      id: Date.now().toString(),
      name: newCatName.trim(),
      emoji: newCatEmoji || '📌',
      isNeed: activeTab === 'expense' ? newCatIsNeed : false,
    };

    if (activeTab === 'expense') {
      updateSettings({ categories: [...settings.categories, newCategory] });
    } else {
      updateSettings({ incomeCategories: [...(settings.incomeCategories || []), newCategory] });
    }

    setNewCatName('');
    setNewCatEmoji('📌');
    setNewCatIsNeed(false);
    toast.success('Category added successfully');
  };

  const handleDeleteCategory = (id: string) => {
    if (activeTab === 'expense') {
      updateSettings({ categories: settings.categories.filter(c => c.id !== id) });
    } else {
      updateSettings({ incomeCategories: (settings.incomeCategories || []).filter(c => c.id !== id) });
    }
    toast.success('Category deleted');
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-6 space-y-6">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
        <Tag className="w-5 h-5 text-indigo-500" />
        Manage Categories
      </h2>

      <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
        <button
          onClick={() => setActiveTab('expense')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-colors ${activeTab === 'expense' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
        >
          Expense Categories
        </button>
        <button
          onClick={() => setActiveTab('income')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-lg transition-colors ${activeTab === 'income' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
        >
          Income Categories
        </button>
      </div>

      <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
        <div className="w-full sm:w-auto">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Emoji</label>
          <input
            type="text"
            value={newCatEmoji}
            onChange={(e) => setNewCatEmoji(e.target.value)}
            className="w-16 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-center"
            maxLength={2}
          />
        </div>
        <div className="flex-1 w-full">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Category Name</label>
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="e.g. Coffee"
            className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
          />
        </div>
        {activeTab === 'expense' && (
          <div className="flex items-center h-10 px-2">
            <input
              type="checkbox"
              id="isNeed"
              checked={newCatIsNeed}
              onChange={(e) => setNewCatIsNeed(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
            />
            <label htmlFor="isNeed" className="ml-2 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">Is Need?</label>
          </div>
        )}
        <button
          type="submit"
          className="w-full sm:w-auto bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 h-10"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
        {categories.map(cat => (
          <div key={cat.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 rounded-xl">
            <div className="flex items-center gap-3">
              <span className="text-xl">{cat.emoji}</span>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{cat.name}</p>
                {activeTab === 'expense' && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">{cat.isNeed ? 'Need' : 'Want'}</p>
                )}
              </div>
            </div>
            <button
              onClick={() => handleDeleteCategory(cat.id)}
              className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
