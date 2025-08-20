import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useForm } from 'react-hook-form';

interface RestaurantFormData {
  restaurant_name: string;
}

interface RestaurantFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RestaurantFormData) => void;
  initialData?: {
    restaurant_id: number;
    restaurant_name: string;
  };
}

export function RestaurantForm({ isOpen, onClose, onSubmit, initialData }: RestaurantFormProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<RestaurantFormData>({
    defaultValues: {
      restaurant_name: initialData?.restaurant_name || ''
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({ restaurant_name: initialData.restaurant_name });
    } else {
      reset({ restaurant_name: '' });
    }
  }, [initialData, reset]);

  const onFormSubmit = handleSubmit((data) => {
    onSubmit(data);
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Restaurant' : 'Add Restaurant'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onFormSubmit} className="space-y-4">
          <div>
            <label htmlFor="restaurant_name" className="block text-sm font-medium text-gray-700">
              Restaurant Name
            </label>
            <Input
              id="restaurant_name"
              {...register('restaurant_name', { required: 'Restaurant name is required' })}
              placeholder="Enter restaurant name"
              className="mt-1"
            />
            {errors.restaurant_name && (
              <p className="mt-1 text-sm text-red-600">{errors.restaurant_name.message}</p>
            )}
          </div>
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {initialData ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
} 