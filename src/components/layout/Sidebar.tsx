import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Receipt, PieChart, PiggyBank, TrendingUp, Settings, Wallet } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';

export const Sidebar = () => {
  const location = useLocation();
  const { user } = useAuthStore();

  const links = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Transactions', path: '/transactions', icon: Receipt },
    { name: 'Accounts', path: '/accounts', icon: Wallet },
    { name: 'Budget', path: '/budget', icon: PieChart },
    { name: 'Savings', path: '/savings', icon: PiggyBank },
    { name: 'Investments', path: '/investments', icon: TrendingUp },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 h-screen sticky top-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">FinTrack India</h1>
      </div>
      
      <div className="px-4 pb-6 flex items-center gap-3 border-b border-gray-200 dark:border-gray-800 mb-4">
        {user?.photoURL ? (
          <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
            {user?.displayName?.charAt(0) || 'U'}
          </div>
        )}
        <div className="overflow-hidden">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{user?.displayName}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive 
                  ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400' 
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              {link.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
