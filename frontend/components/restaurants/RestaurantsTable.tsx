import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { AddButton, EditButton, DeleteButton } from '../ui/PermissionButton';
import { toast } from 'react-hot-toast';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { RestaurantForm } from './RestaurantForm';
import { useAuth } from '../../context/AuthContext';

interface Restaurant {
  restaurant_id: number;
  restaurant_name: string;
  created_at: string;
  updated_at: string;
}

interface RestaurantsTableProps {
  canEdit: boolean;
}

export function RestaurantsTable({ canEdit }: RestaurantsTableProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [restaurantToDelete, setRestaurantToDelete] = useState<Restaurant | null>(null);
  const { canView } = useAuth();

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/restaurants', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch restaurants');
      }

      const data = await response.json();
      setRestaurants(data);
    } catch (err: any) {
      console.error('Error fetching restaurants:', err);
      setError(err.message || 'Failed to fetch restaurants');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (restaurant: Restaurant) => {
    if (!canEdit) return;
    setSelectedRestaurant(restaurant);
    setIsFormOpen(true);
  };

  const handleDelete = (restaurant: Restaurant) => {
    if (!canEdit) return;
    setRestaurantToDelete(restaurant);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: any) => {
    try {
      const url = selectedRestaurant 
        ? `/api/restaurants/${selectedRestaurant.restaurant_id}` 
        : '/api/restaurants';
      
      const method = selectedRestaurant ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to save restaurant');
      }

      toast.success(selectedRestaurant ? 'Restaurant updated successfully' : 'Restaurant created successfully');
      setIsFormOpen(false);
      setSelectedRestaurant(null);
      fetchRestaurants();
    } catch (err: any) {
      console.error('Error saving restaurant:', err);
      toast.error(err.message || 'Failed to save restaurant');
    }
  };

  const handleConfirmDelete = async () => {
    if (!restaurantToDelete) return;

    try {
      const response = await fetch(`/api/restaurants/${restaurantToDelete.restaurant_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete restaurant');
      }

      toast.success('Restaurant deleted successfully');
      setIsDeleteDialogOpen(false);
      setRestaurantToDelete(null);
      fetchRestaurants();
    } catch (err: any) {
      console.error('Error deleting restaurant:', err);
      toast.error(err.message || 'Failed to delete restaurant');
    }
  };

  if (loading) return <div className="text-center py-4">Loading...</div>;
  if (error) return <div className="text-center py-4 text-red-500">{error}</div>;

  // Check if user has view permission for restaurants
  if (!canView('can_view_restaurants')) {
    return (
      <div className="text-center py-8">
        <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
        <div className="text-gray-600">You don't have permission to view restaurants.</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Restaurants</h1>
        {canEdit && (
          <AddButton
            viewPermission="can_view_restaurants"
            editPermission="can_edit_restaurants"
            onClick={() => {
              setSelectedRestaurant(null);
              setIsFormOpen(true);
            }}
            disabledTooltip="You need edit permissions to add restaurants"
          />
        )}
      </div>

      <div className="border rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated At</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {restaurants.map((restaurant) => (
              <tr key={restaurant.restaurant_id}>
                <td className="px-6 py-4 whitespace-nowrap">{restaurant.restaurant_name}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {new Date(restaurant.created_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {new Date(restaurant.updated_at).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex space-x-2">
                    {canEdit && (
                      <>
                        <EditButton
                          viewPermission="can_view_restaurants"
                          editPermission="can_edit_restaurants"
                          onClick={() => handleEdit(restaurant)}
                          disabledTooltip="You need edit permissions to edit restaurants"
                        />
                        <DeleteButton
                          viewPermission="can_view_restaurants"
                          editPermission="can_edit_restaurants"
                          onClick={() => handleDelete(restaurant)}
                          disabledTooltip="You need edit permissions to delete restaurants"
                        />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <RestaurantForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedRestaurant(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={selectedRestaurant ? {
          restaurant_id: selectedRestaurant.restaurant_id,
          restaurant_name: selectedRestaurant.restaurant_name
        } : undefined}
      />

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setRestaurantToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Restaurant"
        message={`Are you sure you want to delete ${restaurantToDelete?.restaurant_name}? This action cannot be undone.`}
      />
    </div>
  );
} 