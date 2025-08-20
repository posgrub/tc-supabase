import { ReactNode, useState, useEffect } from 'react';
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
  FileText,
} from 'lucide-react';

interface RestaurantSettings {
  payroll_type: 'Continuous' | 'BiMonthly';
  continuous_start_date: string;
  continuous_length: number;
  bi_monthly_start_date: number;
  bi_monthly_end_date: number;
  bi_monthly_day_of_week: string;
  time_zone: string;
}

interface Restaurant {
  restaurant_id: number;
  restaurant_name: string;
  restaurant_settings: RestaurantSettings;
}

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const { user, restaurant, userAccess, logout, switchRestaurant } = useAuth();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [payPeriod, setPayPeriod] = useState<string>('');
  const [restaurantSettings, setRestaurantSettings] = useState<RestaurantSettings | null>(null);

  // Fetch restaurant settings
  const fetchRestaurantSettings = async (restaurantId: number) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/restaurant-settings/${restaurantId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch restaurant settings');
      }

      const settings = await response.json();
      setRestaurantSettings(settings);
    } catch (error) {
      console.error('Error fetching restaurant settings:', error);
    }
  };

  // Effect to fetch settings when restaurant changes
  useEffect(() => {
    if (restaurant?.restaurant_id) {
      fetchRestaurantSettings(restaurant.restaurant_id);
    }
  }, [restaurant]);

  // Update current time based on restaurant timezone
  const updateCurrentTime = () => {
    if (!restaurantSettings?.time_zone) return;
    
    const timeZone = restaurantSettings.time_zone.replace('_', '/');
    const now = new Date();
    setCurrentTime(now.toLocaleTimeString('en-US', { 
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }));
  };

  // Calculate pay period based on restaurant settings
  const calculatePayPeriod = () => {
    if (!restaurantSettings) return '';

    const settings = restaurantSettings;
    const today = new Date();
    
    if (settings.payroll_type === 'Continuous') {
      const startDate = new Date(settings.continuous_start_date || '');
      const length = settings.continuous_length || 7;
      
      // Find the current period start date
      while (startDate <= today) {
        startDate.setDate(startDate.getDate() + length);
      }
      startDate.setDate(startDate.getDate() - length);
      
      // Calculate end date
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + length - 1);
      
      return `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
    } else {
      // BiMonthly pay period logic
      const startDay = settings.bi_monthly_start_date || 1;
      const endDay = settings.bi_monthly_end_date || 15;
      const currentDay = today.getDate();
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      
      let periodStart, periodEnd;
      
      if (currentDay >= startDay && currentDay <= endDay) {
        // First half of month
        periodStart = new Date(currentYear, currentMonth, startDay);
        periodEnd = new Date(currentYear, currentMonth, endDay);
      } else {
        // Second half of month
        periodStart = new Date(currentYear, currentMonth, endDay + 1);
        periodEnd = new Date(currentYear, currentMonth + 1, startDay - 1);
      }
      
      return `${periodStart.toLocaleDateString()} - ${periodEnd.toLocaleDateString()}`;
    }
  };

  // Effect for updating time and pay period
  useEffect(() => {
    if (!restaurantSettings) return;

    // Initial updates
    updateCurrentTime();
    setPayPeriod(calculatePayPeriod());

    // Update time every minute
    const timeInterval = setInterval(updateCurrentTime, 60000);

    // Update pay period at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const timeUntilMidnight = tomorrow.getTime() - now.getTime();

    const midnightTimeout = setTimeout(() => {
      setPayPeriod(calculatePayPeriod());
      // Set up daily updates
      const dailyInterval = setInterval(() => {
        setPayPeriod(calculatePayPeriod());
      }, 24 * 60 * 60 * 1000);

      return () => clearInterval(dailyInterval);
    }, timeUntilMidnight);

    return () => {
      clearInterval(timeInterval);
      clearTimeout(midnightTimeout);
    };
  }, [restaurantSettings]);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const response = await fetch('/api/restaurants', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch restaurants');
        }
        
        const data = await response.json();
        setRestaurants(data);
      } catch (error) {
        console.error('Error fetching restaurants:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchRestaurants();
    }
  }, [user]);

  // Add debug logging
  useEffect(() => {
    console.log('Restaurant data:', restaurant);
    console.log('Current Time:', currentTime);
    console.log('Pay Period:', payPeriod);
  }, [restaurant, currentTime, payPeriod]);

  const handleRestaurantChange = (restaurantId: string) => {
    const selectedRestaurant = restaurants.find(r => r.restaurant_id.toString() === restaurantId);
    if (selectedRestaurant) {
      switchRestaurant(selectedRestaurant);
    }
  };

  const menuItems = [
    { 
      name: 'Users', 
      icon: Users, 
      href: '/dashboard/users', 
      viewPermission: 'can_view_users',
      editPermission: 'can_edit_users'
    },
    { 
      name: 'Restaurants', 
      icon: Building2, 
      href: '/dashboard/restaurants', 
      viewPermission: 'can_view_restaurants',
      editPermission: 'can_edit_restaurants'
    },
    { 
      name: 'Restaurant Settings', 
      icon: Settings, 
      href: '/dashboard/restaurant-settings', 
      viewPermission: 'can_view_restaurant_settings',
      editPermission: 'can_edit_restaurant_settings'
    },
    { 
      name: 'User Restaurant Access', 
      icon: UserCog, 
      href: '/dashboard/user-restaurant-access', 
      viewPermission: 'can_view_user_restaurant_settings',
      editPermission: 'can_edit_user_restaurant_settings'
    },
    { 
      name: 'Labor Groups', 
      icon: Users, 
      href: '/dashboard/labor-groups', 
      viewPermission: 'can_view_labor',
      editPermission: 'can_edit_labor'
    },
    { 
      name: 'Skills', 
      icon: Star, 
      href: '/dashboard/skills', 
      viewPermission: 'can_view_skills',
      editPermission: 'can_edit_skills'
    },
    { 
      name: 'Termination Reasons', 
      icon: Ban, 
      href: '/dashboard/termination-reasons', 
      viewPermission: 'can_view_termination_reasons',
      editPermission: 'can_edit_termination_reasons'
    },
    { 
      name: 'Jobs', 
      icon: Briefcase, 
      href: '/dashboard/jobs', 
      viewPermission: 'can_view_jobs',
      editPermission: 'can_edit_jobs'
    },
    { 
      name: 'Employees', 
      icon: User, 
      href: '/dashboard/employees', 
      viewPermission: 'can_view_employees',
      editPermission: 'can_edit_employees'
    },
    { 
      name: 'Time Cards', 
      icon: Clock, 
      href: '/dashboard/timecards', 
      viewPermission: 'can_view_time_cards',
      editPermission: 'can_edit_time_cards'
    },
    { 
      name: 'Punch In/Out', 
      icon: Clock, 
      href: '/dashboard/punch-in-out', 
      viewPermission: 'can_view_punch',
      editPermission: 'can_edit_punch'
    },
    { 
      name: 'Payroll Reports', 
      icon: Briefcase, 
      href: '/dashboard/payroll-reports', 
      viewPermission: 'can_view_payroll_reports',
      editPermission: 'can_edit_payroll_reports'
    },
    { 
      name: 'Time Card Logs', 
      icon: FileText, 
      href: '/dashboard/time-card-logs', 
      viewPermission: 'can_view_audit_logs',
      editPermission: 'can_edit_audit_logs'
    },
    { 
      name: 'General Settings', 
      icon: Settings2, 
      href: '/dashboard/general-settings', 
      viewPermission: 'can_view_general_settings',
      editPermission: 'can_edit_general_settings'
    },
  ];

  // Check if user has permission for a menu item
  const hasPermission = (viewPermission: string, editPermission: string) => {
    // Super admin can access everything
    if (user?.is_super_admin) {
      return { canView: true, canEdit: true };
    }
    // Check if user has the required permissions
    return {
      // For view access, we only need view permission
      canView: userAccess && userAccess[viewPermission as keyof typeof userAccess],
      // For edit access, we need edit permission
      canEdit: userAccess && userAccess[editPermission as keyof typeof userAccess]
    };
  };

  // Show all menu items but grey out those without permission
  const visibleMenuItems = menuItems.map(item => {
    const permissions = hasPermission(item.viewPermission, item.editPermission);
    return {
      ...item,
      // Only need view permission to access the page
      hasPermission: userAccess && userAccess[item.viewPermission as keyof typeof userAccess] || user?.is_super_admin,
      canEdit: userAccess && userAccess[item.editPermission as keyof typeof userAccess] || user?.is_super_admin
    };
  });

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
          
          {/* User Permission Status */}
          <div className="mt-3 p-2 bg-gray-50 rounded-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">
                {user?.is_super_admin ? 'Super Admin' : 'User Access'}
              </span>
              {!user?.is_super_admin && (
                <span className="text-xs text-gray-500">
                  {userAccess ? 'Limited Permissions' : 'No Permissions'}
                </span>
              )}
            </div>
            {!user?.is_super_admin && userAccess && (
              <div className="mt-1 text-xs text-gray-500">
                {Object.values(userAccess).filter(Boolean).length} permissions granted
              </div>
            )}
          </div>
          
          {/* Time and Pay Period Display */}
          <div className="mt-4 space-y-2">
            {restaurantSettings && (
              <>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Current Time:</span> {currentTime}
                </div>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Pay Period:</span> {payPeriod}
                </div>
              </>
            )}
          </div>

          <div className="mt-4">
            {user && restaurants.length > 0 && (
              <select
                value={restaurant?.restaurant_id?.toString() || ''}
                onChange={(e) => handleRestaurantChange(e.target.value)}
                className="w-full pl-3 pr-10 py-2 text-sm border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 rounded-md bg-white"
              >
                <option value="" disabled>Select a restaurant</option>
                {restaurants.map((r) => (
                  <option key={r.restaurant_id} value={r.restaurant_id.toString()}>
                    {r.restaurant_name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {restaurant && (
            <p className="text-sm font-medium text-blue-600 mt-2">
              Current: {restaurant.restaurant_name}
            </p>
          )}
          <p className="text-sm text-gray-500 mt-2">Management System</p>
        </div>
        
        {/* Navigation */}
        <nav className="mt-6">
          <div className="px-4 space-y-1">
            {visibleMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = router.pathname === item.href;
              const isDisabled = !item.hasPermission;
              
              const linkClasses = `
                flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors
                ${isDisabled 
                  ? 'text-gray-400 cursor-not-allowed opacity-50' 
                  : isActive
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }
              `;

              const iconClasses = `w-5 h-5 mr-3 ${isDisabled ? 'opacity-50' : ''}`;

              if (isDisabled) {
                return (
                  <div
                    key={item.name}
                    className={linkClasses}
                    title={`You don't have permission to access ${item.name}. Contact your administrator.`}
                  >
                    <Icon className={iconClasses} />
                    {item.name}
                    <span className="ml-auto text-xs text-gray-400">🔒</span>
                  </div>
                );
              }

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={linkClasses}
                >
                  <Icon className={iconClasses} />
                  {item.name}
                  {!item.canEdit && (
                    <span className="ml-auto text-xs text-yellow-600">(View)</span>
                  )}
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
        {/* Permission Warning Banner */}
        {(() => {
          const currentMenuItem = visibleMenuItems.find(item => item.href === router.pathname);
          // Only show warning if user doesn't have view permission
          if (currentMenuItem && !userAccess?.[currentMenuItem.viewPermission as keyof typeof userAccess] && !user?.is_super_admin) {
            return (
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-700">
                      <strong>Access Restricted:</strong> You don't have permission to access {currentMenuItem.name}. 
                      Contact your administrator to request access.
                    </p>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}
        
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
} 