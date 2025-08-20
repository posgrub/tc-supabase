import { useState } from 'react';
import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ViewOnlyBanner } from '../../components/ui/ViewOnlyBanner';
import UsersTable from '../../components/users/UsersTable';
import { User } from '../../types/user';
import { PlusIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Users() {
  const { user, userAccess, canView, hasViewOnlyAccess, hasFullAccess } = useAuth();

  if (!user || !userAccess) {
    return null;
  }

  // Check permissions using new helper functions
  const canViewUsers = canView('can_view_users');
  const isViewOnly = hasViewOnlyAccess('can_view_users', 'can_edit_users');
  const hasFullUserAccess = hasFullAccess('can_view_users', 'can_edit_users');

  if (!canViewUsers) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto py-6">
          <Card>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900">Users Management</h2>
              <p className="text-red-500 mt-4">You do not have permission to view users.</p>
            </div>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6">
        <Card>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">Users Management</h2>
            
            {/* Show view-only banner if user has view-only access */}
            {isViewOnly && (
              <ViewOnlyBanner moduleName="Users" className="mt-4 mb-6" />
            )}
            
            <UsersTable canEdit={hasFullUserAccess} />
          </div>
        </Card>
      </div>
    </ProtectedRoute>
  );
} 