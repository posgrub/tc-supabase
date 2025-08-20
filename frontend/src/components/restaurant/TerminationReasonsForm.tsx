import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';

interface TerminationReason {
  termination_reasons_id: number;
  name: string;
  termination_reason_number: number;
  reason: string;
  restaurant_id: number;
}

interface TerminationReasonFormData {
  name: string;
  termination_reason_number: number;
  reason: string;
}

interface TerminationReasonsFormProps {
  canEdit: boolean;
}

const TerminationReasonsForm: React.FC<TerminationReasonsFormProps> = ({ canEdit }) => {
  const { restaurant } = useAuth();
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reasons, setReasons] = useState<TerminationReason[]>([]);
  const [editingReason, setEditingReason] = useState<TerminationReason | null>(null);
  const [originalReason, setOriginalReason] = useState<TerminationReason | null>(null);

  const { register, handleSubmit, reset, setValue, formState: { isDirty, errors } } = useForm<TerminationReasonFormData>({
    defaultValues: {
      name: '',
      termination_reason_number: 1,
      reason: ''
    }
  });

  useEffect(() => {
    const fetchReasons = async () => {
      try {
        setIsLoading(true);
        const response = await api.get(`/termination-reasons/${restaurant?.restaurant_id}`);
        const fetchedReasons = response.data;
        setReasons(fetchedReasons.sort((a: TerminationReason, b: TerminationReason) => 
          a.termination_reason_number - b.termination_reason_number
        ));
      } catch (error) {
        console.error('Error fetching termination reasons:', error);
        showToast('Failed to load termination reasons', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    if (restaurant?.restaurant_id) {
      fetchReasons();
    }
  }, [restaurant?.restaurant_id, showToast]);

  const onSubmit = async (data: TerminationReasonFormData) => {
    if (!restaurant?.restaurant_id || !canEdit || !editingReason) return;

    try {
      setIsSubmitting(true);
      const update = {
        termination_reasons_id: editingReason.termination_reasons_id,
        termination_reason_number: Number(data.termination_reason_number),
        name: data.name.trim(),
        reason: data.reason.trim()
      };

      const response = await api.put(`/termination-reasons/${restaurant.restaurant_id}`, update);
      
      setReasons(reasons => 
        reasons.map(reason => 
          reason.termination_reasons_id === editingReason.termination_reasons_id 
            ? response.data 
            : reason
        ).sort((a, b) => a.termination_reason_number - b.termination_reason_number)
      );
      
      showToast('Termination reason updated successfully', 'success');
      setEditingReason(null);
      reset();
    } catch (error: any) {
      console.error('Error updating termination reason:', error);
      showToast(error.response?.data?.error || 'Failed to update termination reason', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (reason: TerminationReason) => {
    if (!canEdit) return;
    setEditingReason(reason);
    setOriginalReason(reason);
    setValue('name', reason.name);
    setValue('termination_reason_number', reason.termination_reason_number);
    setValue('reason', reason.reason);
  };

  const handleCancel = () => {
    setEditingReason(null);
    reset();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {editingReason ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="termination_reason_number" className="block text-sm font-medium text-gray-700">
              Reason Number (1-20)
            </label>
            <input
              type="number"
              id="termination_reason_number"
              min="1"
              max="20"
              {...register('termination_reason_number', { 
                required: true,
                min: 1,
                max: 20,
                valueAsNumber: true
              })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
            {errors.termination_reason_number && (
              <p className="mt-1 text-sm text-red-600">Reason number must be between 1 and 20</p>
            )}
          </div>

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              type="text"
              id="name"
              {...register('name', { required: true })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">Name is required</p>
            )}
          </div>

          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-gray-700">
              Description
            </label>
            <input
              type="text"
              id="reason"
              {...register('reason', { required: true })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
            {errors.reason && (
              <p className="mt-1 text-sm text-red-600">Description is required</p>
            )}
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isDirty}
              className="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {reasons.map((reason) => (
            <div key={reason.termination_reasons_id} className="bg-white shadow rounded-lg p-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">{reason.name}</h3>
                  <p className="text-sm text-gray-500">Reason #{reason.termination_reason_number}</p>
                  {reason.reason && (
                    <p className="text-sm text-gray-600 mt-1">{reason.reason}</p>
                  )}
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleEdit(reason)}
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    Edit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TerminationReasonsForm; 