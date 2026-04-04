import React, { useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { Plus, Trash2, Tag } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          Manage Categories
        </CardTitle>
        <CardDescription>Customize your income and expense categories.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'expense' | 'income')} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="expense">Expense Categories</TabsTrigger>
            <TabsTrigger value="income">Income Categories</TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
          <div className="w-full sm:w-20 space-y-2">
            <Label htmlFor="emoji">Emoji</Label>
            <Input
              id="emoji"
              type="text"
              value={newCatEmoji}
              onChange={(e) => setNewCatEmoji(e.target.value)}
              className="text-center"
              maxLength={2}
            />
          </div>
          <div className="flex-1 w-full space-y-2">
            <Label htmlFor="category-name">Category Name</Label>
            <Input
              id="category-name"
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="e.g. Coffee"
            />
          </div>
          {activeTab === 'expense' && (
            <div className="flex items-center space-x-2 h-10">
              <Switch 
                id="is-need" 
                checked={newCatIsNeed}
                onCheckedChange={setNewCatIsNeed}
              />
              <Label htmlFor="is-need" className="whitespace-nowrap">Is Need?</Label>
            </div>
          )}
          <Button type="submit" className="w-full sm:w-auto gap-2">
            <Plus className="w-4 h-4" />
            Add
          </Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center justify-between p-3 bg-muted/50 border rounded-xl hover:bg-muted transition-colors">
              <div className="flex items-center gap-3">
                <span className="text-xl">{cat.emoji}</span>
                <div>
                  <p className="text-sm font-medium">{cat.name}</p>
                  {activeTab === 'expense' && (
                    <Badge variant={cat.isNeed ? "default" : "secondary"} className="mt-1 text-[10px] px-1.5 py-0">
                      {cat.isNeed ? 'Need' : 'Want'}
                    </Badge>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteCategory(cat.id)}
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
