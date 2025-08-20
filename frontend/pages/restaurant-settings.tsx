import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Label } from '@/components/ui/Label';
import { RestaurantSettings } from '@/types';
import { Switch } from '../components/ui/Switch';
import { Alert, AlertDescription } from '../components/ui/Alert';
import { Loader2 } from 'lucide-react';

export default function RestaurantSettingsPage() {
  const { user, selectedRestaurant } = useAuth();
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (selectedRestaurant) {
      fetchSettings();
    }
  }, [selectedRestaurant]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/restaurants/${selectedRestaurant?.restaurant_id}/settings`);
      if (!response.ok) throw new Error('Failed to fetch settings');
      const data = await response.json();
      setSettings(data);
    } catch (err) {
      setError('Failed to load restaurant settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !selectedRestaurant) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/restaurants/${selectedRestaurant.restaurant_id}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (!response.ok) throw new Error('Failed to save settings');
      
      setSuccess('Settings saved successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('Failed to save settings');
      setTimeout(() => setError(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!selectedRestaurant) {
    return (
      <Card>
        <div className="p-6">
          <p>Please select a restaurant to view settings.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6">Restaurant Settings</h2>
          {error && (
            <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-md">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 p-4 bg-green-50 text-green-700 rounded-md">
              {success}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={settings?.address || ''}
                  onChange={(e) => setSettings(prev => ({ ...prev!, address: e.target.value }))}
                />
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={settings?.city || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev!, city: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={settings?.state || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev!, state: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="zip_code">ZIP Code</Label>
                  <Input
                    id="zip_code"
                    value={settings?.zip_code || ''}
                    onChange={(e) => setSettings(prev => ({ ...prev!, zip_code: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="payroll_type">Payroll Type</Label>
                <Select
                  id="payroll_type"
                  value={settings?.payroll_type || 'Continuous'}
                  onChange={(e) => setSettings(prev => ({ ...prev!, payroll_type: e.target.value as 'Continuous' | 'BiMonthly' }))}
                >
                  <option value="Continuous">Continuous</option>
                  <option value="BiMonthly">Bi-Monthly</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="overtime_daily_hours">Daily Overtime Hours</Label>
                <Input
                  id="overtime_daily_hours"
                  type="number"
                  min="0"
                  step="0.5"
                  value={settings?.overtime_daily_hours || 8}
                  onChange={(e) => setSettings(prev => ({ ...prev!, overtime_daily_hours: parseFloat(e.target.value) }))}
                />
              </div>

              <div>
                <Label htmlFor="overtime_weekly_hours">Weekly Overtime Hours</Label>
                <Input
                  id="overtime_weekly_hours"
                  type="number"
                  min="0"
                  step="0.5"
                  value={settings?.overtime_weekly_hours || 40}
                  onChange={(e) => setSettings(prev => ({ ...prev!, overtime_weekly_hours: parseFloat(e.target.value) }))}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Settings'
                )}
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
} 