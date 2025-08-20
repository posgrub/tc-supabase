import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';
import { fetchData, updateData } from '@/lib/api';
import LoadingSpinner from '../LoadingSpinner';

interface LaborGroup {
  id: number;
  name: string;
  labor_group_number: number;
  restaurant_id: number;
}

interface Job {
  jobs_id: number;
  job_number: number;
  name: string;
  labor_group_number: number;
  restaurant_id: number;
  grace_periods_early_in: number;
  grace_periods_early_out: number;
  grace_periods_late_in: number;
  grace_periods_late_out: number;
  overtime_daily: number;
  overtime_double: number;
  overtime_weekly: number;
  overtime_consecutive_day_overtime: boolean;
  overtime_warning_hours: number;
  break1_duration: number;
  break2_duration: number;
  break1_required: number;
  break2_required: number;
  break1_after: number;
  break2_after: number;
  is_admin: boolean;
  is_employee: boolean;
}

interface JobsFormProps {
  canEdit?: boolean;
}

export function JobsForm({ canEdit = false }: JobsFormProps) {
  const { restaurant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [laborGroups, setLaborGroups] = useState<LaborGroup[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<Job>({
    mode: 'onSubmit',
    defaultValues: {
      grace_periods_early_in: 0,
      grace_periods_early_out: 0,
      grace_periods_late_in: 0,
      grace_periods_late_out: 0,
      overtime_daily: 0,
      overtime_double: 0,
      overtime_weekly: 0,
      overtime_warning_hours: 0,
      break1_duration: 0,
      break2_duration: 0,
      break1_required: 0,
      break2_required: 0,
      break1_after: 0,
      break2_after: 0,
      is_admin: false,
      is_employee: false
    }
  });

  useEffect(() => {
    const fetchJobsAndGroups = async () => {
      try {
        const [jobsData, groupsData] = await Promise.all([
          fetchData(`/api/jobs/${restaurant?.restaurant_id}`),
          fetchData(`/api/labor-groups/${restaurant?.restaurant_id}`)
        ]);
        setJobs(jobsData);
        const sortedGroups = groupsData.sort((a: LaborGroup, b: LaborGroup) => 
          a.labor_group_number - b.labor_group_number
        );
        setLaborGroups(sortedGroups);
      } catch (error) {
        toast.error('Error loading jobs data');
      } finally {
        setLoading(false);
      }
    };

    if (restaurant?.restaurant_id) {
      fetchJobsAndGroups();
    }
  }, [restaurant?.restaurant_id]);

  const onSubmit = async (data: Job) => {
    try {
      // Convert empty string values to 0 for numeric fields
      const processedData = {
        ...data,
        grace_periods_early_in: data.grace_periods_early_in || 0,
        grace_periods_early_out: data.grace_periods_early_out || 0,
        grace_periods_late_in: data.grace_periods_late_in || 0,
        grace_periods_late_out: data.grace_periods_late_out || 0,
        overtime_daily: data.overtime_daily || 0,
        overtime_double: data.overtime_double || 0,
        overtime_weekly: data.overtime_weekly || 0,
        overtime_warning_hours: data.overtime_warning_hours || 0,
        break1_duration: data.break1_duration || 0,
        break2_duration: data.break2_duration || 0,
        break1_required: data.break1_required || 0,
        break2_required: data.break2_required || 0,
        break1_after: data.break1_after || 0,
        break2_after: data.break2_after || 0,
        jobs_id: selectedJob?.jobs_id
      };

      await updateData(`/api/jobs/${restaurant?.restaurant_id}`, processedData);
      toast.success('Job updated successfully');
      
      // Refresh the jobs list
      const jobsData = await fetchData(`/api/jobs/${restaurant?.restaurant_id}`);
      setJobs(jobsData);
      const updatedSelectedJob = jobsData.find((j: Job) => j.jobs_id === selectedJob?.jobs_id);
      if (updatedSelectedJob) {
        setSelectedJob(updatedSelectedJob);
        reset(updatedSelectedJob);
      }
    } catch (error) {
      toast.error('Error updating job');
    }
  };

  const handleSelectJob = (job: Job) => {
    // Ensure all numeric fields have a value when selecting
    const processedJob = {
      ...job,
      grace_periods_early_in: job.grace_periods_early_in || 0,
      grace_periods_early_out: job.grace_periods_early_out || 0,
      grace_periods_late_in: job.grace_periods_late_in || 0,
      grace_periods_late_out: job.grace_periods_late_out || 0,
      overtime_daily: job.overtime_daily || 0,
      overtime_double: job.overtime_double || 0,
      overtime_weekly: job.overtime_weekly || 0,
      overtime_warning_hours: job.overtime_warning_hours || 0,
      break1_duration: job.break1_duration || 0,
      break2_duration: job.break2_duration || 0,
      break1_required: job.break1_required || 0,
      break2_required: job.break2_required || 0,
      break1_after: job.break1_after || 0,
      break2_after: job.break2_after || 0
    };
    setSelectedJob(processedJob);
    reset(processedJob);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setSelectedJob(null);
    setIsEditing(false);
    reset();
  };

  const getInputClassName = (fieldName: keyof Job) => {
    const baseClasses = "mt-1 block w-full rounded-md border px-2 py-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";
    return `${baseClasses} ${
      errors[fieldName] 
        ? "border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500" 
        : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
    } ${!canEdit ? 'bg-gray-50 cursor-not-allowed' : ''}`;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-200px)]">
      {/* Left Side - Jobs List */}
      <div className="w-1/3 bg-white shadow rounded-lg p-4 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Jobs List</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="space-y-1">
            {jobs.map((job) => (
              <div
                key={job.jobs_id}
                className={`p-2 rounded cursor-pointer hover:bg-gray-50 ${
                  selectedJob?.jobs_id === job.jobs_id ? 'bg-blue-50 border border-blue-200' : 'border border-gray-200'
                }`}
                onClick={() => handleSelectJob(job)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900 text-sm">{job.name}</h3>
                    <p className="text-xs text-gray-500">
                      #{job.job_number} • {
                        laborGroups.find(
                          g => g.labor_group_number === job.labor_group_number && g.restaurant_id === job.restaurant_id
                        )?.name
                      }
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
        {selectedJob ? (
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {canEdit ? 'Edit Job' : 'View Job'}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Job Number</label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {selectedJob.job_number}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Job Name</label>
                  <input
                    type="text"
                    {...register('name', { required: true })}
                    className={getInputClassName('name')}
                    disabled={!canEdit}
                  />
                  {errors.name && <p className="mt-1 text-sm text-red-600">Job name is required</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Labor Group</label>
                <select
                  {...register('labor_group_number', { required: true })}
                  className={getInputClassName('labor_group_number')}
                  disabled={!canEdit}
                >
                  {laborGroups.map((group) => (
                    <option key={group.id} value={group.labor_group_number}>
                      {group.name} (#{group.labor_group_number})
                    </option>
                  ))}
                </select>
                {errors.labor_group_number && <p className="mt-1 text-sm text-red-600">Labor group is required</p>}
              </div>

              {/* Grace Periods Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Grace Periods</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Early In (minutes)</label>
                    <input
                      type="number"
                      {...register('grace_periods_early_in', { valueAsNumber: true })}
                      className={getInputClassName('grace_periods_early_in')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Early Out (minutes)</label>
                    <input
                      type="number"
                      {...register('grace_periods_early_out', { valueAsNumber: true })}
                      className={getInputClassName('grace_periods_early_out')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Late In (minutes)</label>
                    <input
                      type="number"
                      {...register('grace_periods_late_in', { valueAsNumber: true })}
                      className={getInputClassName('grace_periods_late_in')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Late Out (minutes)</label>
                    <input
                      type="number"
                      {...register('grace_periods_late_out', { valueAsNumber: true })}
                      className={getInputClassName('grace_periods_late_out')}
                      disabled={!canEdit}
                    />
                  </div>
                </div>
              </div>

              {/* Overtime Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Overtime Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Daily Overtime Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_daily', { valueAsNumber: true })}
                      className={getInputClassName('overtime_daily')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Weekly Overtime Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_weekly', { valueAsNumber: true })}
                      className={getInputClassName('overtime_weekly')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Double Overtime Rate</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_double', { valueAsNumber: true })}
                      className={getInputClassName('overtime_double')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Warning Hours</label>
                    <input
                      type="number"
                      {...register('overtime_warning_hours', { valueAsNumber: true })}
                      className={getInputClassName('overtime_warning_hours')}
                      disabled={!canEdit}
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('overtime_consecutive_day_overtime')}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={!canEdit}
                    />
                    <span className="ml-2 text-sm text-gray-700">Consecutive Day Overtime</span>
                  </label>
                </div>
              </div>

              {/* Break Settings Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Break Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 1 Duration (minutes)</label>
                    <input
                      type="number"
                      {...register('break1_duration', { valueAsNumber: true })}
                      className={getInputClassName('break1_duration')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 2 Duration (minutes)</label>
                    <input
                      type="number"
                      {...register('break2_duration', { valueAsNumber: true })}
                      className={getInputClassName('break2_duration')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 1 Required (hours)</label>
                    <input
                      type="number"
                      {...register('break1_required', { valueAsNumber: true })}
                      className={getInputClassName('break1_required')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 2 Required (hours)</label>
                    <input
                      type="number"
                      {...register('break2_required', { valueAsNumber: true })}
                      className={getInputClassName('break2_required')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 1 After (hours)</label>
                    <input
                      type="number"
                      {...register('break1_after', { valueAsNumber: true })}
                      className={getInputClassName('break1_after')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Break 2 After (hours)</label>
                    <input
                      type="number"
                      {...register('break2_after', { valueAsNumber: true })}
                      className={getInputClassName('break2_after')}
                      disabled={!canEdit}
                    />
                  </div>
                </div>
              </div>

              {/* Job Type Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Job Type</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('is_admin')}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={!canEdit}
                    />
                    <span className="ml-2 text-sm text-gray-700">Admin Job</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('is_employee')}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={!canEdit}
                    />
                    <span className="ml-2 text-sm text-gray-700">Employee Job</span>
                  </label>
                </div>
              </div>

              {canEdit && (
                <div className="flex justify-end space-x-2 pt-4 border-t">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </form>
          </div>
        ) : (
          <div className="flex justify-center items-center h-full bg-white shadow rounded-lg">
            <p className="text-gray-500">Select a job to view or edit details</p>
          </div>
        )}
      </div>
    </div>
  );
} 