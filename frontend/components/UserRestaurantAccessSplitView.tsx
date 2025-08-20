import { useState, useEffect } from 'react';
import type { CheckedState } from '@radix-ui/react-checkbox';
import { Card } from './ui/Card';
import { Checkbox } from './ui/Checkbox';
import { api } from '../utils/api';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface User {
  id: string;
  user_email: string;
  is_super_admin: boolean;
}

interface Restaurant {
  restaurant_id: string;
  restaurant_name: string;
}

interface UserRestaurantAccess {
  access_id: string;
  user_id: string;
  restaurant_id: string;
  can_edit_users: boolean;
  can_edit_labor: boolean;
  can_edit_settings: boolean;
  can_edit_skills: boolean;
  can_edit_termination_reasons: boolean;
  can_edit_time_cards: boolean;
  can_edit_employees: boolean;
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
  can_edit_restaurants: boolean;
  can_edit_restaurant_settings: boolean;
  can_edit_user_restaurant_settings: boolean;
  can_edit_jobs: boolean;
  can_edit_punch: boolean;
  can_edit_payroll_reports: boolean;
  can_edit_general_settings: boolean;
  can_edit_audit_logs: boolean;
  is_assigned: boolean;
}

// Permission pair type
interface PermissionPair {
  viewPermission: string;
  editPermission: string;
  label: string;
}

// Single permission component
const SinglePermissionComponent = ({
  permission,
  label,
  isAssigned,
  selectedUser,
  pendingPermissions,
  access,
  onPermissionChange,
  canEdit,
}: {
  permission: string;
  label: string;
  isAssigned: boolean;
  selectedUser: User | undefined;
  pendingPermissions: Partial<UserRestaurantAccess>;
  access: UserRestaurantAccess | undefined;
  onPermissionChange: (permission: string, checked: boolean) => void;
  canEdit: boolean;
}) => {
  const canEditPermission = selectedUser?.is_super_admin || (pendingPermissions[permission as keyof UserRestaurantAccess] ?? access?.[permission as keyof UserRestaurantAccess] ?? false);

  return (
    <div className="border-b pb-4">
      <div className="flex items-center justify-between">
        <span className={!isAssigned ? 'text-gray-500' : ''}>{label}</span>
        <Checkbox
          checked={Boolean(canEditPermission)}
          onCheckedChange={(checked: CheckedState) => onPermissionChange(permission, checked === true)}
          disabled={selectedUser?.is_super_admin || !isAssigned || !canEdit}
        />
      </div>
    </div>
  );
};

// Permission pairs array
const PERMISSION_PAIRS: PermissionPair[] = [
  { viewPermission: 'can_view_users', editPermission: 'can_edit_users', label: 'Users' },
  { viewPermission: 'can_view_labor', editPermission: 'can_edit_labor', label: 'Labor' },
  { viewPermission: 'can_view_skills', editPermission: 'can_edit_skills', label: 'Skills' },
  { viewPermission: 'can_view_termination_reasons', editPermission: 'can_edit_termination_reasons', label: 'Termination Reasons' },
  { viewPermission: 'can_view_time_cards', editPermission: 'can_edit_time_cards', label: 'Time Cards' },
  { viewPermission: 'can_view_employees', editPermission: 'can_edit_employees', label: 'Employees' },
  { viewPermission: 'can_view_restaurants', editPermission: 'can_edit_restaurants', label: 'Restaurants' },
  { viewPermission: 'can_view_restaurant_settings', editPermission: 'can_edit_restaurant_settings', label: 'Restaurant Settings' },
  { viewPermission: 'can_view_user_restaurant_settings', editPermission: 'can_edit_user_restaurant_settings', label: 'User Restaurant Settings' },
  { viewPermission: 'can_view_jobs', editPermission: 'can_edit_jobs', label: 'Jobs' },
  { viewPermission: 'can_view_punch', editPermission: 'can_edit_punch', label: 'Punch' },
  { viewPermission: 'can_view_payroll_reports', editPermission: 'can_edit_payroll_reports', label: 'Payroll Reports' },
  { viewPermission: 'can_view_general_settings', editPermission: 'can_edit_general_settings', label: 'General Settings' },
  { viewPermission: 'can_view_audit_logs', editPermission: 'can_edit_audit_logs', label: 'Audit Logs' }
];

// Permission pair component
const PermissionPairComponent = ({ 
  pair, 
  isAssigned, 
  selectedUser, 
  pendingPermissions, 
  access, 
  onPermissionChange,
  canEdit
}: { 
  pair: PermissionPair;
  isAssigned: boolean;
  selectedUser: User | undefined;
  pendingPermissions: Partial<UserRestaurantAccess>;
  access: UserRestaurantAccess | undefined;
  onPermissionChange: (permission: string, checked: boolean) => void;
  canEdit: boolean;
}) => {
  const canView = selectedUser?.is_super_admin || (pendingPermissions[pair.viewPermission as keyof UserRestaurantAccess] ?? access?.[pair.viewPermission as keyof UserRestaurantAccess] ?? false);
  
  return (
    <div className="border-b pb-4">
      <div className="flex items-center justify-between">
        <span className={!isAssigned ? 'text-gray-500' : ''}>View {pair.label}</span>
        <Checkbox
          checked={Boolean(canView)}
          onCheckedChange={(checked: CheckedState) => {
            onPermissionChange(pair.viewPermission, checked === true);
            if (checked !== true) {
              onPermissionChange(pair.editPermission, false);
            }
          }}
          disabled={selectedUser?.is_super_admin || !isAssigned || !canEdit}
        />
      </div>
      <div className="ml-6 mt-2 flex items-center justify-between">
        <span className={!isAssigned || !canView ? 'text-gray-500' : ''}>
          Edit {pair.label}
        </span>
        <Checkbox
          checked={Boolean(selectedUser?.is_super_admin || (pendingPermissions[pair.editPermission as keyof UserRestaurantAccess] ?? access?.[pair.editPermission as keyof UserRestaurantAccess] ?? false))}
          onCheckedChange={(checked: CheckedState) => onPermissionChange(pair.editPermission, checked === true)}
          disabled={selectedUser?.is_super_admin || !isAssigned || !canView || !canEdit}
        />
      </div>
    </div>
  );
};

export function UserRestaurantAccessSplitView({ canEdit = false }: { canEdit?: boolean }) {
  const [users, setUsers] = useState<User[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [accessList, setAccessList] = useState<UserRestaurantAccess[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add state for tracking permission changes
  const [pendingPermissions, setPendingPermissions] = useState<{
    can_edit_users?: boolean;
    can_edit_labor?: boolean;
    can_edit_settings?: boolean;
    can_edit_skills?: boolean;
    can_edit_termination_reasons?: boolean;
    can_edit_time_cards?: boolean;
    can_edit_employees?: boolean;
    can_view_users?: boolean;
    can_view_labor?: boolean;
    can_view_skills?: boolean;
    can_view_termination_reasons?: boolean;
    can_view_time_cards?: boolean;
    can_view_employees?: boolean;
    can_view_restaurants?: boolean;
    can_view_restaurant_settings?: boolean;
    can_view_user_restaurant_settings?: boolean;
    can_view_jobs?: boolean;
    can_view_punch?: boolean;
    can_view_payroll_reports?: boolean;
    can_view_general_settings?: boolean;
    can_view_audit_logs?: boolean;
    can_edit_restaurants?: boolean;
    can_edit_restaurant_settings?: boolean;
    can_edit_user_restaurant_settings?: boolean;
    can_edit_jobs?: boolean;
    can_edit_punch?: boolean;
    can_edit_payroll_reports?: boolean;
    can_edit_general_settings?: boolean;
    can_edit_audit_logs?: boolean;
  }>({});

  // Add state for tracking if there are unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Add state for success message
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { user, loading: authLoading } = useAuth();

  // Reset selected restaurant when user changes
  useEffect(() => {
    setSelectedRestaurantId(null);
  }, [selectedUserId]);

  useEffect(() => {
    if (!authLoading && user) {
      fetchData();
    }
  }, [authLoading, user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch users and restaurants in parallel
      const [usersResponse, restaurantsResponse, accessResponse] = await Promise.all([
        api.get('/users'),
        api.get('/restaurants'),
        api.get('/user-restaurant-access')
      ]);

      console.log('Users:', usersResponse.data);
      console.log('Restaurants:', restaurantsResponse.data);
      console.log('Access List:', accessResponse.data);

      setUsers(usersResponse.data);
      setRestaurants(restaurantsResponse.data);
      setAccessList(accessResponse.data);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.response?.data?.error || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  // Add useEffect to log state changes
  useEffect(() => {
    console.log('Selected User ID:', selectedUserId);
    console.log('Current Access List:', accessList);
    if (selectedUserId) {
      const userAccess = accessList.filter(access => access.user_id === selectedUserId);
      console.log('User Access Records:', userAccess);
    }
  }, [selectedUserId, accessList]);

  const handleUserClick = (userId: string) => {
    if (!canEdit) return;
    setSelectedUserId(userId);
    setSelectedRestaurantId(null);
    setSuccessMessage(null);
    setPendingPermissions({});
  };

  const handleRestaurantClick = (restaurantId: string) => {
    if (!canEdit) return;
    setSelectedRestaurantId(restaurantId);
    setSuccessMessage(null);
    setPendingPermissions({});
  };

  // Update the permission change handler
  const handlePermissionChange = (permission: string, checked: boolean) => {
    if (!selectedUserId || !selectedRestaurantId || !canEdit) return;

    const user = users.find(u => String(u.id) === String(selectedUserId));
    if (user?.is_super_admin) {
      alert("Cannot modify super admin permissions");
      return;
    }

    setPendingPermissions(prev => ({
      ...prev,
      [permission]: checked
    }));
    setHasUnsavedChanges(true);
  };

  // Update the handleSavePermissions function
  const handleSavePermissions = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('No authentication token found');
        return;
      }

      const accessRecord = accessList.find(
        access => String(access.user_id) === String(selectedUserId) && 
                 String(access.restaurant_id) === String(selectedRestaurantId)
      );

      if (!accessRecord) {
        setError('Access record not found');
        return;
      }

      await axios.put(
        `${process.env.NEXT_PUBLIC_API_URL}/user-restaurant-access/${accessRecord.access_id}`,
        pendingPermissions,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      // Update the local access list
      setAccessList(accessList.map(access => 
        access.access_id === accessRecord.access_id
          ? { ...access, ...pendingPermissions }
          : access
      ));

      setSuccessMessage('Permissions updated successfully');
      setHasUnsavedChanges(false);
      setPendingPermissions({});

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 3000);

    } catch (error) {
      setError('Error updating permissions');
    }
  };

  // Add cancel handler
  const handleCancelChanges = () => {
    setPendingPermissions({});
    setHasUnsavedChanges(false);
  };

  const handleAssignmentChange = async (userId: string, restaurantId: string, value: boolean) => {
    if (!canEdit) return;
    
    try {
      setError(null);
      
      // Get user info
      const user = users.find(u => String(u.id) === String(userId));
      const restaurant = restaurants.find(r => String(r.restaurant_id) === String(restaurantId));

      // Prevent unassigning restaurants from super admin
      if (user?.is_super_admin && !value) {
        setError("Cannot unassign restaurants from super admin users");
        return;
      }

      const accessRecord = accessList.find(
        access => String(access.user_id) === String(userId) && 
                 String(access.restaurant_id) === String(restaurantId)
      );

      if (value && !accessRecord) {
        const isSuperAdmin = user?.is_super_admin ?? false;
        const response = await api.post('/user-restaurant-access', {
          user_id: userId,
          restaurant_id: restaurantId,
          can_edit_settings: isSuperAdmin,
          can_view_users: isSuperAdmin,
          can_edit_users: isSuperAdmin,
          can_view_labor: isSuperAdmin,
          can_edit_labor: isSuperAdmin,
          can_view_skills: isSuperAdmin,
          can_edit_skills: isSuperAdmin,
          can_view_termination_reasons: isSuperAdmin,
          can_edit_termination_reasons: isSuperAdmin,
          can_view_time_cards: isSuperAdmin,
          can_edit_time_cards: isSuperAdmin,
          can_view_employees: isSuperAdmin,
          can_edit_employees: isSuperAdmin,
          can_view_restaurants: isSuperAdmin,
          can_edit_restaurants: isSuperAdmin,
          can_view_restaurant_settings: isSuperAdmin,
          can_edit_restaurant_settings: isSuperAdmin,
          can_view_user_restaurant_settings: isSuperAdmin,
          can_edit_user_restaurant_settings: isSuperAdmin,
          can_view_jobs: isSuperAdmin,
          can_edit_jobs: isSuperAdmin,
          can_view_punch: isSuperAdmin,
          can_edit_punch: isSuperAdmin,
          can_view_payroll_reports: isSuperAdmin,
          can_edit_payroll_reports: isSuperAdmin,
          can_view_general_settings: isSuperAdmin,
          can_edit_general_settings: isSuperAdmin,
          can_view_audit_logs: isSuperAdmin,
          can_edit_audit_logs: isSuperAdmin,
        });

        if (!response.data) {
          throw new Error('Failed to create access record');
        }

        setSuccessMessage(`Assigned ${restaurant?.restaurant_name} to ${user?.user_email}`);
      } else if (!value && accessRecord) {
        // Delete access record
        const response = await api.delete(`/user-restaurant-access/${accessRecord.access_id}`);
        if (response.status !== 204) {
          throw new Error('Failed to delete access record');
        }
        // Clear selected restaurant if it was the one being unassigned
        if (selectedRestaurantId === restaurantId) {
          setSelectedRestaurantId(null);
        }

        setSuccessMessage(`Unassigned ${restaurant?.restaurant_name} from ${user?.user_email}`);
      }

      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);

      // Refresh the data
      await fetchData();
    } catch (err: any) {
      console.error('Error updating assignment:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to update assignment';
      setError(errorMessage);
      alert(errorMessage);
      await fetchData();
    }
  };

  // Also add an effect to reset pending permissions when restaurant selection changes
  useEffect(() => {
    setPendingPermissions({});
    setHasUnsavedChanges(false);
  }, [selectedRestaurantId]);

  if (loading) return <div className="text-center py-4">Loading...</div>;
  if (error) return (
    <div className="text-center py-4">
      <div className="text-red-500 mb-2">{error}</div>
      <button 
        onClick={fetchData}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Retry
      </button>
    </div>
  );

  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Users List */}
      <Card>
        <div className="p-4">
          <h3 className="text-lg font-semibold mb-4">Users</h3>
          <div className="space-y-2">
            {users.map(user => (
              <div
                key={user.id}
                className={`p-2 rounded transition-colors duration-200 ${
                  selectedUserId === user.id ? 'bg-blue-100' : 'hover:bg-gray-100'
                } ${!canEdit ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                onClick={() => handleUserClick(user.id)}
              >
                <div className="flex items-center justify-between">
                  <span>{user.user_email}</span>
                  {user.is_super_admin && (
                    <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                      Super Admin
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Restaurants List */}
      <Card>
        <div className="p-4">
          <h3 className="text-lg font-semibold mb-4">Restaurants</h3>
          <div className="space-y-2">
            {restaurants.map(restaurant => {
              const selectedUser = users.find(u => String(u.id) === String(selectedUserId));
              const isAssigned = selectedUserId ? (
                selectedUser?.is_super_admin || 
                accessList.some(
                  access => String(access.user_id) === String(selectedUserId) && 
                           String(access.restaurant_id) === String(restaurant.restaurant_id)
                )
              ) : false;

              return (
                <div
                  key={restaurant.restaurant_id}
                  className={`p-2 rounded transition-colors duration-200 ${
                    !selectedUserId 
                      ? 'cursor-not-allowed opacity-50'
                      : selectedUser?.is_super_admin
                        ? 'bg-green-100'
                        : 'cursor-pointer ' + (
                          selectedRestaurantId === restaurant.restaurant_id
                            ? 'bg-blue-100'
                            : isAssigned
                              ? 'bg-green-50 hover:bg-green-100'
                              : 'bg-red-50 hover:bg-red-100'
                        )
                  }`}
                  onClick={() => {
                    if (!selectedUserId || selectedUser?.is_super_admin || !canEdit) return;
                    if (selectedRestaurantId !== restaurant.restaurant_id) {
                      setPendingPermissions({});
                      setHasUnsavedChanges(false);
                    }
                    setSelectedRestaurantId(
                      selectedRestaurantId === restaurant.restaurant_id ? null : restaurant.restaurant_id
                    );
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {(isAssigned || selectedUser?.is_super_admin) && (
                        <svg 
                          className="w-5 h-5 text-green-500 flex-shrink-0" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth={2} 
                            d="M5 13l4 4L19 7" 
                          />
                        </svg>
                      )}
                      <span className={`${
                        !selectedUserId
                          ? 'text-gray-400'
                          : selectedUser?.is_super_admin
                            ? 'font-medium text-green-700'
                            : selectedRestaurantId === restaurant.restaurant_id
                              ? 'font-medium text-blue-700'
                              : isAssigned 
                                ? 'font-medium text-green-700' 
                                : 'font-medium text-red-700'
                      }`}>
                        {restaurant.restaurant_name}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {selectedUserId && selectedRestaurantId && !users.find(u => String(u.id) === String(selectedUserId))?.is_super_admin && (
            <div className="mt-4 flex justify-end">
              <button
                className={`px-4 py-2 rounded transition-colors ${
                  canEdit 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`}
                onClick={() => {
                  if (!canEdit) return;
                  const isAssigned = accessList.some(
                    access => String(access.user_id) === String(selectedUserId) && 
                             String(access.restaurant_id) === String(selectedRestaurantId)
                  );
                  handleAssignmentChange(selectedUserId, selectedRestaurantId, !isAssigned);
                }}
                disabled={!canEdit}
              >
                {accessList.some(
                  access => String(access.user_id) === String(selectedUserId) && 
                           String(access.restaurant_id) === String(selectedRestaurantId)
                ) ? 'Unassign' : 'Assign'}
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Permissions */}
      <Card>
        <div className="p-4">
          <h3 className="text-lg font-semibold mb-4">Permissions</h3>
          {successMessage && (
            <div className="mb-4 p-2 bg-green-100 text-green-700 rounded">
              {successMessage}
            </div>
          )}
          {selectedUserId && selectedRestaurantId ? (
            (() => {
              const selectedUser = users.find(u => String(u.id) === String(selectedUserId));
              const access = accessList.find(
                acc => String(acc.user_id) === String(selectedUserId) && 
                       String(acc.restaurant_id) === String(selectedRestaurantId)
              );
              const isAssigned = !!access || (selectedUser?.is_super_admin ?? false);

              return (
                <div>
                  {hasUnsavedChanges && (
                    <div className="mb-4 flex space-x-2">
                      <button 
                        onClick={handleSavePermissions}
                        disabled={!canEdit}
                        className={`px-4 py-2 rounded ${
                          canEdit 
                            ? 'bg-green-500 text-white hover:bg-green-600' 
                            : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                        }`}
                      >
                        Save Changes
                      </button>
                      <button 
                        onClick={handleCancelChanges}
                        disabled={!canEdit}
                        className={`px-4 py-2 rounded ${
                          canEdit 
                            ? 'bg-gray-300 text-black hover:bg-gray-400' 
                            : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                        }`}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {successMessage && <div className="text-green-500 mb-2">{successMessage}</div>}
                  
                  <div className="space-y-4">
                    <SinglePermissionComponent
                      permission="can_edit_settings"
                      label="Edit Main Settings"
                      isAssigned={isAssigned}
                      selectedUser={selectedUser}
                      pendingPermissions={pendingPermissions}
                      access={access}
                      onPermissionChange={handlePermissionChange}
                      canEdit={canEdit}
                    />
                    {PERMISSION_PAIRS.map(pair => (
                      <PermissionPairComponent
                        key={pair.label}
                        pair={pair}
                        isAssigned={isAssigned}
                        selectedUser={selectedUser}
                        pendingPermissions={pendingPermissions}
                        access={access}
                        onPermissionChange={handlePermissionChange}
                        canEdit={canEdit}
                      />
                    ))}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="text-gray-500">
              <p>Select a user and then a restaurant to manage permissions.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
} 