import { useAuth } from '@/context/AuthContext';
import { useState, useEffect } from 'react';
import { Restaurant } from '@/types';
import Link from 'next/link';

export default function Navbar() {
  const { user, restaurant, logout, switchRestaurant } = useAuth();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  // Add loading state from AuthContext
  const { loading: authLoading } = useAuth();

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const response = await fetch('/api/restaurants');
        if (response.ok) {
          const data = await response.json();
          setRestaurants(data);
        }
      } catch (error) {
        console.error('Error fetching restaurants:', error);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user) {
      fetchRestaurants();
    }
  }, [authLoading, user]);

  const handleRestaurantChange = (restaurantId: string) => {
    const selectedRestaurant = restaurants.find(r => r.restaurant_id.toString() === restaurantId);
    if (selectedRestaurant) {
      switchRestaurant(selectedRestaurant);
    }
  };

  return (
    <nav className="bg-white shadow fixed top-0 left-0 right-0 z-50">
      <div className="max-w-full px-4">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard" className="text-xl font-bold text-gray-900 min-w-[120px]">
              Time Clock dfdfd
            </Link>
            {user && restaurants.length > 0 && (
              <select
                value={restaurant?.restaurant_id?.toString() || ''}
                onChange={(e) => handleRestaurantChange(e.target.value)}
                className="w-48 pl-3 pr-10 py-2 text-sm border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 rounded-md bg-white"
              >
                <option value="" disabled>Select a restaurant</option>
                {restaurants.map((r) => (
                  <option key={r.restaurant_id} value={r.restaurant_id.toString()}>
                    {r.restaurant_name}
                  </option>
                ))}
              </select>
            )}
            {restaurant && (
              <span className="text-sm font-medium text-blue-600">
                Current: {restaurant.restaurant_name}
              </span>
            )}
          </div>
          <div className="flex items-center">
            {user && (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-700">{user.user_email}</span>
                <button
                  onClick={logout}
                  className="bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-md text-sm font-medium text-gray-700"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
} 