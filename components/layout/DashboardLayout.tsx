import { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Building2,
  Settings,
  UserCog,
  Users2,
  Star,
  Ban,
  Briefcase,
  User,
  Clock,
  Settings2,
  LogOut,
} from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const { user, logout } = useAuth();

  const menuItems = [
    { name: 'Users', icon: Users, href: '/dashboard/users' },
    { name: 'Restaurants', icon: Building2, href: '/dashboard/restaurants' },
    { name: 'Restaurant Settings', icon: Settings, href: '/dashboard/restaurant-settings' },
    { name: 'User Restaurant Access', icon: UserCog, href: '/dashboard/user-restaurant-access' },
    { name: 'Labor Groups', icon: Users2, href: '/dashboard/labor-groups' },
    { name: 'Skills', icon: Star, href: '/dashboard/skills' },
    { name: 'Termination Reasons', icon: Ban, href: '/dashboard/termination-reasons' },
    { name: 'Jobs', icon: Briefcase, href: '/dashboard/jobs' },
    { name: 'Employees', icon: User, href: '/dashboard/employees' },
    { name: 'Time Cards', icon: Clock, href: '/dashboard/timecards' },
    { name: 'General Settings', icon: Settings2, href: '/dashboard/general-settings' },
  ];

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800">Time Clock</h1>
          <p className="text-sm text-gray-500">Management System</p>
        </div>
        
        {/* Navigation */}
        <nav className="mt-6">
          <div className="px-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = router.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-gray-100 text-gray-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* User Info & Logout */}
        <div className="absolute bottom-0 w-64 p-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-900">{user?.user_email}</p>
            <button
              onClick={handleLogout}
              className="mt-2 w-full px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
} 