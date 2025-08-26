import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';
import { fetchData, updateData } from '@/lib/api';
import LoadingSpinner from '../LoadingSpinner';
import { HelpCircle } from 'lucide-react';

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
  shortcut1_clock_in?: string;
  shortcut1_clock_out?: string;
  shortcut2_clock_in?: string;
  shortcut2_clock_out?: string;
  shortcut3_clock_in?: string;
  shortcut3_clock_out?: string;
  shortcut4_clock_in?: string;
  shortcut4_clock_out?: string;
  shortcut5_clock_in?: string;
  shortcut5_clock_out?: string;
  shortcut6_clock_in?: string;
  shortcut6_clock_out?: string;
  shortcut7_clock_in?: string;
  shortcut7_clock_out?: string;
  shortcut8_clock_in?: string;
  shortcut8_clock_out?: string;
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
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipText, setTooltipText] = useState('');
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  const { register, handleSubmit, control, reset, setValue, formState: { errors } } = useForm<Job>({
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
      shortcut1_clock_in: '',
      shortcut1_clock_out: '',
      shortcut2_clock_in: '',
      shortcut2_clock_out: '',
      shortcut3_clock_in: '',
      shortcut3_clock_out: '',
      shortcut4_clock_in: '',
      shortcut4_clock_out: '',
      shortcut5_clock_in: '',
      shortcut5_clock_out: '',
      shortcut6_clock_in: '',
      shortcut6_clock_out: '',
      shortcut7_clock_in: '',
      shortcut7_clock_out: '',
      shortcut8_clock_in: '',
      shortcut8_clock_out: '',
      is_admin: false,
      is_employee: false
    }
  });

  // Validation function for time format
  const validateTimeFormat = (time: string): boolean => {
    if (!time) return true; // Empty is valid
    const timeRegex = /^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$/;
    return timeRegex.test(time);
  };

  // Get validation error for a shortcut field
  const getShortcutError = (fieldName: keyof Job): string | undefined => {
    const value = (selectedJob as any)?.[fieldName] || '';
    if (value && !validateTimeFormat(value)) {
      return 'Time must be in HH:MM AM/PM format (e.g., 10:30 AM)';
    }
    return undefined;
  };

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
      // Validate shortcuts format before submitting
      const shortcutFields = [
        'shortcut1_clock_in', 'shortcut1_clock_out',
        'shortcut2_clock_in', 'shortcut2_clock_out',
        'shortcut3_clock_in', 'shortcut3_clock_out',
        'shortcut4_clock_in', 'shortcut4_clock_out',
        'shortcut5_clock_in', 'shortcut5_clock_out',
        'shortcut6_clock_in', 'shortcut6_clock_out',
        'shortcut7_clock_in', 'shortcut7_clock_out',
        'shortcut8_clock_in', 'shortcut8_clock_out'
      ];

      for (const field of shortcutFields) {
        const value = (data as any)[field];
        if (value && !validateTimeFormat(value)) {
          toast.error(`Invalid time format in ${field.replace(/_/g, ' ')}. Use HH:MM AM/PM format.`);
          return;
        }
      }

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
        shortcut1_clock_in: data.shortcut1_clock_in || '',
        shortcut1_clock_out: data.shortcut1_clock_out || '',
        shortcut2_clock_in: data.shortcut2_clock_in || '',
        shortcut2_clock_out: data.shortcut2_clock_out || '',
        shortcut3_clock_in: data.shortcut3_clock_in || '',
        shortcut3_clock_out: data.shortcut3_clock_out || '',
        shortcut4_clock_in: data.shortcut4_clock_in || '',
        shortcut4_clock_out: data.shortcut4_clock_out || '',
        shortcut5_clock_in: data.shortcut5_clock_in || '',
        shortcut5_clock_out: data.shortcut5_clock_out || '',
        shortcut6_clock_in: data.shortcut6_clock_in || '',
        shortcut6_clock_out: data.shortcut6_clock_out || '',
        shortcut7_clock_in: data.shortcut7_clock_in || '',
        shortcut7_clock_out: data.shortcut7_clock_out || '',
        shortcut8_clock_in: data.shortcut8_clock_in || '',
        shortcut8_clock_out: data.shortcut8_clock_out || '',
        is_admin: selectedJob?.is_admin || false,
        is_employee: selectedJob?.is_employee || false,
        jobs_id: selectedJob?.jobs_id
      };

      const response = await updateData(`/api/jobs/${restaurant?.restaurant_id}`, processedData);
      toast.success('Job updated successfully');
      
      // Debug: Log what we're sending and what we get back
      console.log('Data sent to backend:', processedData);
      console.log('Response from backend:', response);
      
      // Use the response data directly instead of fetching fresh data
      if (response) {
        // Update the selected job with the response data
        setSelectedJob(response);
        reset(response);
        
        // Update the jobs list with the new data
        setJobs(prevJobs => 
          prevJobs.map(job => 
            job.jobs_id === response.jobs_id ? response : job
          )
        );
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
      break2_after: job.break2_after || 0,
      shortcut1_clock_in: job.shortcut1_clock_in || '',
      shortcut1_clock_out: job.shortcut1_clock_out || '',
      shortcut2_clock_in: job.shortcut2_clock_in || '',
      shortcut2_clock_out: job.shortcut2_clock_out || '',
      shortcut3_clock_in: job.shortcut3_clock_in || '',
      shortcut3_clock_out: job.shortcut3_clock_out || '',
      shortcut4_clock_in: job.shortcut4_clock_in || '',
      shortcut4_clock_out: job.shortcut4_clock_out || '',
      shortcut5_clock_in: job.shortcut5_clock_in || '',
      shortcut5_clock_out: job.shortcut5_clock_out || '',
      shortcut6_clock_in: job.shortcut6_clock_in || '',
      shortcut6_clock_out: job.shortcut6_clock_out || '',
      shortcut7_clock_in: job.shortcut7_clock_in || '',
      shortcut7_clock_out: job.shortcut7_clock_out || '',
      shortcut8_clock_in: job.shortcut8_clock_in || '',
      shortcut8_clock_out: job.shortcut8_clock_out || ''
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

  const showTooltipInfo = (text: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent event bubbling
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipText(text);
    setTooltipPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 10
    });
    setShowTooltip(true);
  };

  const hideTooltip = () => {
    setShowTooltip(false);
  };

  const handlePageClick = () => {
    setShowTooltip(false);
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
    <div className="flex gap-6 h-[calc(100vh-200px)]" onClick={handlePageClick}>
      {/* Custom Tooltip */}
      {showTooltip && (
        <div
          className="fixed z-50 bg-gray-900 text-white text-sm rounded-lg px-3 py-2 shadow-lg max-w-xs"
          style={{
            left: tooltipPosition.x - 100,
            top: tooltipPosition.y - 50,
            transform: 'translateX(-50%)'
          }}
        >
          {tooltipText}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
        </div>
      )}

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
                
                {/* Clock In Sub-section */}
                <div className="mb-4">
                  <h4 className="text-md font-medium text-gray-800 mb-3">Clock In</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 flex items-center">
                        Early In (minutes)
                        <button
                          type="button"
                          className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                                                  onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee may clock in early without requiring manager approval. If this value is zero, then the early clock in grace period is not enforced. The user can clock in as early as they want without requiring manager approval.",
                          e
                        )}
                        >
                          <HelpCircle size={16} />
                        </button>
                      </label>
                      <input
                        type="number"
                        {...register('grace_periods_early_in', { valueAsNumber: true })}
                        className={getInputClassName('grace_periods_early_in')}
                        disabled={!canEdit}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 flex items-center">
                        Late In (minutes)
                        <button
                          type="button"
                          className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                                                  onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee may clock in late without requiring manager approval. If this value is zero then the late clock in grace period is not enforced. The user can clock in as late as they want without requiring manager approval.",
                          e
                        )}
                        >
                          <HelpCircle size={16} />
                        </button>
                      </label>
                      <input
                        type="number"
                        {...register('grace_periods_late_in', { valueAsNumber: true })}
                        className={getInputClassName('grace_periods_late_in')}
                        disabled={!canEdit}
                      />
                    </div>
                  </div>
                </div>

                {/* Clock Out Sub-section */}
                <div>
                  <h4 className="text-md font-medium text-gray-800 mb-3">Clock Out</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 flex items-center">
                        Early Out (minutes)
                        <button
                          type="button"
                          className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                                                  onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee may clock out early without requiring manager approval. If this value is zero, then the early clock out grace period is not enforced. The user can clock out as early as they want without requiring manager approval.",
                          e
                        )}
                        >
                          <HelpCircle size={16} />
                        </button>
                      </label>
                      <input
                        type="number"
                        {...register('grace_periods_early_out', { valueAsNumber: true })}
                        className={getInputClassName('grace_periods_early_out')}
                        disabled={!canEdit}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 flex items-center">
                        Late Out (minutes)
                        <button
                          type="button"
                          className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                                                  onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee may clock out late without requiring manager approval. If this value is zero then the late clock out grace period is not enforced. The user can clock out as late as they want without requiring manager approval.",
                          e
                        )}
                        >
                          <HelpCircle size={16} />
                        </button>
                      </label>
                      <input
                        type="number"
                        {...register('grace_periods_late_out', { valueAsNumber: true })}
                        className={getInputClassName('grace_periods_late_out')}
                        disabled={!canEdit}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Overtime Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Overtime Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Daily Overtime Rate
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The daily overtime multiplier rate, up to 999.99, for each Job. Example, if the daily overtime rate is time plus one half, 1.50 should be entered.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_daily', { valueAsNumber: true })}
                      className={getInputClassName('overtime_daily')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Weekly Overtime Rate
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The weekly overtime multiplier rate, up to 999.99, for each Job. Example, if the weekly overtime rate is double that of the standard hourly rate, 2.00 should be entered.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_weekly', { valueAsNumber: true })}
                      className={getInputClassName('overtime_weekly')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Double Overtime Rate
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The double overtime multiplier rate, up to 999.99, for each Job. Example, if the double overtime rate is time plus one, 2.00 should be entered.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('overtime_double', { valueAsNumber: true })}
                      className={getInputClassName('overtime_double')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Warning Hours
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The user must receive approval to clock in if the 'Overtime Must be Approved' Job Right is turned on and the number of hours the employee has worked during the current pay period week exceeds Overtime Warning Hours.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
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
                    <span className="ml-2 text-sm text-gray-700 flex items-center">
                      Consecutive Day Overtime
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "Turn this option on if the employee's hours are eligible for Consecutive Day Overtime.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </span>
                  </label>
                </div>
              </div>

              {/* Break Settings Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Break Settings</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 1 Duration (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, after which the employee's pay is docked. Example, if an employee is on break for 30 minutes and the Dock Pay option is set to 15 minutes, then only the first 15 minutes of the break is paid.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break1_duration', { valueAsNumber: true })}
                      className={getInputClassName('break1_duration')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 2 Duration (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, after which the employee's pay is docked. Example, if an employee is on break for 30 minutes and the dock pay option is set to 15 minutes, then only the first 15 minutes of the break is paid.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break2_duration', { valueAsNumber: true })}
                      className={getInputClassName('break2_duration')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 1 Required (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee must break if they have been on break longer than the minimum limit.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break1_required', { valueAsNumber: true })}
                      className={getInputClassName('break1_required')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 2 Required (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, that the employee must remain on break if they have been on break longer than the minimum limit.",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break2_required', { valueAsNumber: true })}
                      className={getInputClassName('break2_required')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 1 After (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, after which the employee must remain on the \"Required Break\".",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break1_after', { valueAsNumber: true })}
                      className={getInputClassName('break1_after')}
                      disabled={!canEdit}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 flex items-center">
                      Break 2 After (minutes)
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "The number of minutes, up to 999, after which the employee must remain on the \"Required Break\".",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </label>
                    <input
                      type="number"
                      {...register('break2_after', { valueAsNumber: true })}
                      className={getInputClassName('break2_after')}
                      disabled={!canEdit}
                    />
                  </div>
                </div>
              </div>

              {/* Shortcuts Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Shortcuts</h3>
                <p className="text-sm text-gray-600 mb-4">
                  The eight most commonly worked shifts to be entered in the Schedule. Default clock in and clock out times should be configured for each Job.
                </p>
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                    <div key={num} className="grid grid-cols-3 gap-4 items-start">
                      <div className="text-sm font-medium text-gray-700 pt-2">{num}.</div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Clock In</label>
                        <input
                          type="text"
                          {...register(`shortcut${num}_clock_in` as keyof Job)}
                          placeholder="10:30 AM"
                          className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            getShortcutError(`shortcut${num}_clock_in` as keyof Job) 
                              ? 'border-red-500 bg-red-50' 
                              : 'border-gray-300'
                          }`}
                          disabled={!canEdit}
                          onBlur={(e) => {
                            const value = e.target.value;
                            if (value && !validateTimeFormat(value)) {
                              e.target.classList.add('border-red-500', 'bg-red-50');
                            } else {
                              e.target.classList.remove('border-red-500', 'bg-red-50');
                            }
                          }}
                        />
                        {getShortcutError(`shortcut${num}_clock_in` as keyof Job) && (
                          <p className="mt-1 text-xs text-red-600">
                            {getShortcutError(`shortcut${num}_clock_in` as keyof Job)}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Clock Out</label>
                        <input
                          type="text"
                          {...register(`shortcut${num}_clock_out` as keyof Job)}
                          placeholder="04:30 PM"
                          className={`w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                            getShortcutError(`shortcut${num}_clock_out` as keyof Job) 
                              ? 'border-red-500 bg-red-50' 
                              : 'border-gray-300'
                          }`}
                          disabled={!canEdit}
                          onBlur={(e) => {
                            const value = e.target.value;
                            if (value && !validateTimeFormat(value)) {
                              e.target.classList.add('border-red-500', 'bg-red-50');
                            } else {
                              e.target.classList.remove('border-red-500', 'bg-red-50');
                            }
                          }}
                        />
                        {getShortcutError(`shortcut${num}_clock_out` as keyof Job) && (
                          <p className="mt-1 text-xs text-red-600">
                            {getShortcutError(`shortcut${num}_clock_out` as keyof Job)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-xs text-blue-800">
                    <strong>Format:</strong> Use HH:MM AM/PM format (e.g., 10:30 AM, 4:30 PM, 12:00 AM)
                  </p>
                </div>
              </div>

              {/* Job Type Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Job Type</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="jobType"
                      value="admin"
                      checked={selectedJob?.is_admin || false}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedJob(prev => prev ? {
                            ...prev,
                            is_admin: true,
                            is_employee: false
                          } : null);
                          // Update the form values
                          setValue('is_admin', true);
                          setValue('is_employee', false);
                        }
                      }}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={!canEdit}
                    />
                    <span className="ml-2 text-sm text-gray-700 flex items-center">
                      Admin Job
                      <button
                        type="button"
                        className="ml-1 text-blue-500 hover:text-blue-700 transition-colors"
                        onClick={(e) => showTooltipInfo(
                          "Manager Clock In and Out Approval Rights",
                          e
                        )}
                      >
                        <HelpCircle size={16} />
                      </button>
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="jobType"
                      value="employee"
                      checked={selectedJob?.is_employee || false}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedJob(prev => prev ? {
                            ...prev,
                            is_admin: false,
                            is_employee: true
                          } : null);
                          // Update the form values
                          setValue('is_admin', false);
                          setValue('is_employee', true);
                        }
                      }}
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