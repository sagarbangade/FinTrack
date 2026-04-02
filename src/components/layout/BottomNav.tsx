import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Receipt, PieChart, Wallet, MoreHorizontal } from 'lucide-react';

export const BottomNav = () => {
  const location = useLocation();

  const links = [
    { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Txns', path: '/transactions', icon: Receipt },
    { name: 'Accounts', path: '/accounts', icon: Wallet },
    { name: 'Budget', path: '/budget', icon: PieChart },
    { name: 'More', path: '/settings', icon: MoreHorizontal },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 pb-safe z-50">
      <div className="flex justify-around items-center h-16">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path || (link.name === 'More' && location.pathname === '/investments');
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{link.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
