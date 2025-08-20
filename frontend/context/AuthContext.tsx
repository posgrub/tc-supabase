import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';

interface Restaurant {
  restaurant_id: number;
  restaurant_name: string;
}

interface User {
  id: number;
  user_email: string;
  address: string;
  phone: string;
  is_super_admin: boolean;
  company_id: number;
}

export interface UserRestaurantAccess {
  // Edit permissions
  can_edit_users: boolean;
  can_edit_labor: boolean;
  can_edit_settings: boolean;
  can_edit_skills: boolean;
  can_edit_termination_reasons: boolean;
  can_edit_time_cards: boolean;
  can_edit_employees: boolean;
  can_edit_restaurants: boolean;
  can_edit_restaurant_settings: boolean;
  can_edit_user_restaurant_settings: boolean;
  can_edit_jobs: boolean;
  can_edit_punch: boolean;
  can_edit_payroll_reports: boolean;
  can_edit_general_settings: boolean;
  can_edit_audit_logs: boolean;
  // View permissions
  can_view_users: boolean;
  can_view_labor: boolean;
  can_view_skills: boolean;
  can_view_termination_reasons: boolean;
  can_view_time_cards: boolean;
  can_view_employees: boolean;
  can_view_restaurants: boolean;
  can_view_restaurant_settings: boolean;
  can_view_user_restaurant_settings: boolean;
  can_view_jobs: boolean;
  can_view_punch: boolean;
  can_view_payroll_reports: boolean;
  can_view_general_settings: boolean;
  can_view_audit_logs: boolean;
}

interface AuthContextType {
  user: User | null;
  restaurant: Restaurant | null;
  userAccess: UserRestaurantAccess | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  switchRestaurant: (restaurant: Restaurant) => void;
  // Permission checking functions
  canView: (permission: keyof UserRestaurantAccess) => boolean;
  canEdit: (permission: keyof UserRestaurantAccess) => boolean;
  hasPermission: (viewPermission: keyof UserRestaurantAccess, editPermission?: keyof UserRestaurantAccess) => boolean;
  hasViewOnlyAccess: (viewPermission: keyof UserRestaurantAccess, editPermission: keyof UserRestaurantAccess) => boolean;
  hasFullAccess: (viewPermission: keyof UserRestaurantAccess, editPermission: keyof UserRestaurantAccess) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [userAccess, setUserAccess] = useState<UserRestaurantAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check for token on mount
    const token = localStorage.getItem('token');
    if (token) {
      fetchUser(token);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async (token: string) => {
    try {
      console.log('Fetching user data...');
      const res = await fetch('/api/users/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        throw new Error('Failed to fetch user');
      }

      const data = await res.json();
      console.log('Received user data:', data);
      setUser(data.user);
      setRestaurant(data.restaurant);
      setUserAccess(data.userAccess);
      console.log('Updated context state - User:', data.user);
      console.log('Updated context state - Restaurant:', data.restaurant);
      console.log('Updated context state - UserAccess:', data.userAccess);
    } catch (error) {
      console.error('Error fetching user:', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      console.log('Attempting login for:', email);
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ user_email: email, password }),
      });

      const data = await res.json();
      console.log('Login response:', data);

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      localStorage.setItem('token', data.token);
      console.log('Setting user data:', data.user);
      console.log('Setting restaurant data:', data.restaurant);
      console.log('Setting user access data:', data.userAccess);
      setUser(data.user);
      setRestaurant(data.restaurant);
      setUserAccess(data.userAccess);
      router.push('/dashboard');
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: email,
          password
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      localStorage.setItem('token', data.token);
      setUser(data.user);
      setRestaurant(data.restaurant);
      setUserAccess(data.userAccess);
      router.push('/dashboard');
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setRestaurant(null);
    setUserAccess(null);
    router.push('/');
  };

  const switchRestaurant = (newRestaurant: Restaurant) => {
    setRestaurant(newRestaurant);
    localStorage.setItem('currentRestaurantId', newRestaurant.restaurant_id.toString());
  };

  // Permission checking functions
  const canView = (permission: keyof UserRestaurantAccess): boolean => {
    if (!user || !userAccess) return false;
    if (user.is_super_admin) return true;
    return userAccess[permission] || false;
  };

  const canEdit = (permission: keyof UserRestaurantAccess): boolean => {
    if (!user || !userAccess) return false;
    if (user.is_super_admin) return true;
    return userAccess[permission] || false;
  };

  const hasPermission = (viewPermission: keyof UserRestaurantAccess, editPermission?: keyof UserRestaurantAccess): boolean => {
    if (!user || !userAccess) return false;
    if (user.is_super_admin) return true;
    
    // Check view permission first
    const hasView = userAccess[viewPermission] || false;
    
    // If edit permission is specified, check both view and edit
    if (editPermission) {
      const hasEdit = userAccess[editPermission] || false;
      return hasView && hasEdit;
    }
    
    // If only view permission is specified, return view permission
    return hasView;
  };

  // New helper function for checking if user has view-only access
  const hasViewOnlyAccess = (viewPermission: keyof UserRestaurantAccess, editPermission: keyof UserRestaurantAccess): boolean => {
    if (!user || !userAccess) return false;
    if (user.is_super_admin) return false; // Super admins always have full access
    
    const hasView = userAccess[viewPermission] || false;
    const hasEdit = userAccess[editPermission] || false;
    
    return hasView && !hasEdit; // Has view but no edit
  };

  // New helper function for checking if user has full access (view + edit)
  const hasFullAccess = (viewPermission: keyof UserRestaurantAccess, editPermission: keyof UserRestaurantAccess): boolean => {
    if (!user || !userAccess) return false;
    if (user.is_super_admin) return true;
    
    const hasView = userAccess[viewPermission] || false;
    const hasEdit = userAccess[editPermission] || false;
    
    return hasView && hasEdit;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      restaurant, 
      userAccess, 
      loading, 
      login, 
      register, 
      logout, 
      switchRestaurant,
      canView,
      canEdit,
      hasPermission,
      hasViewOnlyAccess,
      hasFullAccess
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 