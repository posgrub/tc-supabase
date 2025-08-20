import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';

interface TerminationReason {
  termination_reasons_id: number;
  termination_reason_number: number;
  restaurant_id: number;
  name: string;
  reason: string;
}

interface FormData {
  name: string;
  termination_reason_number: number;
  reason: string;
}

interface TerminationReasonsFormProps {
  canEdit?: boolean;
}

export function TerminationReasonsForm({ canEdit = false }: TerminationReasonsFormProps) {
  const { restaurant, user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<TerminationReason[]>([]);
  const [editingReason, setEditingReason] = useState<TerminationReason | null>(null);
  const [originalReason, setOriginalReason] = useState<TerminationReason | null>(null);
  
  const { register, handleSubmit, reset, formState: { isDirty, errors }, setValue } = useForm<FormData>({
    defaultValues: {
      name: '',
      termination_reason_number: 1,
      reason: ''
    }
  });

  useEffect(() => {
    if (restaurant?.restaurant_id && user) {
      fetchReasons();
    }
  }, [restaurant?.restaurant_id, user]);

  const fetchReasons = async () => {
    if (!restaurant?.restaurant_id) {
      toast.error('No restaurant selected');
      return;
    }

    if (!user) {
      toast.error('Please log in again');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Session expired. Please log in again');
        return;
      }

      const response = await fetch(`/api/termination-reasons/${restaurant.restaurant_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch termination reasons');
      }
      
      const data = await response.json();
      const sortedReasons = [...data].sort((a, b) => a.termination_reason_number - b.termination_reason_number);
      setReasons(sortedReasons);
    } catch (err) {
      console.error('Error fetching termination reasons:', err);
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching termination reasons';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    if (!restaurant?.restaurant_id || !canEdit || !editingReason) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Authentication token not found');
        return;
      }

      const response = await fetch(`/api/termination-reasons/${restaurant.restaurant_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          termination_reasons_id: editingReason.termination_reasons_id,
          termination_reason_number: data.termination_reason_number,
          name: data.name,
          reason: data.reason
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update termination reason');
      }

      const updatedReason = await response.json();
      setReasons(reasons => 
        reasons.map(reason => reason.termination_reasons_id === editingReason.termination_reasons_id ? updatedReason : reason)
          .sort((a, b) => a.termination_reason_number - b.termination_reason_number)
      );
      toast.success('Termination reason updated successfully');
      setEditingReason(null);
      reset();
      
    } catch (err) {
      console.error('Error saving termination reason:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while saving termination reason');
      toast.error('Failed to save termination reason');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectReason = (reason: TerminationReason) => {
    setEditingReason(reason);
    setOriginalReason(reason);
    setValue('name', reason.name);
    setValue('termination_reason_number', reason.termination_reason_number);
    setValue('reason', reason.reason);
  };

  const handleCancel = () => {
    setEditingReason(null);
    setOriginalReason(null);
    reset({
      name: '',
      termination_reason_number: 1,
      reason: ''
    });
  };

  if (isLoading) {
    return <div className="flex justify-center items-center min-h-[400px]">
      <div className="text-gray-500">Loading...</div>
    </div>;
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-200px)]">
      {/* Left Side - Reasons List */}
      <div className="w-1/3 bg-white shadow rounded-lg p-4 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Termination Reasons List</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="space-y-1">
            {reasons.map((reason) => (
              <div
                key={reason.termination_reasons_id}
                className={`p-2 rounded cursor-pointer hover:bg-gray-50 ${
                  editingReason?.termination_reasons_id === reason.termination_reasons_id ? 'bg-blue-50 border border-blue-200' : 'border border-gray-200'
                }`}
                onClick={() => handleSelectReason(reason)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900 text-sm">{reason.name}</h3>
                    <p className="text-xs text-gray-500">
                      #{reason.termination_reason_number} • {reason.reason}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-2/3 overflow-y-auto">
        {editingReason ? (
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {canEdit ? 'Edit Termination Reason' : 'View Termination Reason'}
              </h2>
              <button
                type="button"
                onClick={handleCancel}
                className="text-gray-500 hover:text-gray-700"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label htmlFor="termination_reason_number" className="block text-sm font-medium text-gray-700">
                  Reason Number
                </label>
                <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                  {editingReason?.termination_reason_number}
                </div>
              </div>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Reason Name
                </label>
                <Input
                  type="text"
                  id="name"
                  {...register('name', { required: true })}
                  className="mt-1"
                  disabled={!canEdit}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">Reason name is required</p>
                )}
              </div>

              <div>
                <label htmlFor="reason" className="block text-sm font-medium text-gray-700">
                  Reason Description
                </label>
                <Input
                  type="text"
                  id="reason"
                  {...register('reason', { required: true })}
                  className="mt-1"
                  disabled={!canEdit}
                />
                {errors.reason && (
                  <p className="mt-1 text-sm text-red-600">Reason description is required</p>
                )}
              </div>

              {canEdit && (
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading || !isDirty}>
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              )}
            </form>
          </div>
        ) : (
          <div className="flex justify-center items-center h-full bg-white shadow rounded-lg">
            <p className="text-gray-500">Select a termination reason to view or edit details</p>
          </div>
        )}
      </div>
    </div>
  );
} 