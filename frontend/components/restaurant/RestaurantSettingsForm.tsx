import { useEffect, useState, useCallback } from 'react';
import { useForm, SubmitHandler, RegisterOptions } from 'react-hook-form';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';
import { ChangeEvent } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface RestaurantSettings {
  restaurant_settings_id: number;
  restaurant_id: number;
  address: string;
  state: string;
  city: string;
  zip_code: string;
  employee_id_mask1: string;
  employee_id_mask2: string;
  id1_mandatory: boolean;
  id2_mandatory: boolean;
  minimum_wage: number;
  automatic_clock_out: string;
  payroll_type: 'Continuous' | 'BiMonthly';
  continuous_start_date: string;
  continuous_length: number;
  bi_monthly_start_date: number;
  bi_monthly_end_date: number;
  bi_monthly_day_of_week: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  overtime_daily_hours: number;
  overtime_double_hours: number;
  overtime_weekly_hours: number;
  overtime_6th_day_rate: number;
  overtime_7th_day_rate: number;
  overtime_weighted_average: boolean;
  certification_name1: string;
  certification_enforce1: boolean;
  certification_name2: string;
  certification_enforce2: boolean;
  time_zone: string;
}

interface RestaurantSettingsFormProps {
  canEdit?: boolean;
}

// Utility to convert 'HH:mm:ss' or other time formats to 'hh:mm AM/PM'
function to12Hour(time: string): string {
    if (!time) return '';
    
    // Check if already in AM/PM format
    if (time.match(/^(0?[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/i)) {
        return time.toUpperCase();
    }

    // Handle 'HH:mm:ss' or 'HH:mm'
    const parts = time.split(':');
    if (parts.length >= 2) {
        let hour = parseInt(parts[0], 10);
        const minute = parseInt(parts[1], 10);
        
        if (isNaN(hour) || isNaN(minute)) return '';

        const period = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12; // Convert hour to 12-hour format

        return `${hour}:${minute.toString().padStart(2, '0')} ${period}`;
    }
    
    return ''; // Return empty if format is unrecognized
}


// Utility to convert 'hh:mm AM/PM' to 'HH:mm:ss'
function to24Hour(time12: string): string {
  if (!time12) return '';
  const match = time12.match(/^(0?[1-9]|1[0-2]):([0-5][0-9]) (AM|PM)$/i);
  if (!match) return '';
  
  let [_, hourStr, minuteStr, period] = match;
  let h = parseInt(hourStr, 10);
  
  if (period.toUpperCase() === 'PM' && h !== 12) h += 12;
  if (period.toUpperCase() === 'AM' && h === 12) h = 0;
  
  return `${h.toString().padStart(2, '0')}:${minuteStr.padStart(2, '0')}:00`;
}

export function RestaurantSettingsForm({ canEdit = false }: RestaurantSettingsFormProps) {
  const { restaurant } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalSettings, setOriginalSettings] = useState<RestaurantSettings | null>(null);
  const [editedFields, setEditedFields] = useState<Array<keyof RestaurantSettings>>([]);
  const [openTooltip, setOpenTooltip] = useState<string | null>(null);
  
  const onFieldChange = (fieldName: keyof RestaurantSettings) => {
    if (!editedFields.includes(fieldName)) {
      setEditedFields(prev => [...prev, fieldName]);
    }
  };

  const form = useForm<RestaurantSettings>();
  const { register } = form;
  
  const registerWithTracking = (name: keyof RestaurantSettings, options?: RegisterOptions<RestaurantSettings>) => {
    return register(name, {
      ...options,
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        onFieldChange(name);
        if (options?.onChange) {
          options.onChange(e);
        }
      }
    });
  };

  // Watch payroll type for changes
  const payrollType = form.watch('payroll_type');

  // Handle clicking outside of tooltips
  const handleClickOutside = useCallback((event: MouseEvent) => {
    const target = event.target as HTMLElement;
    if (!target.closest('button[type="button"]')) {
      setOpenTooltip(null);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [handleClickOutside]);

  useEffect(() => {
    if (restaurant?.restaurant_id) {
      fetchSettings();
    }
  }, [restaurant?.restaurant_id]);

  useEffect(() => {
    if (payrollType === 'Continuous') {
      if (!form.watch('continuous_start_date')) {
        form.setValue('continuous_start_date', '01/01/2006');
      }
      if (!form.watch('continuous_length')) {
        form.setValue('continuous_length', 7);
      }
      onFieldChange('continuous_start_date');
      onFieldChange('continuous_length');
    }
  }, [payrollType, form.setValue, form.watch]);

  // Format date from database to MM/DD/YYYY
  const formatDateFromDB = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${month}/${day}/${year}`;
  };

  const fetchSettings = async () => {
    if (!restaurant?.restaurant_id) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`${API_URL}/restaurant-settings/${restaurant.restaurant_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch restaurant settings');
      }

      const data = await response.json();
      
      const formattedData = {
        ...data,
        continuous_start_date: data.continuous_start_date ? formatDateFromDB(data.continuous_start_date) : '',
        automatic_clock_out: data.automatic_clock_out ? to12Hour(data.automatic_clock_out) : ''
      };

      setOriginalSettings(formattedData);
      form.reset(formattedData);
    } catch (err) {
      console.error('Error fetching settings:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching settings');
      toast.error('Failed to load restaurant settings');
    } finally {
      setIsLoading(false);
      setEditedFields([]);
    }
  };

  const onSubmit: SubmitHandler<RestaurantSettings> = async (data) => {
    if (!restaurant?.restaurant_id || !canEdit) return;
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const updateData: Partial<RestaurantSettings> = {};
      editedFields.forEach(field => {
        let value = (data as any)[field];
        if (field === 'automatic_clock_out') {
            value = to24Hour(value);
        }
        (updateData as any)[field] = value;
      });

      if (updateData.continuous_start_date) {
        const [month, day, year] = updateData.continuous_start_date.split('/');
        updateData.continuous_start_date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, parseInt(day))).toISOString();
      }
      
      const response = await fetch(`${API_URL}/restaurant-settings/${restaurant.restaurant_id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update restaurant settings');
      }

      toast.success('Restaurant settings saved successfully');
      await fetchSettings();
      
    } catch (err) {
      console.error('Error saving settings:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while saving settings');
      toast.error('Failed to save restaurant settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (originalSettings) {
      form.reset(originalSettings);
      setEditedFields([]);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center items-center min-h-[400px]"><div className="text-gray-500">Loading...</div></div>;
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-8">
          {/* Location Information */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Address Information</h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                <input
                  type="text"
                  id="address"
                  {...register('address', { required: 'Address is required', onChange: () => onFieldChange('address') })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  disabled={!canEdit}
                />
                {form.formState.errors.address && <p className="mt-1 text-sm text-red-600">{form.formState.errors.address.message}</p>}
              </div>

              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-5">
                  <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    id="city"
                    {...register('city', { required: 'City is required', onChange: () => onFieldChange('city') })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    disabled={!canEdit}
                  />
                  {form.formState.errors.city && <p className="mt-1 text-sm text-red-600">{form.formState.errors.city.message}</p>}
                </div>

                <div className="col-span-3">
                  <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <select
                    id="state"
                    {...register('state', { required: 'State is required', onChange: () => onFieldChange('state') })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    disabled={!canEdit}
                  >
                    <option value="">Select State</option>
                    <option value="AL">Alabama</option><option value="AK">Alaska</option><option value="AZ">Arizona</option><option value="AR">Arkansas</option><option value="CA">California</option><option value="CO">Colorado</option><option value="CT">Connecticut</option><option value="DE">Delaware</option><option value="FL">Florida</option><option value="GA">Georgia</option><option value="HI">Hawaii</option><option value="ID">Idaho</option><option value="IL">Illinois</option><option value="IN">Indiana</option><option value="IA">Iowa</option><option value="KS">Kansas</option><option value="KY">Kentucky</option><option value="LA">Louisiana</option><option value="ME">Maine</option><option value="MD">Maryland</option><option value="MA">Massachusetts</option><option value="MI">Michigan</option><option value="MN">Minnesota</option><option value="MS">Mississippi</option><option value="MO">Missouri</option><option value="MT">Montana</option><option value="NE">Nebraska</option><option value="NV">Nevada</option><option value="NH">New Hampshire</option><option value="NJ">New Jersey</option><option value="NM">New Mexico</option><option value="NY">New York</option><option value="NC">North Carolina</option><option value="ND">North Dakota</option><option value="OH">Ohio</option><option value="OK">Oklahoma</option><option value="OR">Oregon</option><option value="PA">Pennsylvania</option><option value="RI">Rhode Island</option><option value="SC">South Carolina</option><option value="SD">South Dakota</option><option value="TN">Tennessee</option><option value="TX">Texas</option><option value="UT">Utah</option><option value="VT">Vermont</option><option value="VA">Virginia</option><option value="WA">Washington</option><option value="WV">West Virginia</option><option value="WI">Wisconsin</option><option value="WY">Wyoming</option>
                  </select>
                  {form.formState.errors.state && <p className="mt-1 text-sm text-red-600">{form.formState.errors.state.message}</p>}
                </div>

                <div className="col-span-4">
                  <label htmlFor="zip_code" className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                  <input
                    type="text"
                    id="zip_code"
                    {...register('zip_code', { required: 'ZIP code is required', pattern: { value: /^\d{5}(-\d{4})?$/, message: 'Please enter a valid ZIP code' }, onChange: (e) => { const value = e.target.value.replace(/\D/g, ''); if (value.length <= 5) { e.target.value = value; } else if (value.length <= 9) { e.target.value = `${value.slice(0, 5)}-${value.slice(5)}`; } else { e.target.value = `${value.slice(0, 5)}-${value.slice(5, 9)}`; } onFieldChange('zip_code'); } })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                    placeholder="12345"
                    disabled={!canEdit}
                  />
                  {form.formState.errors.zip_code && <p className="mt-1 text-sm text-red-600">{form.formState.errors.zip_code.message}</p>}
                </div>
              </div>
            </div>
          </div>

          {/* Employee ID Settings */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center space-x-2 mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Employee ID Settings</h3>
              <div className="relative">
                <button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'employeeId' ? null : 'employeeId'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>
                {openTooltip === 'employeeId' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-80 -left-20 top-6 shadow-lg"><p className="mb-2">The alphanumeric characters used to mask the field (i.e., #, $, @ and %).</p><p className="mb-2">Examples:</p><ul className="list-disc ml-4 space-y-1"><li>Social Security # mask: ###-##-####</li><li>Alphanumeric 5-character employee number plus 3-digit department number mask: A#### ###</li></ul></div>}
              </div>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between"><label htmlFor="employee_id_mask1" className="block text-sm font-medium text-gray-700 mb-1">Employee ID Mask 1</label><span className="text-xs text-gray-500">{form.watch('employee_id_mask1')?.length || 0}/20</span></div>
                  <Input id="employee_id_mask1" maxLength={20} {...registerWithTracking('employee_id_mask1', { maxLength: { value: 20, message: 'Maximum 20 characters allowed' } })} error={form.formState.errors.employee_id_mask1?.message} disabled={!canEdit} />
                </div>
                <div>
                  <div className="flex justify-between"><label htmlFor="employee_id_mask2" className="block text-sm font-medium text-gray-700 mb-1">Employee ID Mask 2</label><span className="text-xs text-gray-500">{form.watch('employee_id_mask2')?.length || 0}/20</span></div>
                  <Input id="employee_id_mask2" maxLength={20} {...registerWithTracking('employee_id_mask2', { maxLength: { value: 20, message: 'Maximum 20 characters allowed' } })} error={form.formState.errors.employee_id_mask2?.message} disabled={!canEdit} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2 p-2 relative">
                  <input type="checkbox" {...registerWithTracking('id1_mandatory')} className="h-4 w-4 text-primary-600" disabled={!canEdit} /><label className="text-sm text-gray-700">ID 1 Mandatory</label>
                  <button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'id1_mandatory' ? null : 'id1_mandatory'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>
                  {openTooltip === 'id1_mandatory' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-8 shadow-lg">If selected, users will be required to enter something in the ID 1 field.</div>}
                </div>
                <div className="flex items-center space-x-2 p-2 relative">
                  <input type="checkbox" {...registerWithTracking('id2_mandatory')} className="h-4 w-4 text-primary-600" disabled={!canEdit} /><label className="text-sm text-gray-700">ID 2 Mandatory</label>
                  <button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'id2_mandatory' ? null : 'id2_mandatory'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>
                  {openTooltip === 'id2_mandatory' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-8 shadow-lg">If selected, users will be required to enter something in the ID 2 field.</div>}
                </div>
              </div>
            </div>
          </div>

          {/* Certification Settings */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Certification Settings</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Certification Name 1" {...registerWithTracking('certification_name1')} error={form.formState.errors.certification_name1?.message} disabled={!canEdit} />
                <Input label="Certification Name 2" {...registerWithTracking('certification_name2')} error={form.formState.errors.certification_name2?.message} disabled={!canEdit} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2 p-2"><input type="checkbox" {...registerWithTracking('certification_enforce1')} className="h-4 w-4 text-primary-600" disabled={!canEdit} /><label className="text-sm text-gray-700">Enforce Certification 1</label></div>
                <div className="flex items-center space-x-2 p-2"><input type="checkbox" {...registerWithTracking('certification_enforce2')} className="h-4 w-4 text-primary-600" disabled={!canEdit} /><label className="text-sm text-gray-700">Enforce Certification 2</label></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-8">
          {/* Payroll Settings */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center space-x-2 mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Payroll Settings</h3>
              <div className="group relative">
                <span className="cursor-help text-gray-400 hover:text-gray-600"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></span>
                <div className="absolute z-10 invisible group-hover:visible bg-gray-900 text-white text-sm rounded-lg p-4 w-80 -left-20 top-6 shadow-lg"><div className="space-y-2"><p className="font-semibold">Type:</p><div className="ml-2 space-y-2"><p><span className="font-medium">Continuous:</span> The pay period is a standard 1 or 2 week period.</p><p><span className="font-medium">Bi-Monthly:</span> The pay period is twice a month.</p></div><p className="font-semibold">Continuous Payroll Options:</p><div className="ml-2"><p><span className="font-medium">Start Date:</span> The date the payroll starts for consecutive payrolls.</p><p><span className="font-medium">Length:</span> The number of days in the payroll period.</p></div><p className="font-semibold">Bi-Monthly Payroll Options:</p><div className="ml-2"><p><span className="font-medium">Start Day:</span> The starting day of the first pay period within the month.</p><p><span className="font-medium">End Day:</span> The last day of the first pay period within the month.</p><p><span className="font-medium">Day of:</span> The first day of the week for the payroll. The Day of Week is used to compute over-time.</p></div></div></div>
              </div>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input type="number" step="0.01" min="0" label="Minimum Wage" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('minimum_wage', { valueAsNumber: true, min: { value: 0, message: 'Minimum wage cannot be negative' } })} error={form.formState.errors.minimum_wage?.message} disabled={!canEdit} />
                <Select label="Payroll Type" {...registerWithTracking('payroll_type', { onChange: (e) => { onFieldChange('payroll_type'); if (e.target.value === 'Continuous') { form.setValue('continuous_start_date', '01/01/2006'); form.setValue('continuous_length', 7); onFieldChange('continuous_start_date'); onFieldChange('continuous_length'); } } })} disabled={!canEdit}>
                  <option value="Continuous">Continuous</option>
                  <option value="BiMonthly">Bi-Monthly</option>
                </Select>
              </div>
              <Input type="text" label="Automatic Clock Out" placeholder="HH:MM AM/PM" className="w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...register('automatic_clock_out', { pattern: { value: /^(0?[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/i, message: 'Please enter a valid time (e.g., 9:00 AM or 2:30 PM)' }, onChange: (e) => { onFieldChange('automatic_clock_out'); }, onBlur: (e) => { const formatted = to12Hour(e.target.value); form.setValue('automatic_clock_out', formatted, { shouldValidate: true }); } })} error={form.formState.errors.automatic_clock_out?.message} disabled={!canEdit} />
              
              <div className={`border-t pt-4 ${form.watch('payroll_type') === 'Continuous' ? '' : 'opacity-50'}`}>
                <h4 className="text-md font-semibold mb-3 text-gray-700">Continuous Payroll Settings</h4>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input type="text" label="Continuous Start Date" placeholder="MM/DD/YYYY" disabled={form.watch('payroll_type') !== 'Continuous' || !canEdit} {...registerWithTracking('continuous_start_date', { pattern: { value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/, message: 'Please enter a valid date in MM/DD/YYYY format' }, onChange: (e) => { const value = e.target.value.replace(/\D/g, ''); if (value.length <= 8) { let formatted = value; if (value.length > 2) { formatted = value.slice(0, 2) + '/' + value.slice(2); } if (value.length > 4) { formatted = formatted.slice(0, 5) + '/' + formatted.slice(5); } e.target.value = formatted; } } })} error={form.formState.errors.continuous_start_date?.message} />
                    </div>
                    <div className="flex items-end">
                      <Input type="date" className="h-[42px]" disabled={form.watch('payroll_type') !== 'Continuous' || !canEdit} onChange={(e) => { if (e.target.value) { const [year, month, day] = e.target.value.split('-'); const formattedDate = `${month}/${day}/${year}`; form.setValue('continuous_start_date', formattedDate); onFieldChange('continuous_start_date'); } }} />
                    </div>
                  </div>
                  <Input type="number" min="1" max="999" label="Continuous Length (days)" className="w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" disabled={form.watch('payroll_type') !== 'Continuous' || !canEdit} {...registerWithTracking('continuous_length', { valueAsNumber: true, min: { value: 1, message: 'Length must be at least 1 day' }, max: { value: 999, message: 'Length cannot exceed 999 days' } })} error={form.formState.errors.continuous_length?.message} />
                </div>
              </div>

              <div className={`border-t pt-4 ${form.watch('payroll_type') === 'BiMonthly' ? '' : 'opacity-50'}`}>
                <h4 className="text-md font-semibold mb-3 text-gray-700">Bi-Monthly Payroll Settings</h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Input type="number" min="1" max="28" label="Start Date" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" disabled={form.watch('payroll_type') !== 'BiMonthly' || !canEdit} {...registerWithTracking('bi_monthly_start_date', { valueAsNumber: true, min: { value: 1, message: 'Start date must be between 1 and 28' }, max: { value: 28, message: 'Start date must be between 1 and 28' } })} error={form.formState.errors.bi_monthly_start_date?.message} />
                    <Input type="number" min="1" max="28" label="End Date" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" disabled={form.watch('payroll_type') !== 'BiMonthly' || !canEdit} {...registerWithTracking('bi_monthly_end_date', { valueAsNumber: true, min: { value: 1, message: 'End date must be between 1 and 28' }, max: { value: 28, message: 'End date must be between 1 and 28' } })} error={form.formState.errors.bi_monthly_end_date?.message} />
                  </div>
                  <Select label="Day of Week" disabled={form.watch('payroll_type') !== 'BiMonthly' || !canEdit} {...registerWithTracking('bi_monthly_day_of_week')} className="w-full">
                    <option value="Mon">Monday</option><option value="Tue">Tuesday</option><option value="Wed">Wednesday</option><option value="Thu">Thursday</option><option value="Fri">Friday</option><option value="Sat">Saturday</option><option value="Sun">Sunday</option>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* Overtime Settings */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center space-x-2 mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Overtime Settings</h3>
              <div className="relative">
                <button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'overtime' ? null : 'overtime'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>
                {openTooltip === 'overtime' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -left-20 top-6 shadow-lg"><p><span className="font-medium">Note:</span> The rates for Overtime are configured by Job. See Restaurant {'>'} Jobs.</p></div>}
              </div>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <div className="flex items-center space-x-2"><label className="block text-sm font-medium text-gray-700">Daily Overtime Hours</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'daily' ? null : 'daily'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === 'daily' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">The duration of the standard workday after which daily overtime is computed (up to the number of Double Hours if specified). If the limit is zero, overtime is not computed. For example, if Daily Hour Limit = 8 and the employee works 9 hours, 1 hour of overtime is due.</div>}</div>
                  <Input type="number" step="0.01" min="0" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('overtime_daily_hours', { valueAsNumber: true, min: { value: 0, message: 'Hours cannot be negative' } })} error={form.formState.errors.overtime_daily_hours?.message} disabled={!canEdit} />
                </div>
                <div className="relative">
                  <div className="flex items-center space-x-2"><label className="block text-sm font-medium text-gray-700">Double Overtime Hours</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'double' ? null : 'double'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === 'double' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">The duration of the standard workday after which double overtime is computed. If the limit is zero, daily double overtime is not computed. For example, if Daily Double Hour Limit = 12 and an employee works 13 hours, 1 hour of overtime is earned.</div>}</div>
                  <Input type="number" step="0.01" min="0" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('overtime_double_hours', { valueAsNumber: true, min: { value: 0, message: 'Hours cannot be negative' } })} error={form.formState.errors.overtime_double_hours?.message} disabled={!canEdit} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <div className="flex items-center space-x-2"><label className="block text-sm font-medium text-gray-700">Weekly Overtime Hours</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'weekly' ? null : 'weekly'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === 'weekly' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">The number of hours in the standard work week after which weekly overtime is computed. If the limit is zero, then the weekly overtime is not computed. For example, if Weekly Hour Limit = 40 and an employee works 41 hours, 1 hour of overtime is earned.</div>}</div>
                  <Input type="number" step="0.01" min="0" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('overtime_weekly_hours', { valueAsNumber: true, min: { value: 0, message: 'Hours cannot be negative' } })} error={form.formState.errors.overtime_weekly_hours?.message} disabled={!canEdit} />
                </div>
                <div className="relative">
                  <div className="flex items-center space-x-2"><label className="block text-sm font-medium text-gray-700">6th Day Rate</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === '6thDay' ? null : '6thDay'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === '6thDay' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">The Rate paid if overtime is applicable when an employee works 6 days in a row.</div>}</div>
                  <Input type="number" step="0.01" min="0" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('overtime_6th_day_rate', { valueAsNumber: true, min: { value: 0, message: 'Rate cannot be negative' } })} error={form.formState.errors.overtime_6th_day_rate?.message} disabled={!canEdit} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <div className="flex items-center space-x-2"><label className="block text-sm font-medium text-gray-700">7th Day Rate</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === '7thDay' ? null : '7thDay'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === '7thDay' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">The Rate paid if overtime is applicable when an employee works 7 days in a row.</div>}</div>
                  <Input type="number" step="0.01" min="0" className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" {...registerWithTracking('overtime_7th_day_rate', { valueAsNumber: true, min: { value: 0, message: 'Rate cannot be negative' } })} error={form.formState.errors.overtime_7th_day_rate?.message} disabled={!canEdit} />
                </div>
                <div className="relative flex items-center">
                  <div className="flex items-center space-x-2"><input type="checkbox" {...registerWithTracking('overtime_weighted_average')} className="h-4 w-4 text-primary-600" disabled={!canEdit} /><label className="text-sm text-gray-700">Use Weighted Average</label><button type="button" onClick={(e) => { e.preventDefault(); setOpenTooltip(openTooltip === 'weighted' ? null : 'weighted'); }} className="text-gray-400 hover:text-gray-600 focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" /></svg></button>{openTooltip === 'weighted' && <div className="absolute z-10 bg-gray-900 text-white text-sm rounded-lg p-3 w-72 -right-20 top-6 shadow-lg">When selected, California's weighted average overtime will be activated daily.</div>}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Time Zone Settings */}
          <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Time Zone Settings</h3>
            <Select label="Time Zone" {...registerWithTracking('time_zone')} className="w-full disabled:bg-gray-100" disabled={!canEdit}>
              <option value="UTC">UTC</option>
              <option value="US/Eastern">US/Eastern</option>
              <option value="US/Central">US/Central</option>
              <option value="US/Mountain">US/Mountain</option>
              <option value="US/Pacific">US/Pacific</option>
              <option value="America/New_York">America/New_York</option>
              <option value="America/Chicago">America/Chicago</option>
              <option value="America/Denver">America/Denver</option>
              <option value="America/Los_Angeles">America/Los_Angeles</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-4 pt-6 mt-8 border-t">
        <Button type="button" variant="outline" onClick={handleCancel} disabled={editedFields.length === 0 || isLoading || !canEdit}>
          Cancel
        </Button>
        <Button type="submit" disabled={editedFields.length === 0 || isLoading || !canEdit}>
          {isLoading ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
} 