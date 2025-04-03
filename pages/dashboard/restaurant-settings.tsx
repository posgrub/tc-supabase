import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { Card } from '../../components/ui/Card';

export default function RestaurantSettings() {
  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <Card>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">Restaurant Settings</h2>
            <p className="mt-4 text-gray-500">Coming soon...</p>
          </div>
        </Card>
      </div>
    </ProtectedRoute>
  );
} 