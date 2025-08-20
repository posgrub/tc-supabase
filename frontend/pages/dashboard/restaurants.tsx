import React from 'react';
import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { Card } from '../../components/ui/Card';
import { RestaurantsTable } from '../../components/restaurants/RestaurantsTable';
import { useAuth } from '../../context/AuthContext';

export default function Restaurants() {
  const { user, userAccess } = useAuth();

  if (!user || !userAccess) {
    return null;
  }

  // Check if user has permission to view restaurants
  const canViewRestaurants = userAccess.can_view_restaurants || userAccess.can_edit_restaurants || user.is_super_admin;
  const canEditRestaurants = userAccess.can_edit_restaurants || user.is_super_admin;

  if (!canViewRestaurants) {
    return (
      <ProtectedRoute>
        <div className="space-y-6">
          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900">Restaurants Management</h2>
              <p className="text-red-500 mt-4">You do not have permission to view restaurants.</p>
            </div>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <Card>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">Restaurants Management</h2>
            {!canEditRestaurants && (
              <p className="text-yellow-600 mt-2">You have view-only access. Contact an administrator for edit permissions.</p>
            )}
            <RestaurantsTable canEdit={canEditRestaurants} />
          </div>
        </Card>
      </div>
    </ProtectedRoute>
  );
} 