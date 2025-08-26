import React, { useEffect, useState, ChangeEvent } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { toast } from 'react-hot-toast';
import { format, differenceInMinutes, parse } from 'date-fns';
import { fetchData, createData } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { calculatePayPeriod } from '@/utils/payPeriod';

// Add API base URL constant at the top of the file after imports
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface TimeCard {
  id: number;
  jobs_id: number;
  owner_id: number;
  restaurant_id: number;
  time_card_id?: number;
  pay_rate: number;
  time_in: string;
  time_out: string;
  break1_time_in: string | null;  // TIME type (hh:mm)
  break1_time_out: string | null; // TIME type (hh:mm)
  break2_time_in: string | null;  // TIME type (hh:mm)
  break2_time_out: string | null; // TIME type (hh:mm)
  break1_new_time_in?: string | null;
  break1_new_time_out?: string | null;
  break2_new_time_in?: string | null;
  break2_new_time_out?: string | null;
  declared_tips?: number;
  sales_adjust?: number;
  charge_tip_adjust?: number;
  advance?: number;
  total_hours: number;
  date_in: string;
  date_out: string;
  adjustment1?: number;
  adjustment2?: number;
  adjustment3?: number;
  adjustment4?: number;
  jobs?: {
    jobs_id: number;
    name: string;
  } | null;
}

interface Employee {
  owner_id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  status: 'Active' | 'Inactive' | 'Terminated';
  currentTimeCard?: {
    time_in: string;
    time_out?: string;
  };
  jobs?: { 
    id: number; 
    pay_rate: number;
    job_name: string;
  }[];
}

interface Job {
  jobs_id: number;
  job_name: string;
  pay_rate: number;
  name: string;
}

interface TimeCardsFormProps {
  restaurantId: number;
  canEdit?: boolean;
}

interface FormData {
  jobs_id: string;
  pay_rate: string;
  time_in: string;
  time_out: string;
  break1_time_in: string;
  break1_time_out: string;
  break2_time_in: string;
  break2_time_out: string;
  total_hours: string;
  date_in: string;
  date_out: string;
  adjustment1?: string;
  adjustment2?: string;
  adjustment3?: string;
  adjustment4?: string;
  break1_new_time_in: string;
  break1_new_time_out: string;
  break2_new_time_in: string;
  break2_new_time_out: string;
  daily_ot_pay: string;
  weekly_ot_pay: string;
  double_ot_pay: string;
  sixth_day_ot_pay: string;
  seventh_day_ot_pay: string;
}

interface RestaurantSettings {
  continuous_start_date: string;
  continuous_length: number;
  payroll_type: string;
  bi_monthly_start_date: number;
  bi_monthly_end_date: number;
  bi_monthly_day_of_week?: string;
  time_zone: string;
  // ... other settings ...
}

const TimeCardsForm: React.FC<TimeCardsFormProps> = ({ restaurantId, canEdit = false }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [status, setStatus] = useState<'none' | 'on_clock' | 'off_clock' | 'time_clock'>('none');
  const [timeCards, setTimeCards] = useState<TimeCard[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTimeCard, setSelectedTimeCard] = useState<TimeCard | null>(null);
  const [restaurantSettings, setRestaurantSettings] = useState<RestaurantSettings | null>(null);
  const [previousEmployee, setPreviousEmployee] = useState<Employee | null>(null);
  // Add state for job filter
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>('');
  // Add state for all time cards (for time_clock status)
  const [allTimeCards, setAllTimeCards] = useState<TimeCard[]>([]);

  const { register, handleSubmit, reset, setValue, getValues, watch, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      jobs_id: '',
      pay_rate: '',
      time_in: '',
      time_out: '',
      break1_time_in: '',
      break1_time_out: '',
      break2_time_in: '',
      break2_time_out: '',
      total_hours: '0',
      date_in: format(new Date(), 'yyyy-MM-dd'),
      date_out: format(new Date(), 'yyyy-MM-dd'),
      adjustment1: '',
      adjustment2: '',
      adjustment3: '',
      adjustment4: '',
      break1_new_time_in: '',
      break1_new_time_out: '',
      break2_new_time_in: '',
      break2_new_time_out: '',
      daily_ot_pay: '',
      weekly_ot_pay: '',
      double_ot_pay: '',
      sixth_day_ot_pay: '',
      seventh_day_ot_pay: ''
    }
  });

  const watchTimeIn = watch('time_in');
  const watchTimeOut = watch('time_out');
  const watchBreak1In = watch('break1_time_in');
  const watchBreak1Out = watch('break1_time_out');
  const watchBreak2In = watch('break2_time_in');
  const watchBreak2Out = watch('break2_time_out');

  // Disable breaks unless both time_in and time_out are set
  const breaksDisabled = !(watchTimeIn && watchTimeOut);

  // Disable Break 2 unless Break 1 On and Off are filled out
  const break1Filled =
    !!watchBreak1In &&
    !!watchBreak1Out &&
    watchBreak1In.length >= 4 && // 'HH:mm' or 'HH:mm:ss'
    watchBreak1Out.length >= 4;
  const break2Disabled = breaksDisabled || !break1Filled;

  // Update the useEffect that sets the date range based on restaurantSettings
  useEffect(() => {
    if (restaurantSettings) {
      const { from, to } = calculatePayPeriod(restaurantSettings);
      setDateRange({
        from: format(from, 'yyyy-MM-dd'),
        to: format(to, 'yyyy-MM-dd')
      });
    }
  }, [restaurantSettings]);

  // Fetch employees for the restaurant
  useEffect(() => {
    const fetchEmployeesData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchData(`/api/employees/${restaurantId}`);
        // Fetch jobs for mapping
        const allJobs = await fetchData(`/api/jobs/${restaurantId}`);
        
        // Process employees based on status
        let employeesList: Employee[];
        if (status === 'time_clock') {
          // For time_clock status, show all employees
          employeesList = data.map((emp: any) => {
            const jobsArr: { id: number; pay_rate: number; job_name: string }[] = [];
            for (let i = 1; i <= 6; i++) {
              const jobId = emp[`job${i}`];
              const payRate = emp[`pay_rate${i}`];
              if (jobId) {
                const jobDetails = allJobs.find((job: any) => job.jobs_id.toString() === jobId.toString());
                if (jobDetails) {
                  jobsArr.push({
                    id: parseInt(jobId),
                    pay_rate: parseFloat(payRate) || 0,
                    job_name: jobDetails.name
                  });
                }
              }
            }
            // Ensure owner_id is set from employee_id if not present
            const owner_id = emp.owner_id || emp.employee_id || emp.id;
            return { ...emp, owner_id: parseInt(owner_id), jobs: jobsArr };
          });
        } else {
          // For other statuses, only show active employees
          employeesList = data.filter((emp: Employee) => emp.status === 'Active').map((emp: any) => {
            const jobsArr: { id: number; pay_rate: number; job_name: string }[] = [];
            for (let i = 1; i <= 6; i++) {
              const jobId = emp[`job${i}`];
              const payRate = emp[`pay_rate${i}`];
              if (jobId) {
                const jobDetails = allJobs.find((job: any) => job.jobs_id.toString() === jobId.toString());
                if (jobDetails) {
                  jobsArr.push({
                    id: parseInt(jobId),
                    pay_rate: parseFloat(payRate) || 0,
                    job_name: jobDetails.name
                  });
                }
              }
            }
            // Ensure owner_id is set from employee_id if not present
            const owner_id = emp.owner_id || emp.employee_id || emp.id;
            return { ...emp, owner_id: parseInt(owner_id), jobs: jobsArr };
          });
        }
        
        // Remove duplicates based on owner_id
        const uniqueEmployees = employeesList.filter((emp, index, self) => 
          index === self.findIndex(e => e.owner_id === emp.owner_id)
        );
        
        console.log('Original employees count:', employeesList.length);
        console.log('Unique employees count:', uniqueEmployees.length);
        if (employeesList.length !== uniqueEmployees.length) {
          console.warn('Duplicate employees found and removed');
        }
        
        setEmployees(uniqueEmployees);
        setFilteredEmployees(uniqueEmployees);
        // Automatically select the first employee if available
        if (employeesList.length > 0) {
          handleEmployeeSelect(employeesList[0]);
        }
      } catch (err) {
        console.error('Error fetching employees:', err);
        setError('Failed to load employees');
        toast.error('Failed to load employees');
      } finally {
        setLoading(false);
      }
    };

    if (restaurantId) {
      fetchEmployeesData();
    } else {
      console.error('No restaurant ID provided');
      setError('No restaurant selected');
    }
  }, [restaurantId, status]);

  // Fetch time cards for the current pay period
  const fetchTimeCardsData = async (employeeId?: number, fromDate?: string, toDate?: string) => {
    try {
      if (!employeeId) {
      setTimeCards([]);
        return;
      }

      const dateRange = fromDate && toDate ? `${fromDate} to ${toDate}` : '';
      console.log('Fetching time cards for:', {
        employeeId,
        restaurantId,
        dateRange
      });

      const url = new URL(`${process.env.NEXT_PUBLIC_API_URL}/timecards/${restaurantId}/${employeeId}`);
      if (dateRange) {
        url.searchParams.append('from', fromDate!);
        url.searchParams.append('to', toDate!);
      }

      console.log('Fetching time cards from:', url.toString());
      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch time cards');
      }

      const data = await response.json();
      console.log('Fetched time cards:', data);
      setTimeCards(data);
    } catch (error) {
      console.error('Error fetching time cards:', error);
      toast.error('Failed to fetch time cards');
    }
  };

  // Fetch time cards when date range changes
  useEffect(() => {
    if (dateRange.from && dateRange.to) {
      fetchTimeCardsData(selectedEmployee?.owner_id, dateRange.from, dateRange.to);
    }
  }, [dateRange.from, dateRange.to]);

  // 1. Fetch all time cards when component mounts and when needed
  useEffect(() => {
    if (dateRange.from && dateRange.to) {
      console.log('Fetching all time cards for initial load');
      fetchAllTimeCardsForPeriod(dateRange.from, dateRange.to);
    }
    // eslint-disable-next-line
  }, [dateRange.from, dateRange.to, restaurantId]);

  // 2. Filter employees when relevant data changes (but NOT when allTimeCards changes)
  useEffect(() => {
    console.log('Status filter:', status);
    console.log('Job filter:', selectedJobFilter);
    console.log('Date range:', dateRange.from, dateRange.to);
    console.log('Employees count:', employees.length);
    console.log('All time cards count:', allTimeCards.length);
    
    // Don't filter if we don't have the necessary data yet
    if (!dateRange.from || !dateRange.to || employees.length === 0) {
      console.log('Skipping filter - missing required data');
      return;
    }
    
    const filterEmployees = () => {
      // Helper to check if date range is valid
      const isValidDateRange = dateRange.from && dateRange.to && !isNaN(new Date(dateRange.from).getTime()) && !isNaN(new Date(dateRange.to).getTime());
      let filtered: Employee[];
      
      // Step 1: Apply job filter first (if selected)
      if (selectedJobFilter) {
        // Only show employees who have time cards for the selected job
        const employeeMap = new Map(employees.map(e => [String(e.employee_id), e]));
        const relevantTimeCards = allTimeCards.filter(tc => 
          String(tc.jobs_id) === selectedJobFilter
        );
        
        const employeesWithJob = Array.from(
          new Set(relevantTimeCards.map(tc => String(tc.owner_id)))
        ).map(ownerId => {
          const emp = employeeMap.get(ownerId);
          return emp || {
            owner_id: Number(ownerId),
            employee_id: String(ownerId),
            first_name: '(Unknown)',
            last_name: '(Unknown)',
            status: 'Inactive' as 'Inactive',
            jobs: [],
          };
        });
        filtered = employeesWithJob;
      } else {
        // No job filter - show all employees
        filtered = employees;
      }
      
      // Step 2: Apply status filter to the result of the job filter
      if (status === 'none') {
        // No status filter - keep current filtered list
        // (already filtered by job if applicable)
      } else if (status === 'on_clock') {
        // Only employees currently on the clock
        filtered = filtered.filter(emp => {
          return allTimeCards.some(tc => {
            const isSameEmp = String(tc.owner_id) === String(emp.owner_id);
            const isOpen = tc.time_in && !tc.time_out;
            const jobMatch = !selectedJobFilter || String(tc.jobs_id) === selectedJobFilter;
            return isSameEmp && isOpen && jobMatch;
          });
        });
      } else if (status === 'off_clock') {
        // Only employees not currently on the clock
        filtered = filtered.filter(emp => {
          const empTimeCards = allTimeCards.filter(tc => {
            const isSameEmp = String(tc.owner_id) === String(emp.owner_id);
            const jobMatch = !selectedJobFilter || String(tc.jobs_id) === selectedJobFilter;
            return isSameEmp && jobMatch;
          });
          
          if (empTimeCards.length === 0) return true;
          
          // Check if employee has any open time cards
          const hasOpenTimeCard = empTimeCards.some(tc => tc.time_in && !tc.time_out);
          return !hasOpenTimeCard;
        });
      } else if (status === 'time_clock') {
        // Only employees who worked during the pay period
        filtered = filtered.filter(emp => {
          return allTimeCards.some(tc => {
            const isSameEmp = String(tc.owner_id) === String(emp.owner_id);
            const inRange = tc.time_in && new Date(tc.time_in) >= new Date(dateRange.from) && new Date(tc.time_in) <= new Date(dateRange.to);
            const jobMatch = !selectedJobFilter || String(tc.jobs_id) === selectedJobFilter;
            return isSameEmp && inRange && jobMatch;
          });
        });
      }

      console.log('Filtered employees count:', filtered.length);
      console.log('Final filtered employees:', filtered.map(e => e.first_name + ' ' + e.last_name));
      
      // Fallback: if no filters are applied and result is empty, show all employees
      if (filtered.length === 0 && status === 'none' && !selectedJobFilter) {
        console.log('No filters applied and result empty, showing all employees');
        filtered = employees;
      }
      
      // If no employees are found after filtering, clear the selected employee and time cards
      if (filtered.length === 0) {
        console.log('No employees found after filtering, clearing selection');
        setSelectedEmployee(null);
        setTimeCards([]);
        setSelectedTimeCard(null);
      } else if (selectedEmployee && !filtered.some(emp => emp.owner_id === selectedEmployee.owner_id)) {
        // If the currently selected employee is not in the filtered list, clear the selection
        console.log('Selected employee not in filtered list, clearing selection');
        setSelectedEmployee(null);
        setTimeCards([]);
        setSelectedTimeCard(null);
      }
      
      setFilteredEmployees(filtered);
    };

    filterEmployees();
  }, [status, employees, timeCards, dateRange, selectedJobFilter, allTimeCards]);

  // Fetch jobs for the restaurant
  useEffect(() => {
    const fetchJobsData = async () => {
      try {
        const data = await fetchData(`/api/jobs/${restaurantId}`);
        console.log('Fetched jobs data:', data);
        
        // Check for duplicate jobs_id values
        const jobIds = data.map(job => job.jobs_id);
        const uniqueJobIds = [...new Set(jobIds)];
        if (jobIds.length !== uniqueJobIds.length) {
          console.warn('Duplicate job IDs found:', {
            total: jobIds.length,
            unique: uniqueJobIds.length,
            duplicates: jobIds.filter((id, index) => jobIds.indexOf(id) !== index)
          });
        }
        
        setJobs(data);
      } catch (err) {
        console.error('Error fetching jobs:', err);
        toast.error('Failed to load jobs');
      }
    };

    fetchJobsData();
  }, [restaurantId]);

  // Fetch restaurant settings
  useEffect(() => {
    const fetchRestaurantSettingsData = async () => {
      try {
        const settings = await fetchData(`/api/restaurant-settings/${restaurantId}`);
        setRestaurantSettings(settings);
      } catch (err) {
        console.error('Error fetching restaurant settings:', err);
        toast.error('Failed to load restaurant settings');
      }
    };

    if (restaurantId) {
      fetchRestaurantSettingsData();
    }
  }, [restaurantId]);

  // Add a function to fetch all time cards for the restaurant and date range
  const fetchAllTimeCardsForPeriod = async (fromDate: string, toDate: string) => {
    try {
      console.log('Fetching all time cards:', {
        status,
        fromDate,
        toDate,
        restaurantId
      });

      // For on_clock status, we need ALL open time cards regardless of date
      const url = new URL(`${process.env.NEXT_PUBLIC_API_URL}/timecards/${restaurantId}`);
      if (status !== 'on_clock') {
        url.searchParams.append('from', fromDate);
        url.searchParams.append('to', toDate);
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch time cards');
      }

      const data = await response.json();
      console.log('Fetched time cards:', {
        count: data.length,
        status,
        hasOpenCards: data.some((tc: any) => !tc.time_out)
      });
      setAllTimeCards(data);
    } catch (error) {
      console.error('Error fetching all time cards:', error);
      toast.error('Failed to fetch time cards');
    }
  };

  const handleEmployeeSelect = async (employee: Employee) => {
    console.group('Employee Selection Debug');
    console.log('Selected Employee:', employee);
    
    // Reset form and set default values
    reset();
    setSelectedTimeCard(null);
    
    // Set 'date_in' to today's date
    setValue('date_in', format(new Date(), 'yyyy-MM-dd'));
    // Set 'date_out' to today's date as well (optional, for consistency)
    setValue('date_out', format(new Date(), 'yyyy-MM-dd'));
    
    // Set default times
    setValue('time_in', formatTimeForInput(new Date().toISOString()));
    setValue('time_out', '');
    
    // Set break times to empty strings initially
    setValue('break1_time_in', '');
    setValue('break1_time_out', '');
    setValue('break2_time_in', '');
    setValue('break2_time_out', '');
    
    // Set adjustments to 0.00
    setValue('adjustment1', '0.00');
    setValue('adjustment2', '0.00');
    setValue('adjustment3', '0.00');
    setValue('adjustment4', '0.00');
    
    try {
      setSelectedEmployee(employee);
      
      const employees = await fetchData(`/api/employees/${restaurantId}`);
      console.log('All Employees:', employees);
      
      const employeeDetails = employees.find((emp: any) => emp.employee_id === employee.employee_id);
      console.log('Found Employee Details:', employeeDetails);
      
      if (!employeeDetails) {
        console.error('Employee not found in database');
        throw new Error('Employee not found');
      }

      // Get all jobs for reference
      const allJobs = await fetchData(`/api/jobs/${restaurantId}`);
      console.log('All Jobs:', allJobs);
      
      // Map the jobs and pay rates
      const employeeJobs: { id: number; pay_rate: number; job_name: string }[] = [];
      
      // Check each job slot (job1 through job6) and corresponding pay rate
      for (let i = 1; i <= 6; i++) {
        const jobId = employeeDetails[`job${i}`];
        const payRate = employeeDetails[`pay_rate${i}`];
        console.log(`Checking job${i}:`, jobId, `pay_rate${i}:`, payRate);
        
        if (jobId) {
          const jobDetails = allJobs.find((job: any) => job.jobs_id.toString() === jobId.toString());
          console.log(`Found job details for job${i}:`, jobDetails);
          
          if (jobDetails) {
            employeeJobs.push({
              id: parseInt(jobId),
              pay_rate: parseFloat(payRate) || 0,
              job_name: jobDetails.name
            });
          }
        }
      }

      console.log('Mapped Employee Jobs:', employeeJobs);

             // Update the employee object with the jobs and owner_id
       const updatedEmployee = {
         ...employee,
         owner_id: employee.owner_id || parseInt(employee.employee_id), // Use existing owner_id or fallback to employee_id
         jobs: employeeJobs
       };
      console.log('Updated Employee Object:', updatedEmployee);
      
      setSelectedEmployee(updatedEmployee);

      // Set default job if available
      if (employeeJobs.length > 0) {
        setValue('jobs_id', employeeJobs[0].id.toString());
        setValue('pay_rate', employeeJobs[0].pay_rate.toString());
      }

      // Fetch time cards for the selected employee using the current pay period dates
      await fetchTimeCardsData(parseInt(employee.employee_id), dateRange.from, dateRange.to);
      
      console.log('Form values after employee selection:', {
        jobs_id: watch('jobs_id'),
        pay_rate: watch('pay_rate'),
        break1_time_in: watch('break1_time_in'),
        break1_time_out: watch('break1_time_out'),
        break2_time_in: watch('break2_time_in'),
        break2_time_out: watch('break2_time_out'),
        adjustment1: watch('adjustment1'),
        adjustment2: watch('adjustment2'),
        adjustment3: watch('adjustment3'),
        adjustment4: watch('adjustment4')
      });
    } catch (err) {
      console.error('Error in handleEmployeeSelect:', err);
      toast.error('Failed to load employee details');
    } finally {
      console.groupEnd();
    }
  };

  const handleJobChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const jobId = e.target.value;
    console.group('Job Change Debug');
    console.log('Selected job ID from dropdown:', jobId);
    console.log('All available jobs:', jobs);
    
    // Convert jobId to string for comparison since jobs_id is coming as string from API
    const selectedJob = jobs.find(job => job.jobs_id.toString() === jobId);
    console.log('Found selected job:', selectedJob);
    
    setValue('jobs_id', jobId);
    if (selectedJob) {
      // Get the pay rate from the selected employee's jobs array
      const employeeJob = selectedEmployee?.jobs?.find(job => job.id.toString() === jobId);
      console.log('Found employee job:', employeeJob);
      
      if (employeeJob) {
        console.log('Setting pay rate to:', employeeJob.pay_rate);
        setValue('pay_rate', String(employeeJob.pay_rate));
      } else {
        console.warn('No matching job found in employee jobs array');
        setValue('pay_rate', '0.00');
      }
    } else {
      console.warn('No job found for ID:', jobId);
      setValue('pay_rate', '0.00');
    }
    console.groupEnd();
  };

  const calculateTotalHours = (): string => {
    const timeIn = watch('time_in');
    const timeOut = watch('time_out');
    const dateIn = watch('date_in');
    const dateOut = watch('date_out');
    
    if (timeIn && timeOut && dateIn && dateOut) {
      try {
        // Combine date and time for proper calculation
        const startDateTime = new Date(`${dateIn}T${timeIn}`);
        const endDateTime = new Date(`${dateOut}T${timeOut}`);
        
        // Calculate break times
        const break1In = watch('break1_time_in');
        const break1Out = watch('break1_time_out');
        const break2In = watch('break2_time_in');
        const break2Out = watch('break2_time_out');
        
        let breakMinutes = 0;
        
        // Calculate break 1 duration if both in and out are set
        if (break1In && break1Out) {
          const break1Start = new Date(`${dateIn}T${break1In}`);
          const break1End = new Date(`${dateIn}T${break1Out}`);
          breakMinutes += (break1End.getTime() - break1Start.getTime()) / (1000 * 60);
        }
        
        // Calculate break 2 duration if both in and out are set
        if (break2In && break2Out) {
          const break2Start = new Date(`${dateIn}T${break2In}`);
          const break2End = new Date(`${dateIn}T${break2Out}`);
          breakMinutes += (break2End.getTime() - break2Start.getTime()) / (1000 * 60);
        }
        
        // Calculate total minutes worked
        const totalMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);
        
        // Subtract break time and convert to hours
        const totalHours = (totalMinutes - breakMinutes) / 60;
        
        // Return with 2 decimal places
        return Math.max(0, totalHours).toFixed(2);
      } catch (err) {
        console.error('Error calculating hours:', err);
        return '0.00';
      }
    }
    return '0.00';
  };

  // Helper function to format date to mm/dd/yyyy
  const formatDateForInput = (date: string) => {
    if (!date) return '';
    try {
      const parsedDate = new Date(date);
      return format(parsedDate, 'yyyy-MM-dd');
    } catch (err) {
      console.error('Error formatting date:', err);
      return '';
    }
  };

  // Helper function to format time to HH:mm (24-hour format for time inputs)
  const formatTimeForInput = (date: string) => {
    if (!date) return '';
    try {
      const parsedDate = new Date(date);
      return format(parsedDate, 'HH:mm');
    } catch (err) {
      console.error('Error formatting time:', err);
      return '';
    }
  };

  // Function to combine date and time into a string (no time zone conversion)
  const combineDateAndTimeISO = (date: string, time: string): string => {
    if (!date || !time) return '';
    // Accepts time as 'HH:mm' or 'HH:mm:ss' or 'hh:mm AM/PM'
    let t = time.trim();
    // Convert 12-hour to 24-hour if needed
    if (/(AM|PM)$/i.test(t)) {
      const [timePart, period] = t.split(' ');
      let [hours, minutes] = timePart.split(':').map(Number);
      if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12;
      if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
      t = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`;
    } else if (/^\d{2}:\d{2}$/.test(t)) {
      t += ':00';
    }
    return `${date}T${t}`;
  };

  // Helper function to format date from ISO string
  const formatDateFromISO = (dateString: string | null | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return format(date, 'yyyy-MM-dd');
    } catch (err) {
      console.error('Error formatting ISO date:', err);
      return '';
    }
  };

  // Helper function to format time from ISO string to hh:mm AM/PM
  const formatTimeFromISO = (isoString: string | null | undefined): string => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return format(date, 'hh:mm a');
    } catch (err) {
      console.error('Error formatting ISO time:', err);
      return '';
    }
  };

  // Helper to format ISO string to 'HH:mm' (24-hour) for <input type="time">
  const formatTimeForTimeInput = (isoString: string | null | undefined): string => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  // Helper to convert 24-hour time (HH:mm) to 12-hour time (hh:mm AM/PM)
  const to12HourFrom24 = (time24: string): string => {
    if (!time24) return '';
    const [h, m] = time24.split(':');
    let hour = parseInt(h, 10);
    const minute = m;
    const period = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour}:${minute.padStart(2, '0')} ${period}`;
  };

  // Troubleshooting functions
  const logTimeCardData = (data: FormData) => {
    console.group('Time Card Data Debug');
    console.log('Form Data:', {
      ...data,
      time_in: `${data.date_in}T${data.time_in}`,
      time_out: `${data.date_out}T${data.time_out}`
    });
    console.log('Selected Employee:', selectedEmployee);
    console.log('Calculated Total Hours:', calculateTotalHours());
    console.log('Calculated Break Time:', calculateBreakTime());
    console.groupEnd();
  };

  // Add this function after the other utility functions and before onSubmit
  const checkForOverlappingTimeCards = (newTimeIn: string, newTimeOut: string): boolean => {
    if (!selectedEmployee || !timeCards || !newTimeIn || !newTimeOut || !restaurantSettings) return false;
    
    // Get restaurant's timezone
    const timeZone = restaurantSettings.time_zone.replace('_', '/');
    
    // Convert new times to UTC timestamps while preserving the local time in restaurant's timezone
    const newStartDate = new Date(newTimeIn);
    const newEndDate = new Date(newTimeOut);
    
    // Create a formatter to handle timezone conversion
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    
    // Convert dates to timestamps in restaurant's timezone
    const newStartParts = formatter.formatToParts(newStartDate);
    const newEndParts = formatter.formatToParts(newEndDate);
    
    const newStart = new Date(
      parseInt(newStartParts.find(p => p.type === 'year')?.value || '0'),
      parseInt(newStartParts.find(p => p.type === 'month')?.value || '0') - 1,
      parseInt(newStartParts.find(p => p.type === 'day')?.value || '0'),
      parseInt(newStartParts.find(p => p.type === 'hour')?.value || '0'),
      parseInt(newStartParts.find(p => p.type === 'minute')?.value || '0'),
      parseInt(newStartParts.find(p => p.type === 'second')?.value || '0')
    ).getTime();
    
    const newEnd = new Date(
      parseInt(newEndParts.find(p => p.type === 'year')?.value || '0'),
      parseInt(newEndParts.find(p => p.type === 'month')?.value || '0') - 1,
      parseInt(newEndParts.find(p => p.type === 'day')?.value || '0'),
      parseInt(newEndParts.find(p => p.type === 'hour')?.value || '0'),
      parseInt(newEndParts.find(p => p.type === 'minute')?.value || '0'),
      parseInt(newEndParts.find(p => p.type === 'second')?.value || '0')
    ).getTime();
    
    // Validate that end time is after start time
    if (newEnd <= newStart) {
      console.log('Invalid time range: end time must be after start time');
      return true;
    }
    
    return timeCards.some(card => {
      // Skip checking the current card being edited
      if (selectedTimeCard && card.time_card_id === selectedTimeCard.time_card_id) {
        return false;
      }
      
      // Convert existing card times to timestamps in restaurant's timezone
      const cardStartDate = new Date(card.time_in);
      const cardStartParts = formatter.formatToParts(cardStartDate);
      const cardStart = new Date(
        parseInt(cardStartParts.find(p => p.type === 'year')?.value || '0'),
        parseInt(cardStartParts.find(p => p.type === 'month')?.value || '0') - 1,
        parseInt(cardStartParts.find(p => p.type === 'day')?.value || '0'),
        parseInt(cardStartParts.find(p => p.type === 'hour')?.value || '0'),
        parseInt(cardStartParts.find(p => p.type === 'minute')?.value || '0'),
        parseInt(cardStartParts.find(p => p.type === 'second')?.value || '0')
      ).getTime();
      
      let cardEnd;
      if (card.time_out) {
        const cardEndDate = new Date(card.time_out);
        const cardEndParts = formatter.formatToParts(cardEndDate);
        cardEnd = new Date(
          parseInt(cardEndParts.find(p => p.type === 'year')?.value || '0'),
          parseInt(cardEndParts.find(p => p.type === 'month')?.value || '0') - 1,
          parseInt(cardEndParts.find(p => p.type === 'day')?.value || '0'),
          parseInt(cardEndParts.find(p => p.type === 'hour')?.value || '0'),
          parseInt(cardEndParts.find(p => p.type === 'minute')?.value || '0'),
          parseInt(cardEndParts.find(p => p.type === 'second')?.value || '0')
        ).getTime();
      } else {
        // If no end time, assume an 8-hour shift
        cardEnd = cardStart + (8 * 60 * 60 * 1000);
      }
      
      // Log times for debugging
      console.log('Overlap Check:', {
        timeZone,
        newShift: {
          start: new Date(newStart).toLocaleString('en-US', { timeZone }),
          end: new Date(newEnd).toLocaleString('en-US', { timeZone })
        },
        existingShift: {
          start: new Date(cardStart).toLocaleString('en-US', { timeZone }),
          end: new Date(cardEnd).toLocaleString('en-US', { timeZone })
        }
      });
      
      // Check for any overlap scenarios:
      // 1. New shift starts during an existing shift
      // 2. New shift ends during an existing shift
      // 3. New shift completely contains an existing shift
      // 4. Existing shift completely contains the new shift
      const hasOverlap = (
        (newStart >= cardStart && newStart < cardEnd) || // New start during existing shift
        (newEnd > cardStart && newEnd <= cardEnd) || // New end during existing shift
        (newStart <= cardStart && newEnd >= cardEnd) || // New shift contains existing
        (newStart >= cardStart && newEnd <= cardEnd) // Existing shift contains new
      );

      if (hasOverlap) {
        console.log('Overlap detected between shifts:', {
          newShift: {
            start: new Date(newStart).toLocaleString('en-US', { timeZone }),
            end: new Date(newEnd).toLocaleString('en-US', { timeZone })
          },
          existingShift: {
            start: new Date(cardStart).toLocaleString('en-US', { timeZone }),
            end: new Date(cardEnd).toLocaleString('en-US', { timeZone })
          }
        });
      }

      return hasOverlap;
    });
  };

  // Helper to parse 'HH:mm' or 'HH:mm:ss' to Date object with seconds (strict)
  function parseTimeStrict(date: string, time: string): Date {
    const [h, m, s] = time.split(':');
    return new Date(`${date}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:${(s || '00').padStart(2, '0')}`);
  }

  // Modify the validateTimeCardData function to include overlap check
  const validateTimeCardData = (data: FormData): string[] => {
    const errors: string[] = [];

    // Required fields validation
    if (!data.jobs_id) errors.push('Job is required');
    if (!data.pay_rate && data.pay_rate !== '0') errors.push('Pay rate is required');
    if (!data.time_in) errors.push('Time in is required');
    if (!data.date_in) errors.push('Date in is required');

    // Time format validation for 12-hour and 24-hour format
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$|^(0?[1-9]|1[0-2]):[0-5][0-9] (AM|PM)$/i;
    if (data.time_in && !timeRegex.test(data.time_in)) errors.push('Invalid time in format');
    if (data.time_out && !timeRegex.test(data.time_out)) errors.push('Invalid time out format');
    
    // Date format validation
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (data.date_in && !dateRegex.test(data.date_in)) errors.push('Invalid date in format (YYYY-MM-DD)');
    if (data.date_out && !dateRegex.test(data.date_out)) errors.push('Invalid date out format (YYYY-MM-DD)');

    // --- NEW: Time In must be before Time Out ---
    if (data.time_in && data.time_out && data.date_in && data.date_out) {
      const timeIn = new Date(`${data.date_in}T${data.time_in}`);
      const timeOut = new Date(`${data.date_out}T${data.time_out}`);
      if (timeIn >= timeOut) {
        errors.push('Time In must be before Time Out');
      }
    }

    // Only proceed with overlap check if basic validation passes and we have restaurant settings
    if (errors.length === 0 && restaurantSettings) {
      const timeIn = combineDateAndTimeISO(data.date_in, data.time_in);
      let timeOut = null;
      if (data.date_out && data.time_out) {
        timeOut = combineDateAndTimeISO(data.date_out, data.time_out);
      }
      
      // Check for overlapping time cards only if we have both time in and time out
      if (timeOut && checkForOverlappingTimeCards(timeIn, timeOut)) {
        errors.push('This time period overlaps with an existing time card for this employee');
      }
    }

    // --- Break time validations (new robust logic) ---
    // Only validate breaks if both time_in and time_out are set
    if (data.time_in && data.time_out && data.date_in && data.date_out) {
      const shiftStart = parseTimeStrict(data.date_in, data.time_in);
      const shiftEnd = parseTimeStrict(data.date_out, data.time_out);
      console.log('[Validation] Shift Start:', shiftStart, 'Shift End:', shiftEnd);

      // Break 1
      if (data.break1_time_in || data.break1_time_out) {
        if (!data.break1_time_in) errors.push('Break 1 in time is required if break 1 out is provided');
        if (!data.break1_time_out) errors.push('Break 1 out time is required if break 1 in is provided');
        if (data.break1_time_in && data.break1_time_out) {
          const break1Start = parseTimeStrict(data.date_in, data.break1_time_in);
          const break1End = parseTimeStrict(data.date_in, data.break1_time_out);
          console.log('[Validation] Break 1 Start:', break1Start, 'Break 1 End:', break1End);
          if (break1Start < shiftStart) { console.log('[Validation] Break 1 On < Shift Start'); errors.push('Break 1 On cannot be before Clock In'); }
          if (break1End > shiftEnd) { console.log('[Validation] Break 1 Off > Shift End'); errors.push('Break 1 Off cannot be after Clock Out'); }
          if (break1End <= break1Start) { console.log('[Validation] Break 1 Off <= Break 1 On'); errors.push('Break 1 Off must be after Break 1 On'); }
        }
      }
      // Break 2
      if (data.break2_time_in || data.break2_time_out) {
        if (!data.break2_time_in) errors.push('Break 2 in time is required if break 2 out is provided');
        if (!data.break2_time_out) errors.push('Break 2 out time is required if break 2 in is provided');
        if (data.break2_time_in && data.break2_time_out) {
          const break2Start = parseTimeStrict(data.date_in, data.break2_time_in);
          const break2End = parseTimeStrict(data.date_in, data.break2_time_out);
          console.log('[Validation] Break 2 Start:', break2Start, 'Break 2 End:', break2End);
          // 1. Break 2 On must be >= Time In
          if (break2Start < shiftStart) { console.log('[Validation] Break 2 On < Shift Start'); errors.push('Break 2 On cannot be before Clock In'); }
          // 2. Break 2 Off must be <= Time Out
          if (break2End > shiftEnd) { console.log('[Validation] Break 2 Off > Shift End'); errors.push('Break 2 Off cannot be after Clock Out'); }
          // 3. Break 2 Off must be after Break 2 On
          if (break2End <= break2Start) { console.log('[Validation] Break 2 Off <= Break 2 On'); errors.push('Break 2 Off must be after Break 2 On'); }
          // 4. Break 2 On and Off must both be strictly after Break 1 Off (if Break 1 is filled)
          if (data.break1_time_out) {
            const break1End = parseTimeStrict(data.date_in, data.break1_time_out);
            console.log('[Validation] Break 1 End for Break 2:', break1End);
            if (break2Start <= break1End || break2End <= break1End) {
              console.log('[Validation] Break 2 On/Off not strictly after Break 1 Off');
              errors.push('Break 2 On and Off must both be strictly after Break 1 Off');
            }
          }
        }
      }
    }

    console.log('[Validation] Final errors:', errors);
    return errors;
  };

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setError(null);
    setIsSubmitting(true);
    try {
      // --- VALIDATION: Always check before saving ---
      const validationErrors = validateTimeCardData(data);
      if (validationErrors.length > 0) {
        setError(validationErrors.join('\n'));
        toast.error(validationErrors.join('\n'));
        setIsSubmitting(false);
        return;
      }
      // ... existing code ...
      // Combine date and time as ISO string for backend
      const timeInISO = combineDateAndTimeISO(data.date_in, data.time_in);
      // If time_out is empty, send null
      const timeOutISO = data.time_out ? combineDateAndTimeISO(data.date_out, data.time_out) : null;

      // Build payload
      const payload = {
        ...data,
        time_in: timeInISO,
        time_out: timeOutISO, // will be null if not provided
        jobs_id: Number(data.jobs_id),
        pay_rate: Number(data.pay_rate),
        owner_id: selectedEmployee?.owner_id,
        restaurant_id: Number(restaurantId), // Ensure it's a number
        break1_time_in: data.break1_time_in || null,
        break1_time_out: data.break1_time_out || null,
        break2_time_in: data.break2_time_in || null,
        break2_time_out: data.break2_time_out || null,
        adjustment1: data.adjustment1 ? Number(data.adjustment1) : 0,
        adjustment2: data.adjustment2 ? Number(data.adjustment2) : 0,
        adjustment3: data.adjustment3 ? Number(data.adjustment3) : 0,
        adjustment4: data.adjustment4 ? Number(data.adjustment4) : 0,
      };

      // Remove empty string fields that should be null
      Object.keys(payload).forEach((key) => {
        if ((payload as any)[key] === '') (payload as any)[key] = null;
      });

      let response;
      if (selectedTimeCard && selectedTimeCard.time_card_id) {
        // EDIT mode: send PUT to /timecards/:id
        response = await fetch(`${API_BASE_URL}/timecards/${selectedTimeCard.time_card_id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        // NEW mode: send POST to /timecards
        response = await fetch(`${API_BASE_URL}/timecards`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(payload)
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to save time card');
        toast.error(errorData.error || 'Failed to save time card');
        setIsSubmitting(false);
        return;
      }

      toast.success('Time card saved');
      reset();
      setSelectedTimeCard(null);
      // Refresh time cards list
      if (selectedEmployee) {
        fetchTimeCardsData(selectedEmployee.owner_id, dateRange.from, dateRange.to);
      }
    } catch (err) {
      setError('Failed to save time card');
      toast.error('Failed to save time card');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function to calculate total break time in hours
  const calculateBreakTime = (): number => {
    const break1In = watch('break1_time_in');
    const break1Out = watch('break1_time_out');
    const break2In = watch('break2_time_in');
    const break2Out = watch('break2_time_out');
    const dateIn = watch('date_in');
    
    let totalBreakMinutes = 0;
    
    if (break1In && break1Out && dateIn) {
      const break1Start = new Date(`${dateIn}T${break1In}`);
      const break1End = new Date(`${dateIn}T${break1Out}`);
      totalBreakMinutes += (break1End.getTime() - break1Start.getTime()) / (1000 * 60);
    }
    
    if (break2In && break2Out && dateIn) {
      const break2Start = new Date(`${dateIn}T${break2In}`);
      const break2End = new Date(`${dateIn}T${break2Out}`);
      totalBreakMinutes += (break2End.getTime() - break2Start.getTime()) / (1000 * 60);
    }
    
    return totalBreakMinutes / 60; // Convert to hours
  };

  const handleTimeChange = (field: keyof FormData, value: string) => {
    setValue(field, value);
    calculateTotalHours();
  };

  // Add this helper to convert ISO time string to 'HH:mm' for input fields
  function isoTimeToHHMM(iso: string | null | undefined): string {
    if (!iso) return '';
    const date = new Date(iso);
    const hh = date.getUTCHours().toString().padStart(2, '0');
    const mm = date.getUTCMinutes().toString().padStart(2, '0');
    return `${hh}:${mm}`;
  }

  const handleTimeCardClick = (timeCard: TimeCard) => {
    setSelectedTimeCard(timeCard);
    setValue('jobs_id', timeCard.jobs_id.toString());
    setValue('pay_rate', timeCard.pay_rate.toString());
    setValue('time_in', formatTimeForTimeInput(timeCard.time_in));
    setValue('time_out', timeCard.time_out ? formatTimeForTimeInput(timeCard.time_out) : '');
    setValue('break1_time_in', isoTimeToHHMM(timeCard.break1_time_in));
    setValue('break1_time_out', isoTimeToHHMM(timeCard.break1_time_out));
    setValue('break2_time_in', isoTimeToHHMM(timeCard.break2_time_in));
    setValue('break2_time_out', isoTimeToHHMM(timeCard.break2_time_out));
    setValue('break1_new_time_in', isoTimeToHHMM(timeCard.break1_new_time_in));
    setValue('break1_new_time_out', isoTimeToHHMM(timeCard.break1_new_time_out));
    setValue('break2_new_time_in', isoTimeToHHMM(timeCard.break2_new_time_in));
    setValue('break2_new_time_out', isoTimeToHHMM(timeCard.break2_new_time_out));
    setValue('total_hours', (timeCard.total_hours || 0).toString());
    // Extract dates from time_in and time_out
    const timeInDate = new Date(timeCard.time_in);
    const timeOutDate = timeCard.time_out ? new Date(timeCard.time_out) : null;
    // Format dates as YYYY-MM-DD
    setValue('date_in', format(timeInDate, 'yyyy-MM-dd'));
    setValue('date_out', timeOutDate ? format(timeOutDate, 'yyyy-MM-dd') : '');
    setValue('adjustment1', timeCard.adjustment1?.toString() || '');
    setValue('adjustment2', timeCard.adjustment2?.toString() || '');
    setValue('adjustment3', timeCard.adjustment3?.toString() || '');
    setValue('adjustment4', timeCard.adjustment4?.toString() || '');
  };

  const handleDeleteTimeCard = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!selectedTimeCard) {
      console.log('No time card selected for deletion');
      toast.error('Please select a time card to delete');
      return;
    }

    console.group('Time Card Deletion Debug');
    console.log('Selected Time Card:', selectedTimeCard);
    console.log('Time Card ID:', selectedTimeCard.time_card_id);
    console.log('Employee ID:', selectedEmployee?.owner_id);
    console.log('Restaurant ID:', restaurantId);

    if (!selectedTimeCard.time_card_id) {
      console.error('Time card ID is missing');
      toast.error('Invalid time card ID');
      console.groupEnd();
      return;
    }

    if (!window.confirm('Are you sure you want to delete this time card?')) {
      console.log('Deletion cancelled by user');
      console.groupEnd();
      return;
    }

    try {
      console.log('Attempting to delete time card...');
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        toast.error('Authentication required');
        console.groupEnd();
        return;
      }

      const response = await fetch(`/api/timecards/${selectedTimeCard.time_card_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete time card');
      }

      console.log('Time card deleted successfully');
      toast.success('Time card deleted successfully');

      // Reset form and refresh data
      reset();
      setSelectedTimeCard(null);
      if (selectedEmployee) {
        fetchTimeCardsData(selectedEmployee.owner_id, dateRange.from, dateRange.to);
      }
    } catch (error) {
      console.error('Error deleting time card:', error);
      toast.error('Failed to delete time card');
    } finally {
      console.groupEnd();
    }
  };

  const handleDateChange = (field: 'time_in' | 'time_out', value: string) => {
    setValue(field, value);
    // If we have a selected employee, fetch their time cards for the new date range
    if (selectedEmployee) {
      const dateIn = field === 'time_in' ? value : getValues('time_in');
      const dateOut = field === 'time_out' ? value : getValues('time_out');
      fetchTimeCardsData(selectedEmployee.owner_id, dateIn, dateOut);
    }
  };

  const handleAddNewTimeCard = () => {
    reset();
    setSelectedTimeCard(null);
    setValue('date_in', formatDateForInput(new Date().toISOString()));
    setValue('date_out', formatDateForInput(new Date().toISOString()));
    setValue('time_in', formatTimeForInput(new Date().toISOString()));
    setValue('time_out', '');
    setValue('break1_time_in', '');
    setValue('break1_time_out', '');
    setValue('break2_time_in', '');
    setValue('break2_time_out', '');
    setValue('adjustment1', '0.00');
    setValue('adjustment2', '0.00');
    setValue('adjustment3', '0.00');
    setValue('adjustment4', '0.00');
  };

  // Add this helper to get current time in restaurant timezone as 'HH:mm' (24-hour)
  function getCurrentTimeInRestaurantTZ(): string {
    if (!restaurantSettings?.time_zone) return '';
    const timeZone = restaurantSettings.time_zone.replace('_', '/');
    const now = new Date();
    // Format as 'HH:mm' for <input type="time">
    return now.toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false });
  }

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold">
              Time Cards
              {restaurantSettings && (
                (() => {
                  const { from, to } = calculatePayPeriod(restaurantSettings);
                  return (
                    <span className="ml-2 text-gray-600 text-base font-normal">
                      Pay Period {format(from, 'MM/dd/yyyy')} {' --> '} {format(to, 'MM/dd/yyyy')}
                    </span>
                  );
                })()
              )}
            </h2>
          </div>
          <div className="flex gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (restaurantSettings) {
                  const { from, to } = calculatePayPeriod(restaurantSettings);
                  setDateRange({
                    from: format(from, 'yyyy-MM-dd'),
                    to: format(to, 'yyyy-MM-dd')
                  });
                  if (selectedEmployee) {
                    fetchTimeCardsData(selectedEmployee.owner_id, format(from, 'yyyy-MM-dd'), format(to, 'yyyy-MM-dd'));
                  }
                }
              }}
            >
              Reset to Current Period
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
            <div className="flex gap-2 items-center">
              <Input
                type="date"
                value={dateRange.from || ''}
                onChange={(e) => {
                  const newRange = { ...dateRange, from: e.target.value };
                  setDateRange(newRange);
                  // If we have a selected employee, fetch their time cards for the new date range
                  if (selectedEmployee) {
                    fetchTimeCardsData(selectedEmployee.owner_id, newRange.from, newRange.to);
                  }
                }}
                className="w-36"
              />
              <span className="text-gray-500">to</span>
              <Input
                type="date"
                value={dateRange.to || ''}
                onChange={(e) => {
                  const newRange = { ...dateRange, to: e.target.value };
                  setDateRange(newRange);
                  // If we have a selected employee, fetch their time cards for the new date range
                  if (selectedEmployee) {
                    fetchTimeCardsData(selectedEmployee.owner_id, newRange.from, newRange.to);
                  }
                }}
                className="w-36"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Job</label>
            <Select
              value={selectedJobFilter}
              onChange={e => setSelectedJobFilter(e.target.value)}
              className="w-full"
            >
              <option value="">All Jobs</option>
              {jobs.map((job, index) => {
                console.log(`Rendering job option ${index}:`, { jobs_id: job.jobs_id, name: job.name });
                return (
                  <option key={`${job.jobs_id}-${index}`} value={job.jobs_id.toString()}>
                    {job.name}
                  </option>
                );
              })}
            </Select>
            <div className="text-xs text-gray-500 mt-1">Specify a Job to view Time Cards for the employees with the selected Job.</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              Status
              <span title="On Clock: Only employees that are currently on the clock are included in the Employee List.&#10;Off Clock: Only employees that are not on the clock are included in the Employee List.&#10;Time Clock: Only employees that worked during the pay period are included in the Employee List.&#10;None: All employees (after job filter) are shown." className="ml-1 text-gray-400 cursor-pointer" style={{fontSize: '1.1em'}}>
                ⓘ
              </span>
            </label>
            <Select 
              value={status}
              onChange={(e) => setStatus(e.target.value as 'none' | 'on_clock' | 'off_clock' | 'time_clock')}
              className="w-full"
            >
              <option value="none">None</option>
              <option value="on_clock">On Clock</option>
              <option value="off_clock">Off Clock</option>
              <option value="time_clock">Time Clock</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex gap-4 h-[calc(100vh-220px)]">
        {/* Left Side - Employee List */}
        <div className="w-1/4 bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900">Employees</h3>
            {selectedEmployee && (
              <div className="mt-2 bg-blue-50 p-2 rounded text-sm">
                Selected: {selectedEmployee.first_name} {selectedEmployee.last_name}
              </div>
            )}
            {filteredEmployees.length === 0 && (
              <div className="mt-2 bg-gray-50 p-2 rounded text-sm text-gray-600">
                No employee selected
              </div>
            )}
          </div>
          <div className="h-[calc(100%-5rem)] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <p>Loading employees...</p>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center h-full text-red-500">
                <p>{error}</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <p>No employees found</p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredEmployees.map((emp, index) => {
                  // Use allTimeCards for on_clock status and green dot
                  const isOnClock = allTimeCards.some(tc => tc.owner_id === emp.owner_id && tc.time_in && !tc.time_out);
                  
                  // Create a more robust unique key that handles undefined values
                  const ownerId = emp.owner_id || emp.employee_id || emp.id || index;
                  const uniqueKey = `${ownerId}-${emp.employee_id || 'unknown'}-${emp.first_name || 'unknown'}-${emp.last_name || 'unknown'}-${index}`;
                  
                  console.log(`Rendering employee ${index}:`, { 
                    owner_id: emp.owner_id, 
                    employee_id: emp.employee_id, 
                    name: `${emp.first_name} ${emp.last_name}`,
                    key: uniqueKey,
                    fallback_owner_id: ownerId
                  });
                  
                  return (
                    <button
                      key={uniqueKey}
                      onClick={() => handleEmployeeSelect(emp)}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${
                        selectedEmployee?.owner_id === emp.owner_id 
                          ? 'bg-blue-50 border-l-4 border-blue-500' 
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium flex items-center gap-2">
                          {emp.first_name} {emp.last_name}
                          {isOnClock && <span title="On Clock" className="inline-block w-2.5 h-2.5 rounded-full bg-green-500" />}
                        </span>
                        {isOnClock && (
                          <span title="On Clock" className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                            On Clock
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Middle - Time Cards List */}
        <div className="w-1/4 bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900">Time Cards</h3>
            {selectedEmployee && timeCards.length > 0 && (
              <div className="text-sm text-gray-500 mt-1">
                {selectedEmployee.first_name} {selectedEmployee.last_name}
              </div>
            )}
            {selectedEmployee && timeCards.length === 0 && (
              <div className="text-sm text-gray-500 mt-1">
                No time cards
              </div>
            )}
            {!selectedEmployee && (
              <div className="text-sm text-gray-500 mt-1">
                Select an employee to view time cards
              </div>
            )}
          </div>
          <div className="h-[calc(100%-5rem)] overflow-y-auto">
            {!selectedEmployee ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <div className="text-center">
                  <p className="text-lg font-medium mb-2">No Employee Selected</p>
                  <p className="text-sm">Please select an employee from the list to view their time cards.</p>
                </div>
              </div>
            ) : timeCards.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <p>No time cards found for this period</p>
              </div>
            ) : (
              <div className="divide-y">
                {timeCards.map((timeCard) => {
                  console.log('Rendering time card:', timeCard);
                  const timeIn = new Date(timeCard.time_in);
                  const timeOut = timeCard.time_out ? new Date(timeCard.time_out) : null;
                  const jobName = timeCard.jobs?.name || 'Unknown Job';
                  
                  return (
                  <div 
                    key={timeCard.time_card_id} 
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                      selectedTimeCard?.time_card_id === timeCard.time_card_id ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => handleTimeCardClick(timeCard)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-medium">
                            {format(timeIn, 'MM/dd/yyyy')} {' '}
                            {format(timeIn, 'hh:mma').toLowerCase()}-
                            {timeOut && format(timeOut, 'hh:mma').toLowerCase()}
                        </div>
                        <div className="text-sm text-gray-500">
                            {jobName}
                        </div>
                      </div>
                        </div>
                          </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Time Card Form */}
        <div className="w-2/4 bg-white rounded-lg shadow">
          <div className="p-4 border-b">
            <h3 className="font-semibold text-gray-900">Time Card Details</h3>
            {!selectedEmployee && (
              <div className="text-sm text-gray-500 mt-1">
                Select an employee to manage time cards
              </div>
            )}
          </div>
          <div className="p-4 h-[calc(100%-5rem)] overflow-y-auto">
            {!selectedEmployee ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <div className="text-center">
                  <p className="text-lg font-medium mb-2">No Employee Selected</p>
                  <p className="text-sm">Please select an employee from the list to manage their time cards.</p>
                </div>
              </div>
            ) : (
              <form id="timecard-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                  {/* Job Selection */}
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-3">Job Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Job</label>
                        <Select 
                          {...register('jobs_id')} 
                          onChange={handleJobChange}
                          disabled={!selectedEmployee || !canEdit}
                          className="w-full"
                        >
                          <option value="">Select a job</option>
                          {selectedEmployee?.jobs?.map((job, index) => {
                            console.log(`Rendering employee job option ${index}:`, { id: job.id, name: job.job_name, pay_rate: job.pay_rate });
                            return (
                              <option 
                                key={`${job.id}-${index}`} 
                                value={job.id.toString()}
                                data-pay-rate={job.pay_rate}
                              >
                                {job.job_name} - ${job.pay_rate}/hr
                              </option>
                            );
                          })}
                        </Select>
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Pay Rate</label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          {...register('pay_rate')} 
                          readOnly 
                          className="w-full bg-gray-50" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Time In/Out Section */}
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-3">Clock In/Out</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Date In</label>
                        <Input
                          type="date"
                          {...register('date_in')}
                          className="w-full"
                          disabled={!canEdit}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Time In</label>
                        <Input
                          type="time"
                          step="60"
                          {...register('time_in')}
                          className="w-full"
                          disabled={!canEdit}
                          onFocus={e => {
                            if (!e.target.value) setValue('time_in', getCurrentTimeInRestaurantTZ());
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Date Out</label>
                        <Input
                          type="date"
                          {...register('date_out')}
                          className="w-full"
                          disabled={!canEdit}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Time Out</label>
                        <Input
                          type="time"
                          step="60"
                          {...register('time_out')}
                          className="w-full"
                          disabled={!canEdit}
                          onFocus={e => {
                            if (!e.target.value) setValue('time_out', getCurrentTimeInRestaurantTZ());
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Breaks Section */}
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-3">Breaks</h4>
                    <div className="mb-2 text-xs text-gray-500">If any manual override fields are filled, they will be used for break time calculation. Otherwise, auto breaks from punch in/out are used.</div>
                    {/* Auto Breaks (from Punch In/Out) */}
                    <div className={`p-3 rounded-lg mb-4 border-2 ${watch('break1_new_time_in') || watch('break1_new_time_out') || watch('break2_new_time_in') || watch('break2_new_time_out') ? 'border-gray-200 bg-gray-50' : 'border-blue-500 bg-blue-50'}`}>
                      <div className="font-semibold text-sm mb-2">Auto Breaks (from Punch In/Out)</div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 1 On (Auto)</label>
                          <Input type="time" step="60" {...register('break1_time_in')} className="w-full text-lg" readOnly tabIndex={-1} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 1 Off (Auto)</label>
                          <Input type="time" step="60" {...register('break1_time_out')} className="w-full text-lg" readOnly tabIndex={-1} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 2 On (Auto)</label>
                          <Input type="time" step="60" {...register('break2_time_in')} className="w-full text-lg" readOnly tabIndex={-1} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 2 Off (Auto)</label>
                          <Input type="time" step="60" {...register('break2_time_out')} className="w-full text-lg" readOnly tabIndex={-1} />
                        </div>
                      </div>
                    </div>
                    {/* Manual Break Overrides (Manager Edit) */}
                    <div className={`p-3 rounded-lg border-2 ${watch('break1_new_time_in') || watch('break1_new_time_out') || watch('break2_new_time_in') || watch('break2_new_time_out') ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                      <div className="font-semibold text-sm mb-2">Manual Break Overrides (Manager Edit)</div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 1 On (Manual)</label>
                          <Input type="time" step="60" {...register('break1_new_time_in')} className="w-full text-lg" disabled={!canEdit} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 1 Off (Manual)</label>
                          <Input type="time" step="60" {...register('break1_new_time_out')} className="w-full text-lg" disabled={!canEdit} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 2 On (Manual)</label>
                          <Input type="time" step="60" {...register('break2_new_time_in')} className="w-full text-lg" disabled={!canEdit} />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-700 mb-1">Break 2 Off (Manual)</label>
                          <Input type="time" step="60" {...register('break2_new_time_out')} className="w-full text-lg" disabled={!canEdit} />
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-gray-500">Manual overrides are for manager use only. If any manual break is set, it will be used for break time calculation and reporting.</div>
                  </div>

                  {/* Adjustments Section */}
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-3">Adjustments</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Adjustment 1</label>
                        <Input type="number" step="0.01" {...register('adjustment1')} className="w-full" disabled={!canEdit} />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Adjustment 2</label>
                        <Input type="number" step="0.01" {...register('adjustment2')} className="w-full" disabled={!canEdit} />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Adjustment 3</label>
                        <Input type="number" step="0.01" {...register('adjustment3')} className="w-full" disabled={!canEdit} />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-700 mb-1">Adjustment 4</label>
                        <Input type="number" step="0.01" {...register('adjustment4')} className="w-full" disabled={!canEdit} />
                      </div>
                    </div>
                  </div>

                  {/* Total Hours */}
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-3">Summary</h4>
                    <div>
                      <label className="block text-sm text-gray-700 mb-1">Total Hours</label>
                      <Input
                        type="number"
                        step="0.01"
                        readOnly
                        value={calculateTotalHours()}
                        className="w-full bg-gray-50"
                      />
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  {/* Removed Clear and Save Time Card buttons */}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Action Buttons Panel */}
        <div className="w-24 flex flex-col gap-2">
          <Button
            variant="outline"
            className="w-full py-3 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200"
            onClick={async () => {
              reset();
              setSelectedTimeCard(null);
              setSelectedEmployee(null);
              
              // Refresh employee list
              setLoading(true);
              setError(null);
              try {
                const data = await fetchData(`/api/employees/${restaurantId}`);
                const activeEmployees = data.filter((emp: Employee) => emp.status === 'Active');
                setEmployees(activeEmployees);
                
                // Maintain current filter state
                switch (status) {
                  case 'none':
                    setFilteredEmployees(activeEmployees);
                    break;
                  case 'on_clock':
                    const clockedInEmployees = activeEmployees.filter((emp: Employee) => {
                      const latestTimeCard = timeCards.find(tc => 
                        tc.owner_id === emp.owner_id && 
                        tc.time_in && 
                        !tc.time_out
                      );
                      return latestTimeCard !== undefined;
                    });
                    setFilteredEmployees(clockedInEmployees);
                    break;
                  case 'off_clock':
                    const clockedOutEmployees = activeEmployees.filter((emp: Employee) => {
                      const latestTimeCard = timeCards.find(tc => 
                        tc.owner_id === emp.owner_id && 
                        tc.time_in && 
                        !tc.time_out
                      );
                      return latestTimeCard === undefined;
                    });
                    setFilteredEmployees(clockedOutEmployees);
                    break;
                  case 'time_clock':
                    const employeesWithTimeCards = activeEmployees.filter((emp: Employee) => 
                      timeCards.some(tc => 
                        tc.owner_id === emp.owner_id && 
                        tc.time_in && 
                        new Date(tc.time_in) >= new Date(dateRange.from) && 
                        new Date(tc.time_in) <= new Date(dateRange.to)
                      )
                    );
                    setFilteredEmployees(employeesWithTimeCards);
                    break;
                }
              } catch (err) {
                console.error('Error refreshing employees:', err);
                toast.error('Failed to refresh employees');
              } finally {
                setLoading(false);
              }
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Close
          </Button>

          <Button
            variant="default"
            className="w-full py-4 px-6 flex items-center justify-center gap-2 bg-blue-100 hover:bg-blue-200 text-base font-medium min-h-[60px]"
            onClick={handleSubmit(onSubmit)}
            disabled={!selectedEmployee || isSubmitting || !canEdit}
          >
            {isSubmitting ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500" />
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
            {isSubmitting ? 'Saving...' : selectedTimeCard ? 'Save Edit' : 'Save New TimeCard'}
          </Button>

          <Button
            variant="outline"
            className="w-full py-3 flex items-center justify-center gap-2 bg-green-100 hover:bg-green-200"
            onClick={handleAddNewTimeCard}
            disabled={!selectedEmployee || !canEdit}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Add
          </Button>

          <Button
            variant="outline"
            className="w-full py-3 flex items-center justify-center gap-2 bg-red-100 hover:bg-red-200"
            onClick={handleDeleteTimeCard}
            disabled={!selectedTimeCard || !canEdit}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Delete
          </Button>

          <Button
            variant="outline"
            className="w-full py-3 flex items-center justify-center gap-2 bg-purple-100 hover:bg-purple-200"
            onClick={() => {
              // Add print logic
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" />
            </svg>
            Print
          </Button>

          <Button
            variant="outline"
            className="w-full py-3 flex items-center justify-center gap-2 bg-yellow-100 hover:bg-yellow-200"
            onClick={() => {
              reset();
              setSelectedTimeCard(null);
              
              // If there was an error and we have a previous employee, restore it
              if (error && previousEmployee) {
                setSelectedEmployee(previousEmployee);
                handleEmployeeSelect(previousEmployee);
              } else {
                setSelectedEmployee(null);
              }
              
              // Clear the error state
              setError(null);
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

export default TimeCardsForm; 