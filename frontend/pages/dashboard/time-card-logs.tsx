import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { useState, useEffect } from 'react';
import { fetchData } from '@/lib/api';
import React from 'react';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { calculatePayPeriod } from '@/utils/payPeriod';

interface TimeCardLog {
  log_id: string;
  time_card_id: string | null;
  restaurant_id: number;
  owner_id: number | null;
  action_type: string;
  action_details: any;
  created_at: string;
  created_by_employee: number | null;
  created_by_user: string | null;
  ip_address: string | null;
  user_agent: string | null;
  employees_time_card_logs_owner_idToemployees: {
    first_name: string;
    last_name: string;
    nickname: string;
    employee_id: number;
  } | null;
  time_cards: {
    time_card_id: string;
    time_in: string | null;
    time_out: string | null;
    total_time: number | null;
  } | null;
  users: {
    user_email: string;
  } | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Filters {
  actionTypes: string[];
  employees: Array<{
    employee_id: number;
    first_name: string;
    last_name: string;
    nickname: string;
  }>;
}

function TimeCardLogsContent({ canEdit = false }: { canEdit?: boolean }) {
  const { user, restaurant, userAccess } = useAuth();
  const [logs, setLogs] = useState<TimeCardLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0
  });
  const [filters, setFilters] = useState<Filters>({
    actionTypes: [],
    employees: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [restaurantSettings, setRestaurantSettings] = useState<any>(null);

  // Filter states
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedActionType, setSelectedActionType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedTimeCardId, setSelectedTimeCardId] = useState('');

  // Fetch restaurant settings and set initial pay period dates
  useEffect(() => {
    const fetchRestaurantSettings = async () => {
      if (!restaurant?.restaurant_id) return;
      
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`/api/restaurant-settings/${restaurant.restaurant_id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const settings = await response.json();
          setRestaurantSettings(settings);
          
          // Calculate current pay period and set initial dates
          const { from, to } = calculatePayPeriod(settings);
          setStartDate(from.toISOString().split('T')[0]);
          setEndDate(to.toISOString().split('T')[0]);
        }
      } catch (error) {
        console.error('Error fetching restaurant settings:', error);
      }
    };

    fetchRestaurantSettings();
  }, [restaurant]);

  useEffect(() => {
    if (restaurant?.restaurant_id && startDate && endDate) {
      fetchLogs();
    }
  }, [restaurant, pagination.page, selectedEmployee, selectedActionType, startDate, endDate, selectedTimeCardId]);

  const fetchLogs = async () => {
    if (!restaurant?.restaurant_id) return;

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString()
      });

      if (selectedEmployee) params.append('employeeId', selectedEmployee);
      if (selectedActionType) params.append('actionType', selectedActionType);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (selectedTimeCardId) params.append('timeCardId', selectedTimeCardId);

      const url = `/api/time-card-logs/${restaurant.restaurant_id}?${params.toString()}`;
      
      // Debug logging
      console.log('Fetching logs with params:', {
        startDate,
        endDate,
        selectedEmployee,
        selectedActionType,
        url
      });
      
      const data = await fetchData(url);

      console.log('Received logs:', data.logs.length, 'total:', data.pagination.total);

      setLogs(data.logs);
      setPagination(data.pagination);
      setFilters(data.filters);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch logs');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatActionType = (actionType: string) => {
    return actionType.replace(/_/g, ' ').toLowerCase()
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const getActionTypeColor = (actionType: string) => {
    const colors: { [key: string]: string } = {
      'CLOCK_IN': 'text-green-600',
      'CLOCK_OUT': 'text-red-600',
      'BREAK1_START': 'text-blue-600',
      'BREAK1_END': 'text-blue-600',
      'BREAK2_START': 'text-blue-600',
      'BREAK2_END': 'text-blue-600',
      'TIME_CARD_EDIT': 'text-yellow-600',
      'TIME_CARD_DELETE': 'text-red-600',
      'TIME_CARD_RESTORE': 'text-green-600',
      'PERMISSION_CHANGE': 'text-purple-600',
      'ACCESS_DENIED': 'text-red-600'
    };
    return colors[actionType] || 'text-gray-600';
  };

  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const clearFilters = () => {
    setSelectedEmployee('');
    setSelectedActionType('');
    setStartDate('');
    setEndDate('');
    setSelectedTimeCardId('');
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  if (!user || !restaurant || !userAccess) return null;

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Time Card Logs
            {restaurantSettings && (
              <span className="ml-2 text-gray-600 text-base font-normal">
                {(() => {
                  const { from, to } = calculatePayPeriod(restaurantSettings);
                  return `Pay Period: ${from.toLocaleDateString()} - ${to.toLocaleDateString()}`;
                })()}
              </span>
            )}
          </h2>
          
          {/* Filters */}
          <div className="mb-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => setSelectedEmployee(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                  disabled={!canEdit}
                >
                  <option value="">All Employees</option>
                  {filters.employees.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.first_name} {emp.last_name} ({emp.nickname})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
                <select
                  value={selectedActionType}
                  onChange={(e) => setSelectedActionType(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                  disabled={!canEdit}
                >
                  <option value="">All Actions</option>
                  {filters.actionTypes.map(actionType => (
                    <option key={actionType} value={actionType}>
                      {formatActionType(actionType)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                  disabled={!canEdit}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                  disabled={!canEdit}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={clearFilters}
                className={`px-4 py-2 rounded ${
                  canEdit 
                    ? 'bg-gray-600 text-white hover:bg-gray-700' 
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`}
                disabled={!canEdit}
              >
                Clear Filters
              </button>
              <button
                onClick={() => {
                  if (restaurantSettings) {
                    const { from, to } = calculatePayPeriod(restaurantSettings);
                    setStartDate(from.toISOString().split('T')[0]);
                    setEndDate(to.toISOString().split('T')[0]);
                    setPagination(prev => ({ ...prev, page: 1 }));
                  }
                }}
                className={`px-4 py-2 rounded ${
                  canEdit 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                }`}
                disabled={!canEdit || !restaurantSettings}
              >
                Reset to Current Period
              </button>
            </div>
          </div>

          {/* Logs Table */}
          <div className="overflow-x-auto">
            {error && <div className="text-red-600 mb-4">{error}</div>}
            
            {loading ? (
              <div className="text-center py-8">Loading logs...</div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No logs found for the selected criteria.</div>
            ) : (
              <>
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date/Time
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employee
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Time Card
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Performed By
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        IP Address
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {logs.map((log) => (
                      <tr key={log.log_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatDateTime(log.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {log.employees_time_card_logs_owner_idToemployees ? (
                            <div>
                              <div className="font-medium">{log.employees_time_card_logs_owner_idToemployees.first_name} {log.employees_time_card_logs_owner_idToemployees.last_name}</div>
                              <div className="text-gray-500">({log.employees_time_card_logs_owner_idToemployees.nickname})</div>
                            </div>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getActionTypeColor(log.action_type)}`}>
                            {formatActionType(log.action_type)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {log.time_cards ? (
                            <div>
                              <div className="font-medium">ID: {log.time_cards.time_card_id}</div>
                              {log.time_cards.time_in && (
                                <div className="text-gray-500">
                                  {formatDateTime(log.time_cards.time_in)} - {log.time_cards.time_out ? formatDateTime(log.time_cards.time_out) : 'Active'}
                                </div>
                              )}
                            </div>
                          ) : log.action_details?.fields?.time_in?.new ? (
                            <div>
                              <div className="font-medium">ID: {log.time_card_id}</div>
                              <div className="text-gray-500">
                                {formatDateTime(log.action_details.fields.time_in.new)} - {log.action_details.fields.time_out?.new ? formatDateTime(log.action_details.fields.time_out.new) : 'Active'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {log.users ? (
                            <div className="font-medium">{log.users.user_email}</div>
                          ) : log.created_by_employee ? (
                            <div className="text-gray-500">Employee #{log.created_by_employee}</div>
                          ) : (
                            <span className="text-gray-400">System</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {log.ip_address || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination */}
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                    {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                    {pagination.total} results
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1 || !canEdit}
                      className={`px-3 py-1 rounded ${
                        pagination.page <= 1 || !canEdit
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      Previous
                    </button>
                    
                    <span className="px-3 py-1 text-sm text-gray-700">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    
                    <button
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages || !canEdit}
                      className={`px-3 py-1 rounded ${
                        pagination.page >= pagination.totalPages || !canEdit
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function TimeCardLogsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Time Card Logs"
        viewPermission="can_view_audit_logs"
        editPermission="can_edit_audit_logs"
        title="Time Card Logs"
        description="View audit logs for all time card activities and system actions."
      >
        <TimeCardLogsContent />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 