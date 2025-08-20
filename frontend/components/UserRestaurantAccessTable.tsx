import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/Table';
import { Button } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { api } from '../utils/api';

interface UserRestaurantAccess {
  access_id: string;
  user_id: string;
  restaurant_id: number;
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
  user_email: string;
  restaurant_name: string;
}

export function UserRestaurantAccessTable() {
  const [accessList, setAccessList] = useState<UserRestaurantAccess[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAccessList();
  }, []);

  const fetchAccessList = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/user-restaurant-access');
      const serializedData = response.data.map((item: any) => ({
        ...item,
        access_id: item.access_id.toString(),
        user_id: item.user_id.toString()
      }));
      setAccessList(serializedData);
    } catch (err: any) {
      console.error('Error fetching access list:', err);
      setError(err.response?.data?.error || 'Failed to fetch user restaurant access data');
      if (err.response?.data?.details) {
        console.error('Error details:', err.response.data.details);
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = async (
    accessId: string,
    permission: keyof Omit<UserRestaurantAccess, 'access_id' | 'user_id' | 'restaurant_id' | 'user_email' | 'restaurant_name'>,
    value: boolean
  ) => {
    try {
      await api.patch(`/user-restaurant-access/${accessId}`, {
        [permission]: value
      });
      setAccessList(prev => prev.map(item => 
        item.access_id === accessId ? { ...item, [permission]: value } : item
      ));
    } catch (err: any) {
      console.error('Error updating permission:', err);
      setError(err.response?.data?.error || 'Failed to update permission');
      if (err.response?.data?.details) {
        console.error('Error details:', err.response.data.details);
      }
      // Refresh the list to ensure we have the latest data
      fetchAccessList();
    }
  };

  if (loading) return <div className="text-center py-4">Loading...</div>;
  if (error) return (
    <div className="text-center py-4">
      <div className="text-red-500 mb-2">{error}</div>
      <Button onClick={fetchAccessList}>Retry</Button>
    </div>
  );

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User Email</TableHead>
            <TableHead>Restaurant</TableHead>
            <TableHead>Edit Users</TableHead>
            <TableHead>Edit Labor</TableHead>
            <TableHead>Edit Settings</TableHead>
            <TableHead>Edit Skills</TableHead>
            <TableHead>Edit Termination</TableHead>
            <TableHead>Edit Time Cards</TableHead>
            <TableHead>Edit Employees</TableHead>
            <TableHead>View Users</TableHead>
            <TableHead>View Labor</TableHead>
            <TableHead>View Skills</TableHead>
            <TableHead>View Termination</TableHead>
            <TableHead>View Time Cards</TableHead>
            <TableHead>View Employees</TableHead>
            <TableHead>View Restaurants</TableHead>
            <TableHead>View Settings</TableHead>
            <TableHead>Edit Restaurants</TableHead>
            <TableHead>Edit Jobs</TableHead>
            <TableHead>Edit Punch</TableHead>
            <TableHead>Edit Reports</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accessList.map((access) => (
            <TableRow key={access.access_id}>
              <TableCell>{access.user_email}</TableCell>
              <TableCell>{access.restaurant_name}</TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_users}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_users', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_labor}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_labor', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_settings}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_settings', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_skills}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_skills', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_termination_reasons}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_termination_reasons', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_time_cards}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_time_cards', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_employees}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_employees', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_users}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_users', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_labor}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_labor', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_skills}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_skills', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_termination_reasons}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_termination_reasons', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_time_cards}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_time_cards', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_employees}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_employees', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_restaurants}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_restaurants', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_view_restaurant_settings}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_view_restaurant_settings', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_restaurants}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_restaurants', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_jobs}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_jobs', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_punch}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_punch', checked as boolean)
                  }
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={access.can_edit_payroll_reports}
                  onCheckedChange={(checked) => 
                    handlePermissionChange(access.access_id, 'can_edit_payroll_reports', checked as boolean)
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 