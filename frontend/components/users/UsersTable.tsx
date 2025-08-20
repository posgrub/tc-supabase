import { useState, useEffect } from 'react';
import { User } from '../../types/user';
import { Button } from '../ui/Button';
import { AddButton, EditButton, DeleteButton } from '../ui/PermissionButton';
import { Pencil, Trash2 } from 'lucide-react';
import { UserForm } from './UserForm';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

interface UsersTableProps {
  canEdit: boolean;
}

export default function UsersTable({ canEdit }: UsersTableProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const { user, loading: authLoading, canView } = useAuth();

  useEffect(() => {
    if (!authLoading && user) {
      fetchUsers();
    }
  }, [authLoading, user]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }

      const data = await response.json();
      setUsers(data);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: User) => {
    if (!canEdit) return;
    setSelectedUser(user);
    setIsFormOpen(true);
  };

  const handleDelete = (user: User) => {
    if (!canEdit) return;
    setUserToDelete(user);
    setIsDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (formData: any) => {
    try {
      const url = selectedUser 
        ? `/api/users/${selectedUser.id}` 
        : '/api/users';
      
      const method = selectedUser ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to save user');
      }

      toast.success(selectedUser ? 'User updated successfully' : 'User created successfully');
      setIsFormOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err: any) {
      console.error('Error saving user:', err);
      toast.error(err.message || 'Failed to save user');
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;

    try {
      const response = await fetch(`/api/users/${userToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete user');
      }

      toast.success('User deleted successfully');
      setIsDeleteDialogOpen(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: any) {
      console.error('Error deleting user:', err);
      toast.error(err.message || 'Failed to delete user');
    }
  };

  if (loading) return <div className="text-center py-4">Loading...</div>;
  if (error) return <div className="text-center py-4 text-red-500">{error}</div>;

  // Check if user has view permission for users
  if (!canView('can_view_users')) {
    return (
      <div className="text-center py-8">
        <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
        <div className="text-gray-600">You don't have permission to view users.</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Users</h1>
        {/* Only show Add button if user has edit permissions */}
        {canEdit && (
          <AddButton
            viewPermission="can_view_users"
            editPermission="can_edit_users"
            onClick={() => setIsFormOpen(true)}
            disabledTooltip="You need edit permissions to add users"
          />
        )}
      </div>

      <div className="border rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Super Admin</th>
              {/* Only show Actions column if user has edit permissions */}
              {canEdit && (
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className={user.is_super_admin ? 'bg-yellow-50' : ''}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {user.user_email}
                    {user.is_super_admin && (
                      <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                        Super Admin
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">{user.address}</td>
                <td className="px-6 py-4 whitespace-nowrap">{user.phone}</td>
                <td className="px-6 py-4 whitespace-nowrap">{user.is_super_admin ? 'Yes' : 'No'}</td>
                {/* Only show Actions column if user has edit permissions */}
                {canEdit && (
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex space-x-2">
                      <EditButton
                        viewPermission="can_view_users"
                        editPermission="can_edit_users"
                        onClick={() => handleEdit(user)}
                        disabled={user.is_super_admin}
                        disabledTooltip={user.is_super_admin ? "Cannot edit super admin users" : "You need edit permissions to edit users"}
                      />
                      <DeleteButton
                        viewPermission="can_view_users"
                        editPermission="can_edit_users"
                        onClick={() => handleDelete(user)}
                        disabled={user.is_super_admin}
                        disabledTooltip={user.is_super_admin ? "Cannot delete super admin users" : "You need edit permissions to delete users"}
                      />
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Only show forms and dialogs if user has edit permissions */}
      {canEdit && (
        <>
          <UserForm
            isOpen={isFormOpen}
            onClose={() => {
              setIsFormOpen(false);
              setSelectedUser(null);
            }}
            onSubmit={handleFormSubmit}
            initialData={selectedUser}
          />

          <ConfirmDialog
            isOpen={isDeleteDialogOpen}
            onClose={() => {
              setIsDeleteDialogOpen(false);
              setUserToDelete(null);
            }}
            onConfirm={handleConfirmDelete}
            title="Delete User"
            message={`Are you sure you want to delete ${userToDelete?.user_email}? This action cannot be undone.`}
          />
        </>
      )}
    </div>
  );
} 