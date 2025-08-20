import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

interface RestaurantContextType {
  currentRestaurantId: number | null;
  setCurrentRestaurantId: (id: number | null) => void;
}

const RestaurantContext = createContext<RestaurantContextType>({
  currentRestaurantId: null,
  setCurrentRestaurantId: () => {},
});

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [currentRestaurantId, setCurrentRestaurantId] = useState<number | null>(null);
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    // Fetch first restaurant on mount
    const fetchFirstRestaurant = async () => {
      try {
        const response = await api.get('/restaurants');
        if (response.data && response.data.length > 0) {
          setCurrentRestaurantId(response.data[0].restaurant_id);
          // Store in localStorage for persistence
          localStorage.setItem('currentRestaurantId', response.data[0].restaurant_id.toString());
        }
      } catch (error) {
        console.error('Error fetching restaurants:', error);
      }
    };

    // Only fetch if we don't have a stored restaurant and user is authenticated
    const storedRestaurantId = localStorage.getItem('currentRestaurantId');
    if (!authLoading && user) {
      if (!storedRestaurantId) {
        fetchFirstRestaurant();
      } else {
        setCurrentRestaurantId(parseInt(storedRestaurantId, 10));
      }
    }
  }, [authLoading, user]);

  return (
    <RestaurantContext.Provider value={{ currentRestaurantId, setCurrentRestaurantId }}>
      {children}
    </RestaurantContext.Provider>
  );
}

export const useRestaurant = () => useContext(RestaurantContext); 