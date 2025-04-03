import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { Card } from '../../components/ui/Card';

export default function Dashboard() {
  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Quick Stats */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900">Total Users</h3>
              <p className="mt-2 text-3xl font-semibold text-indigo-600">0</p>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900">Total Restaurants</h3>
              <p className="mt-2 text-3xl font-semibold text-indigo-600">0</p>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900">Active Employees</h3>
              <p className="mt-2 text-3xl font-semibold text-indigo-600">0</p>
            </div>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            <div className="mt-4">
              <p className="text-gray-500">No recent activity to display.</p>
            </div>
          </div>
        </Card>
      </div>
    </ProtectedRoute>
  );
} 