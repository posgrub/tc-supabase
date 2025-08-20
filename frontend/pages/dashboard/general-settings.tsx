import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { toast } from 'react-hot-toast';
import { useState } from 'react';

export default function GeneralSettings() {
  const { restaurant } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleClockOutAll = async () => {
    if (!restaurant) {
      toast.error('No restaurant selected');
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/timecards/clockout-all/${restaurant.restaurant_id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clock out all');
      toast.success(data.message || 'All open time cards clocked out!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to clock out all');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-6">
        <Card>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">General Settings</h2>
            <div className="mt-6 flex flex-col gap-4">
              <Button
                variant="default"
                className="w-48"
                onClick={handleClockOutAll}
                disabled={loading}
              >
                {loading ? 'Clocking Out...' : 'Clock Out All'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </ProtectedRoute>
  );
} 