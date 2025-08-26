import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';
import { fetchData } from '@/lib/api';
import LoadingSpinner from '../LoadingSpinner';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { Button } from '@/components/ui/Button';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import { Loader2 } from 'lucide-react';

// Define types for our entities
interface Job {
  jobs_id: string;
  name: string;
  job_number: number;
  labor_group_id: number;
}

interface Skill {
  id: number;
  name: string;
  skill_number: number;
  code: string;
}

interface TerminationReason {
  termination_reasons_id: string;
  name: string;
  reason: string;
}

interface Employee {
  employee_id: string;
  first_name: string;
  last_name: string;
  nickname: string;
  access_code: string;
  require_card: boolean;
  clock_in_out: boolean;
  status: 'Active' | 'Inactive' | 'Terminated';
  w4_allowances: string;
  w4_amount: string;
  salary_day: string;
  termination_id?: string;
  termination_date?: string;
  job1: string;
  job2?: string;
  job3?: string;
  job4?: string;
  job5?: string;
  job6?: string;
  pay_rate1: string;
  pay_rate2: string;
  pay_rate3: string;
  pay_rate4: string;
  pay_rate5: string;
  pay_rate6: string;
  id1: string;
  id2: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  emergency_contact: string;
  phone1: string;
  phone2: string;
  email_address: string;
  birth_date: string;
  hire_date: string;
  last_raise_date: string;
  language_status: 'English' | 'Spanish';
  w4_status: 'Single' | 'Married' | 'Married/Single Rate';
  cert_date1: string;
  cert_date2: string;
  level1: skill_level;
  level2: skill_level;
  level3: skill_level;
  level4: skill_level;
  level5: skill_level;
  level6: skill_level;
  level7: skill_level;
  level8: skill_level;
  level9: skill_level;
  level10: skill_level;
  level11: skill_level;
  level12: skill_level;
  level13: skill_level;
  level14: skill_level;
  level15: skill_level;
  level16: skill_level;
  level17: skill_level;
  level18: skill_level;
  level19: skill_level;
  level20: skill_level;
}

interface EmployeesFormProps {
  canEdit: boolean;
}

type employment_status = 'Active' | 'Inactive' | 'Terminated';
type language_status = 'English' | 'Spanish';
type w4_status = 'Single' | 'Married' | 'Married/Single Rate';
type skill_level = 'Zero' | 'One' | 'Two' | 'Three' | 'Four' | 'Five' | 'Six' | 'Seven' | 'Eight' | 'Nine' | 'Ten';

interface FormData {
  first_name: string;
  last_name: string;
  nickname: string;
  access_code: string;
  id1: string;
  id2: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  phone1: string;
  phone2: string;
  emergency_contact: string;
  email_address: string;
  birth_date: string;
  hire_date: string;
  last_raise_date: string;
  termination_date: string;
  termination_id: string;
  status: employment_status;
  language_status: language_status;
  w4_status: w4_status;
  w4_amount: string;
  w4_allowances: string;
  salary_day: string;
  cert_date1: string | null;
  cert_date2: string | null;
  require_card: boolean;
  clock_in_out: boolean;
  job1: string;
  job2: string;
  job3: string;
  job4: string;
  job5: string;
  job6: string;
  pay_rate1: string;
  pay_rate2: string;
  pay_rate3: string;
  pay_rate4: string;
  pay_rate5: string;
  pay_rate6: string;
  level1: skill_level;
  level2: skill_level;
  level3: skill_level;
  level4: skill_level;
  level5: skill_level;
  level6: skill_level;
  level7: skill_level;
  level8: skill_level;
  level9: skill_level;
  level10: skill_level;
  level11: skill_level;
  level12: skill_level;
  level13: skill_level;
  level14: skill_level;
  level15: skill_level;
  level16: skill_level;
  level17: skill_level;
  level18: skill_level;
  level19: skill_level;
  level20: skill_level;
}

// Add this constant for US states
const US_STATES = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' }
];

// Add this helper function for address formatting
const formatAddress = (value: string) => {
  // Capitalize first letter of each word
  return value
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Add this helper function after the formatAddress function
const formatPhoneNumber = (value: string): string => {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 3) return numbers;
  if (numbers.length <= 6) return `(${numbers.slice(0, 3)}) ${numbers.slice(3)}`;
  return `(${numbers.slice(0, 3)}) ${numbers.slice(3, 6)}-${numbers.slice(6, 10)}`;
};

// Add this function after the formatPhoneNumber function
const convertSkillLevelToNumber = (level: string): string => {
  // Handle "LEVEL_X" format
  if (level.startsWith('LEVEL_')) {
    return level.replace('LEVEL_', '');
  }
  
  // Handle enum values
  switch (level) {
    case 'Zero': return '0';
    case 'One': return '1';
    case 'Two': return '2';
    case 'Three': return '3';
    case 'Four': return '4';
    case 'Five': return '5';
    case 'Six': return '6';
    case 'Seven': return '7';
    case 'Eight': return '8';
    case 'Nine': return '9';
    case 'Ten': return '10';
    default: return '0';
  }
};

// Update the convertToSkillLevel function
const convertToSkillLevel = (level: string): skill_level => {
  console.log('Converting skill level:', level);
  
  // Handle numeric values directly
  switch (level) {
    case '0': return 'Zero';
    case '1': return 'One';
    case '2': return 'Two';
    case '3': return 'Three';
    case '4': return 'Four';
    case '5': return 'Five';
    case '6': return 'Six';
    case '7': return 'Seven';
    case '8': return 'Eight';
    case '9': return 'Nine';
    case '10': return 'Ten';
    // Handle existing enum values
    case 'Zero': return 'Zero';
    case 'One': return 'One';
    case 'Two': return 'Two';
    case 'Three': return 'Three';
    case 'Four': return 'Four';
    case 'Five': return 'Five';
    case 'Six': return 'Six';
    case 'Seven': return 'Seven';
    case 'Eight': return 'Eight';
    case 'Nine': return 'Nine';
    case 'Ten': return 'Ten';
    default: return 'Zero';
  }
};

// Helper function to convert numeric values to skill level enum
const convertNumToSkillLevel = (num: string): skill_level => {
  switch (num) {
    case '0': return 'Zero';
    case '1': return 'One';
    case '2': return 'Two';
    case '3': return 'Three';
    case '4': return 'Four';
    case '5': return 'Five';
    case '6': return 'Six';
    case '7': return 'Seven';
    case '8': return 'Eight';
    case '9': return 'Nine';
    case '10': return 'Ten';
    default: return 'Zero';
  }
};

// Helper function to format job display
const formatJobDisplay = (jobId: string | null | undefined, jobs: Job[]): string => {
  if (!jobId) return '<empty>';
  const job = jobs.find(j => j.jobs_id === jobId);
  return job ? `#${job.job_number} - ${job.name}` : '<empty>';
};

// Helper function to format job display with HTML (for styling)
const formatJobDisplayHTML = (jobId: string | null | undefined, jobs: Job[]): string => {
  if (!jobId) return '<span class="text-gray-400 italic">&lt;empty&gt;</span>';
  const job = jobs.find(j => j.jobs_id === jobId);
  return job ? `#${job.job_number} - ${job.name}` : '<span class="text-gray-400 italic">&lt;empty&gt;</span>';
};

// Update the validation function
const validateSkillLevel = (level: string): skill_level => {
  return convertToSkillLevel(level);
};

// Add these new functions after the existing imports
const ButtonBar = ({ 
  onClose, 
  onSave, 
  onAdd, 
  onDelete, 
  onFind, 
  onTools, 
  onCancel, 
  canEdit 
}: { 
  onClose: () => void;
  onSave: () => void;
  onAdd: () => void;
  onDelete: () => void;
  onFind: () => void;
  onTools: () => void;
  onCancel: () => void;
  canEdit: boolean;
}) => {
  return (
    <div className="flex gap-2 p-2 bg-gray-100 border-b border-gray-200">
      <button
        onClick={onClose}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Close
      </button>
      <button
        onClick={onSave}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        disabled={!canEdit}
      >
        Save
      </button>
      <button
        onClick={onAdd}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        disabled={!canEdit}
      >
        Add
      </button>
      <button
        onClick={onDelete}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        disabled={!canEdit}
      >
        Delete
      </button>
      <button
        onClick={onFind}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Find
      </button>
      <button
        onClick={onTools}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Tools
      </button>
      <button
        onClick={onCancel}
        className="px-4 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Cancel
      </button>
    </div>
  );
};

export function EmployeesForm({ canEdit }: EmployeesFormProps) {
  const { restaurant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [terminationReasons, setTerminationReasons] = useState<TerminationReason[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [idMask1, setIdMask1] = useState<string>('');
  const [idMask2, setIdMask2] = useState<string>('');
  const [formData, setFormData] = useState<FormData>({
    first_name: '',
    last_name: '',
    nickname: '',
    access_code: '',
    require_card: false,
    clock_in_out: false,
    job1: '',
    job2: '',
    job3: '',
    job4: '',
    job5: '',
    job6: '',
    pay_rate1: '',
    pay_rate2: '',
    pay_rate3: '',
    pay_rate4: '',
    pay_rate5: '',
    pay_rate6: '',
    status: 'Active',
    w4_allowances: '',
    w4_amount: '',
    salary_day: '',
    termination_id: '',
    termination_date: '',
    id1: '',
    id2: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    emergency_contact: '',
    phone1: '',
    phone2: '',
    email_address: '',
    birth_date: '',
    hire_date: '',
    last_raise_date: '',
    language_status: 'English',
    w4_status: 'Single',
    level1: 'Zero' as skill_level,
    level2: 'Zero' as skill_level,
    level3: 'Zero' as skill_level,
    level4: 'Zero' as skill_level,
    level5: 'Zero' as skill_level,
    level6: 'Zero' as skill_level,
    level7: 'Zero' as skill_level,
    level8: 'Zero' as skill_level,
    level9: 'Zero' as skill_level,
    level10: 'Zero' as skill_level,
    level11: 'Zero' as skill_level,
    level12: 'Zero' as skill_level,
    level13: 'Zero' as skill_level,
    level14: 'Zero' as skill_level,
    level15: 'Zero' as skill_level,
    level16: 'Zero' as skill_level,
    level17: 'Zero' as skill_level,
    level18: 'Zero' as skill_level,
    level19: 'Zero' as skill_level,
    level20: 'Zero' as skill_level,
    cert_date1: null,
    cert_date2: null
  });

  const { register, handleSubmit, reset, formState: { errors }, setValue, watch, setError, clearErrors } = useForm<FormData>({
    defaultValues: {
      first_name: '',
      last_name: '',
      nickname: '',
      access_code: '',
      id1: '',
      id2: '',
      address: '',
      city: '',
      state: 'TX',
      zip_code: '',
      phone1: '',
      phone2: '',
      emergency_contact: '',
      email_address: '',
      birth_date: '',
      hire_date: '',
      last_raise_date: '',
      termination_date: '',
      termination_id: '',
      status: 'Active',
      language_status: 'English',
      w4_status: 'Single',
      w4_amount: '0',
      w4_allowances: '0',
      salary_day: '0',
      cert_date1: '',
      cert_date2: '',
      require_card: false,
      clock_in_out: false,
      job1: '',
      job2: '',
      job3: '',
      job4: '',
      job5: '',
      job6: '',
      pay_rate1: '0',
      pay_rate2: '0',
      pay_rate3: '0',
      pay_rate4: '0',
      pay_rate5: '0',
      pay_rate6: '0',
      level1: 'Zero' as skill_level,
      level2: 'Zero' as skill_level,
      level3: 'Zero' as skill_level,
      level4: 'Zero' as skill_level,
      level5: 'Zero' as skill_level,
      level6: 'Zero' as skill_level,
      level7: 'Zero' as skill_level,
      level8: 'Zero' as skill_level,
      level9: 'Zero' as skill_level,
      level10: 'Zero' as skill_level,
      level11: 'Zero' as skill_level,
      level12: 'Zero' as skill_level,
      level13: 'Zero' as skill_level,
      level14: 'Zero' as skill_level,
      level15: 'Zero' as skill_level,
      level16: 'Zero' as skill_level,
      level17: 'Zero' as skill_level,
      level18: 'Zero' as skill_level,
      level19: 'Zero' as skill_level,
      level20: 'Zero' as skill_level,
      cert_date1: null,
      cert_date2: null
    },
    mode: 'onChange'
  });

  // Add this helper function for mask validation
  const validateMaskInput = (value: string, mask: string): boolean => {
    if (!mask || !value) return true;
    if (value.length !== mask.length) return false;
    
    for (let i = 0; i < mask.length; i++) {
      const maskChar = mask[i];
      const valueChar = value[i];
      
      switch (maskChar) {
        case '#':
          if (!/\d/.test(valueChar)) return false;
          break;
        case 'A':
          if (!/[A-Za-z]/.test(valueChar)) return false;
          break;
        case '*':
          if (!/[A-Za-z0-9]/.test(valueChar)) return false;
          break;
        default:
          if (valueChar !== maskChar) return false;
      }
    }
    
    return true;
  };

  // Update the handleIdInputChange function
  const handleIdInputChange = (field: 'id1' | 'id2', value: string) => {
    const mask = field === 'id1' ? idMask1 : idMask2;
    if (!mask) {
      setValue(field, value);
      return;
    }

    let formattedValue = '';
    let valueIndex = 0;
    
    for (let maskIndex = 0; maskIndex < mask.length && valueIndex < value.length; maskIndex++) {
      const maskChar = mask[maskIndex];
      const valueChar = value[valueIndex];

      switch (maskChar) {
        case '#':
          if (/\d/.test(valueChar)) {
            formattedValue += valueChar;
            valueIndex++;
          }
          break;
        case 'A':
          if (/[A-Za-z]/.test(valueChar)) {
            formattedValue += valueChar.toUpperCase();
            valueIndex++;
          }
          break;
        case '*':
          if (/[A-Za-z0-9]/.test(valueChar)) {
            formattedValue += valueChar.toUpperCase();
            valueIndex++;
          }
          break;
        default:
          formattedValue += maskChar;
          if (valueChar === maskChar) {
            valueIndex++;
          }
      }
    }

    setValue(field, formattedValue);
    
    const isValid = validateMaskInput(formattedValue, mask);
    if (!isValid) {
      setError(field, {
        type: 'pattern',
        message: `Must match the format: ${mask}`
      });
    } else {
      clearErrors(field);
    }
  };

  // Update the registerWithValidation function to include ID field validation
  const registerWithValidation = (fieldName: keyof FormData, options = {}) => {
    const validationRules: Record<string, any> = {
      first_name: { 
        required: 'First name is required',
        minLength: {
          value: 1,
          message: 'First name is required'
        }
      },
      last_name: { 
        required: 'Last name is required',
        minLength: {
          value: 1,
          message: 'Last name is required'
        }
      },
      nickname: { 
        required: 'Nickname is required',
        minLength: {
          value: 1,
          message: 'Nickname is required'
        }
      },
      access_code: {
        required: 'Access code is required',
        pattern: {
          value: /^[0-9]{4}$/,
          message: 'Access code must be 4 digits'
        },
        validate: (value: string) => {
          // Skip validation if editing existing employee with same code
          if (selectedEmployee && selectedEmployee.access_code === value) {
            return true;
          }
          // Check if access code is already in use by another employee in the same restaurant
          const isDuplicate = employees.some(emp => 
            emp.access_code === value && emp.employee_id !== selectedEmployee?.employee_id
          );
          return !isDuplicate || 'Access code is already in use in this restaurant';
        }
      },
      job1: { 
        required: 'Primary job is required',
        validate: (value: string) => value !== '' || 'Primary job is required'
      },
      pay_rate1: {
        required: 'Primary job pay rate is required',
        pattern: {
          value: /^\d+(\.\d{1,2})?$/,
          message: 'Pay rate must be a valid number with up to 2 decimal places'
        },
        min: {
          value: 0,
          message: 'Pay rate cannot be negative'
        }
      },
      email_address: {
        pattern: {
          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
          message: 'Invalid email address'
        }
      },
      birth_date: {
        pattern: {
          value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
          message: 'Date must be in MM/DD/YYYY format'
        }
      },
      hire_date: {
        pattern: {
          value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
          message: 'Date must be in MM/DD/YYYY format'
        }
      },
      termination_date: {
        pattern: {
          value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
          message: 'Date must be in MM/DD/YYYY format'
        }
      },
      id1: {
        validate: (value: string) => {
          if (!idMask1) return true;
          return validateMaskInput(value, idMask1) || `Must match the format: ${idMask1}`;
        }
      },
      id2: {
        validate: (value: string) => {
          if (!idMask2) return true;
          return validateMaskInput(value, idMask2) || `Must match the format: ${idMask2}`;
        }
      },
    };

    return register(fieldName, {
      ...validationRules[fieldName],
      ...options
    });
  };

  // Add this helper function after the registerWithValidation function
  const formatDateInput = (value: string) => {
    // Remove any non-numeric characters
    const numbers = value.replace(/\D/g, '');
    
    // Format as MM/DD/YYYY
    if (numbers.length <= 2) {
      return numbers;
    } else if (numbers.length <= 4) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
    } else if (numbers.length <= 6) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4)}`;
    } else {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 8)}`;
    }
  };

  // Update the formatDateFromISO function
  const formatDateFromISO = (dateString: string | null | undefined) => {
    if (!dateString) return '';
    try {
      // Handle both ISO strings and date objects
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      return `${month}/${day}/${year}`;
    } catch (error) {
      console.error('Error formatting date:', error);
      return '';
    }
  };

  // Update the showDatePicker state to handle multiple date pickers
  const [showDatePicker, setShowDatePicker] = useState({
    birth_date: false,
    hire_date: false,
    last_raise_date: false,
    termination_date: false,
    cert_date1: false,
    cert_date2: false
  });

  // Add these new state variables after the existing ones
  const [showFindModal, setShowFindModal] = useState(false);
  const [showToolsModal, setShowToolsModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddMode, setIsAddMode] = useState(false);
  const [isSkillsExpanded, setIsSkillsExpanded] = useState(false);
  const [idMandatory, setIdMandatory] = useState(false);
  const [id1Mandatory, setId1Mandatory] = useState(false);
  const [id2Mandatory, setId2Mandatory] = useState(false);
  const [certName1, setCertName1] = useState('');
  const [certName2, setCertName2] = useState('');

  const { user, loading: authLoading } = useAuth();

  // Add function to fetch restaurant settings
  const fetchRestaurantSettings = async () => {
    try {
      if (!restaurant?.restaurant_id) {
        console.error('No restaurant ID available');
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No authentication token found');
        return;
      }

      const response = await fetch(`/api/restaurant-settings/${restaurant.restaurant_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch restaurant settings: ${response.statusText}`);
      }

      const settings = await response.json();
      setIdMask1(settings.employee_id_mask1 || '');
      setIdMask2(settings.employee_id_mask2 || '');
      setIdMandatory(!!settings.id1_mandatory || !!settings.id2_mandatory);
      setId1Mandatory(!!settings.id1_mandatory);
      setId2Mandatory(!!settings.id2_mandatory);
      setCertName1(settings.certification_name1 || '');
      setCertName2(settings.certification_name2 || '');
    } catch (error) {
      console.error('Error fetching restaurant settings:', error);
      // You might want to show a user-friendly error message here
    }
  };

  // Add function to apply mask
  const applyMask = (value: string, mask: string): string => {
    if (!mask) return value;
    
    let result = '';
    let valueIndex = 0;
    
    // Remove any non-alphanumeric characters from the input
    const cleanValue = value.replace(/[^a-zA-Z0-9]/g, '');
    
    for (let i = 0; i < mask.length; i++) {
      if (valueIndex >= cleanValue.length) break;
      
      const maskChar = mask[i];
      const valueChar = cleanValue[valueIndex];
      
      if (maskChar === '#') {
        // Only allow numbers
        if (/[0-9]/.test(valueChar)) {
          result += valueChar;
          valueIndex++;
        }
      } else if (maskChar === '-') {
        // Add hyphen from mask
        result += '-';
      } else if (maskChar.toUpperCase() === 'A' || maskChar.toLowerCase() === 'a') {
        // Allow any letter, preserve mask case
        if (/[a-zA-Z]/.test(valueChar)) {
          result += maskChar === maskChar.toUpperCase() ? 
            valueChar.toUpperCase() : valueChar.toLowerCase();
          valueIndex++;
        }
      }
    }
    
    return result;
  };

  useEffect(() => {
    const fetchEmployeesAndJobs = async () => {
      try {
        const [employeesData, jobsData, skillsData, terminationReasonsData] = await Promise.all([
          fetchData(`/api/employees/${restaurant?.restaurant_id}`),
          fetchData(`/api/jobs/${restaurant?.restaurant_id}`),
          fetchData(`/api/skills/${restaurant?.restaurant_id}`),
          fetchData(`/api/termination-reasons/${restaurant?.restaurant_id}`)
        ]);
        
        // Convert IDs to strings when setting state
        setEmployees(employeesData);
        setJobs(jobsData.map((job: any) => ({
          ...job,
          jobs_id: job.jobs_id.toString()
        })));
        setSkills(skillsData);
        setTerminationReasons(terminationReasonsData.map((reason: any) => ({
          ...reason,
          termination_reasons_id: reason.termination_reasons_id.toString()
        })));
      } catch (error) {
        toast.error('Error loading employees data');
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user && restaurant?.restaurant_id) {
      fetchEmployeesAndJobs();
    }
  }, [authLoading, user, restaurant?.restaurant_id]);

  useEffect(() => {
    if (!authLoading && user && restaurant?.restaurant_id) {
      fetchRestaurantSettings();
    }
  }, [authLoading, user, restaurant?.restaurant_id]);

  const handleInputChange = (field: keyof FormData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Update the handleSelect function to properly handle access code
  const handleSelect = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsAddMode(false);
    
    // Log the raw employee data
    console.log('Raw employee data:', employee);

    // Format all date fields and handle skill levels
    const formattedEmployee = {
      ...employee,
      termination_id: employee.termination_id || '',
      birth_date: formatDateFromISO(employee.birth_date),
      hire_date: formatDateFromISO(employee.hire_date),
      last_raise_date: formatDateFromISO(employee.last_raise_date),
      termination_date: formatDateFromISO(employee.termination_date),
      cert_date1: formatDateFromISO(employee.cert_date1),
      cert_date2: formatDateFromISO(employee.cert_date2),
      access_code: employee.access_code || ''
    };

    // Log the formatted employee data
    console.log('Formatted employee data:', formattedEmployee);

    // Set form values
    reset(formattedEmployee);

    // Manually set skill levels after reset, converting enum names to numbers
    for (let i = 1; i <= 20; i++) {
      const levelKey = `level${i}` as keyof FormData;
      const levelValue = employee[levelKey];
      const numericValue = typeof levelValue === 'string' ? convertSkillLevelToNumber(levelValue) : '0';
      setValue(levelKey, numericValue);
    }
  };

  const onSubmit = async (data: FormData) => {
    if (!restaurant?.restaurant_id) {
      toast.error("No restaurant selected");
      return;
    }

    // ID mandatory validation
    if (idMandatory && (!data.id1 || !data.id2)) {
      toast.error("ID1 and ID2 are required (ID Mandatory is enabled in settings)");
      return;
    }

    try {
      // Log the raw form data
      console.log('Raw form data:', data);
      
      // Log the skill levels specifically
      const skillLevels = {};
      for (let i = 1; i <= 20; i++) {
        const levelKey = `level${i}` as keyof FormData;
        skillLevels[levelKey] = data[levelKey];
      }
      console.log('Raw skill levels from form:', skillLevels);

      // Additional validation for termination fields
      if (data.status === 'Terminated' && !data.termination_id) {
        toast.error("Termination reason is required when status is Terminated");
        return;
      }

      // Get the token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Session expired. Please log in again');
        return;
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'X-Restaurant-Id': restaurant.restaurant_id.toString()
      };

      // Helper function to convert MM/DD/YYYY to ISO-8601 format
      const convertToISODate = (dateStr: string | null) => {
        if (!dateStr) return null;
        const [month, day, year] = dateStr.split('/');
        // Create a new Date object and convert to ISO string
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return date.toISOString();
      };

      const updateData = {
        restaurant_id: parseInt(restaurant.restaurant_id),
        first_name: data.first_name,
        last_name: data.last_name,
        nickname: data.nickname,
        access_code: data.access_code || null,
        id1: data.id1,
        id2: data.id2,
        address: data.address,
        city: data.city,
        state: data.state,
        zip_code: data.zip_code,
        phone1: data.phone1,
        phone2: data.phone2,
        emergency_contact: data.emergency_contact,
        email_address: data.email_address,
        birth_date: convertToISODate(data.birth_date),
        hire_date: convertToISODate(data.hire_date),
        last_raise_date: convertToISODate(data.last_raise_date),
        termination_date: convertToISODate(data.termination_date),
        termination_id: data.termination_id ? parseInt(data.termination_id) : null,
        status: data.status,
        language_status: data.language_status,
        w4_status: data.w4_status,
        w4_amount: parseFloat(data.w4_amount) || 0,
        w4_allowances: parseInt(data.w4_allowances) || 0,
        salary_day: parseFloat(data.salary_day) || 0,
        cert_date1: convertToISODate(data.cert_date1),
        cert_date2: convertToISODate(data.cert_date2),
        require_card: data.require_card,
        clock_in_out: data.clock_in_out,
        job1: parseInt(data.job1),
        job2: data.job2 ? parseInt(data.job2) : null,
        job3: data.job3 ? parseInt(data.job3) : null,
        job4: data.job4 ? parseInt(data.job4) : null,
        job5: data.job5 ? parseInt(data.job5) : null,
        job6: data.job6 ? parseInt(data.job6) : null,
        pay_rate1: parseFloat(data.pay_rate1) || 0,
        pay_rate2: parseFloat(data.pay_rate2) || 0,
        pay_rate3: parseFloat(data.pay_rate3) || 0,
        pay_rate4: parseFloat(data.pay_rate4) || 0,
        pay_rate5: parseFloat(data.pay_rate5) || 0,
        pay_rate6: parseFloat(data.pay_rate6) || 0,
        level1: convertToSkillLevel(data.level1),
        level2: convertToSkillLevel(data.level2),
        level3: convertToSkillLevel(data.level3),
        level4: convertToSkillLevel(data.level4),
        level5: convertToSkillLevel(data.level5),
        level6: convertToSkillLevel(data.level6),
        level7: convertToSkillLevel(data.level7),
        level8: convertToSkillLevel(data.level8),
        level9: convertToSkillLevel(data.level9),
        level10: convertToSkillLevel(data.level10),
        level11: convertToSkillLevel(data.level11),
        level12: convertToSkillLevel(data.level12),
        level13: convertToSkillLevel(data.level13),
        level14: convertToSkillLevel(data.level14),
        level15: convertToSkillLevel(data.level15),
        level16: convertToSkillLevel(data.level16),
        level17: convertToSkillLevel(data.level17),
        level18: convertToSkillLevel(data.level18),
        level19: convertToSkillLevel(data.level19),
        level20: convertToSkillLevel(data.level20)
      };

      // Log the data being sent to the API
      console.log('Data being sent to API:', updateData);
      console.log('Converted skill levels:', {
        level1: updateData.level1,
        level2: updateData.level2,
        level3: updateData.level3,
        // ... and so on for all levels
      });

      let response;
      let newEmployeeId = null;

      // If we're in add mode and there's no selected employee, create new
      if (isAddMode && !selectedEmployee) {
        console.log('Creating new employee with data:', updateData);
        response = await fetch(`/api/employees`, {
          method: 'POST',
          headers,
          body: JSON.stringify(updateData)
        });
      } else {
        // Update existing employee
        const employeeId = selectedEmployee?.employee_id;
        console.log('Updating employee', employeeId, 'with data:', updateData);
        response = await fetch(`/api/employees/${restaurant.restaurant_id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ...updateData,
            employee_id: parseInt(employeeId!)
          })
        });
      }

      // Parse the response only once
      const responseData = await response.json();
      console.log('API Response:', responseData);

      if (!response.ok) {
        console.error('Server error response:', responseData);
        throw new Error(responseData.error || 'Failed to save employee');
      }

      if (isAddMode && !selectedEmployee) {
        newEmployeeId = responseData.employee_id;
        console.log('Server response:', responseData);
      }

      // Fetch the updated list of employees
      const updatedEmployees = await fetchData(`/api/employees/${restaurant.restaurant_id}`);
      setEmployees(updatedEmployees);

      // Find the newly created or updated employee
      const employeeId = selectedEmployee?.employee_id || newEmployeeId;
      const updatedEmployee = updatedEmployees.find(
        (emp: Employee) => emp.employee_id.toString() === employeeId?.toString()
      );

      if (updatedEmployee) {
        // Format the employee data
        const formattedEmployee = {
          ...updatedEmployee,
          termination_id: updatedEmployee.termination_id ? updatedEmployee.termination_id.toString() : '',
          birth_date: formatDateFromISO(updatedEmployee.birth_date),
          hire_date: formatDateFromISO(updatedEmployee.hire_date),
          last_raise_date: formatDateFromISO(updatedEmployee.last_raise_date),
          termination_date: formatDateFromISO(updatedEmployee.termination_date),
          cert_date1: formatDateFromISO(updatedEmployee.cert_date1),
          cert_date2: formatDateFromISO(updatedEmployee.cert_date2)
        };

        // Update the form with the saved data
        setSelectedEmployee(formattedEmployee);
        reset(formattedEmployee);

        // Set skill levels
        for (let i = 1; i <= 20; i++) {
          const levelKey = `level${i}` as keyof FormData;
          const levelValue = updatedEmployee[levelKey];
          const numericValue = typeof levelValue === 'string' ? convertSkillLevelToNumber(levelValue) : '0';
          setValue(levelKey, numericValue);
        }

        setIsAddMode(false);
        toast.success(newEmployeeId ? "Employee created successfully" : "Employee updated successfully");
      }
    } catch (error) {
      console.error("Error saving employee:", error);
      // If backend error is about ID1/ID2 required, show inline errors only for the required fields
      const errorMsg = error instanceof Error ? error.message : "Failed to save employee";
      if (errorMsg.includes('ID1 and ID2 are required')) {
        if (id1Mandatory) setError('id1', { type: 'manual', message: 'ID1 is required (ID Mandatory is enabled in settings)' });
        if (id2Mandatory) setError('id2', { type: 'manual', message: 'ID2 is required (ID Mandatory is enabled in settings)' });
      } else if (errorMsg.includes('ID1 is required')) {
        setError('id1', { type: 'manual', message: errorMsg });
      } else if (errorMsg.includes('ID2 is required')) {
        setError('id2', { type: 'manual', message: errorMsg });
      } else {
        toast.error(errorMsg);
      }
    }
  };

  const getInputClassName = (fieldName: keyof FormData) => {
    const baseClasses = "mt-1 block w-full rounded-md border px-2 py-1";
    return `${baseClasses} ${
      errors[fieldName] 
        ? "border-red-500 bg-red-50 focus:ring-red-500 focus:border-red-500" 
        : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
    }`;
  };

  // Add these new handler functions before the return statement
  const handleClose = () => {
    setSelectedEmployee(null);
    setIsAddMode(false);
    reset();
    // You might want to navigate back or close the form here
  };

  const handleAdd = async () => {
    // Check if there's unsaved data in required fields
    const formValues = watch();
    const hasUnsavedData = isAddMode && (
      formValues.first_name ||
      formValues.last_name ||
      formValues.nickname ||
      formValues.access_code
    );

    try {
      if (hasUnsavedData) {
        // If there's unsaved data, submit the form
        await handleSubmit(onSubmit)();
      }

      // Get the first job's ID if available
      const firstJobId = jobs.length > 0 ? jobs[0].jobs_id : '';

      // Reset form with default values
      reset({
        first_name: '',
        last_name: '',
        nickname: '',
        access_code: '',
        require_card: false,
        clock_in_out: false,
        job1: firstJobId, // Set to first job ID
        job2: '',
        job3: '',
        job4: '',
        job5: '',
        job6: '',
        pay_rate1: '0.00', // Set to 0.00
        pay_rate2: '',
        pay_rate3: '',
        pay_rate4: '',
        pay_rate5: '',
        pay_rate6: '',
        termination_id: '',
        termination_date: '',
        status: 'Active',
        id1: '',
        id2: '',
        address: '',
        city: '',
        state: 'TX',
        zip_code: '',
        emergency_contact: '',
        phone1: '',
        phone2: '',
        email_address: '',
        birth_date: '',
        hire_date: '',
        last_raise_date: '',
        language_status: 'English',
        w4_status: 'Single',
        w4_amount: '',
        w4_allowances: '',
        salary_day: '',
        cert_date1: '',
        cert_date2: '',
        level1: 'Zero',
        level2: 'Zero',
        level3: 'Zero',
        level4: 'Zero',
        level5: 'Zero',
        level6: 'Zero',
        level7: 'Zero',
        level8: 'Zero',
        level9: 'Zero',
        level10: 'Zero',
        level11: 'Zero',
        level12: 'Zero',
        level13: 'Zero',
        level14: 'Zero',
        level15: 'Zero',
        level16: 'Zero',
        level17: 'Zero',
        level18: 'Zero',
        level19: 'Zero',
        level20: 'Zero'
      });

      setSelectedEmployee(null);
      setIsAddMode(true);

      // Focus on the first name field for the next entry
      const firstNameInput = document.querySelector('input[name="first_name"]');
      if (firstNameInput) {
        (firstNameInput as HTMLInputElement).focus();
      }

      if (hasUnsavedData) {
        toast.success('Employee saved successfully. Ready for next entry.');
      }
    } catch (error) {
      console.error('Error in handleAdd:', error);
      toast.error('Failed to save employee. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!selectedEmployee || !canEdit) return;

    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('No authentication token found');
        return;
      }

      const response = await fetch(`/api/employees/${selectedEmployee.employee_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      let responseData = null;
      if (!response.ok) {
        try {
          responseData = await response.json();
        } catch (e) {
          responseData = {};
        }
        throw new Error(responseData.error || 'Failed to delete employee');
      } else {
        // Optionally parse the response if backend returns a body
        try {
          responseData = await response.json();
        } catch (e) {
          // No body returned, that's fine
        }
      }

      // Remove the employee from the list
      setEmployees(employees.filter(emp => emp.employee_id !== selectedEmployee.employee_id));
      setSelectedEmployee(null);
      reset();
      toast.success('Employee deleted successfully');
    } catch (error) {
      console.error('Error deleting employee:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete employee');
    }
  };

  const handleFind = () => {
    setShowFindModal(true);
  };

  const handleTools = () => {
    setShowToolsModal(true);
  };

  const handleCancel = () => {
    if (selectedEmployee) {
      handleSelect(selectedEmployee);
    } else {
      setIsAddMode(false);
      reset();
    }
  };

  // Add this inside EmployeesForm
  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'phone1' | 'phone2') => {
    const formatted = formatPhoneNumber(e.target.value);
    setValue(field, formatted);
  };

  // Add this function after your hooks (e.g., after useForm)
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof FormData) => {
    const formatted = formatDateInput(e.target.value);
    setValue(field, formatted);
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  // Update the return statement to include the ButtonBar and modals
  return (
    <div className="flex flex-col gap-6">
      <ButtonBar
        onClose={handleClose}
        onSave={handleSubmit(onSubmit)}
        onAdd={handleAdd}
        onDelete={handleDelete}
        onFind={handleFind}
        onTools={handleTools}
        onCancel={handleCancel}
        canEdit={canEdit}
      />

      {/* Find Modal */}
      {showFindModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-lg font-semibold mb-4">Find Employee</h2>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or ID..."
              className="w-full px-3 py-2 border rounded mb-4"
            />
            <div className="max-h-60 overflow-y-auto">
              {employees
                .filter(emp => 
                  emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  emp.employee_id.toString().includes(searchTerm)
                )
                .map(emp => (
                  <div
                    key={emp.employee_id}
                    className="p-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      handleSelect(emp);
                      setShowFindModal(false);
                      setSearchTerm('');
                    }}
                  >
                    {emp.first_name} {emp.last_name} (ID: {emp.employee_id})
                  </div>
                ))
              }
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={() => {
                  setShowFindModal(false);
                  setSearchTerm('');
                }}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tools Modal */}
      {showToolsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-96">
            <h2 className="text-lg font-semibold mb-4">Tools</h2>
            <div className="space-y-2">
              <button className="w-full p-2 text-left hover:bg-gray-100 rounded">
                Export Employee Data
              </button>
              <button className="w-full p-2 text-left hover:bg-gray-100 rounded">
                Print Employee Report
              </button>
              <button className="w-full p-2 text-left hover:bg-gray-100 rounded">
                Reset Password
              </button>
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setShowToolsModal(false)}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    <div className="flex gap-6">
      {/* List View */}
      <div className="w-1/3 bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Employees List</h3>
        </div>
        <div className="divide-y divide-gray-200 max-h-[calc(100vh-250px)] overflow-y-auto">
          {employees.map((employee) => (
            <div
              key={employee.employee_id}
              className={`px-4 py-4 cursor-pointer hover:bg-gray-50 ${
                selectedEmployee?.employee_id === employee.employee_id ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleSelect(employee)}
            >
              <div className="flex justify-between items-center">
                                 <div>
                   <h4 className="text-sm font-medium text-gray-900">
                     {employee.first_name} {employee.last_name}
                   </h4>
                                       <p className="text-sm text-gray-500">
                      {(() => {
                        const assignedJobs = [employee.job1, employee.job2, employee.job3, employee.job4, employee.job5, employee.job6]
                          .filter(jobId => jobId).length;
                        
                        if (assignedJobs === 1) {
                          return <span className="text-green-600">1 job assigned</span>;
                        } else {
                          return <span className="text-blue-600">{assignedJobs} jobs assigned</span>;
                        }
                      })()}
                    </p>
                 </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  employee.status === 'Active' ? 'bg-green-100 text-green-800' :
                  employee.status === 'Inactive' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {employee.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Form */}
      <div className="w-2/3">
          {(selectedEmployee || isAddMode) ? (
          <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg divide-y divide-gray-200">
            <div className="px-4 py-5 sm:p-6">
              {/* Personal Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Personal Information</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                      <label className="block text-sm font-medium text-gray-700">
                        First Name <span className="text-red-500">*</span>
                      </label>
                    <input
                      type="text"
                      {...registerWithValidation('first_name')}
                      className={getInputClassName('first_name')}
                      disabled={!canEdit}
                    />
                    {errors.first_name && (
                      <p className="mt-1 text-sm text-red-600">{errors.first_name.message}</p>
                    )}
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                    <input
                      type="text"
                      {...registerWithValidation('last_name')}
                      className={getInputClassName('last_name')}
                      disabled={!canEdit}
                    />
                    {errors.last_name && (
                      <p className="mt-1 text-sm text-red-600">{errors.last_name.message}</p>
                    )}
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Nickname <span className="text-red-500">*</span>
                      </label>
                    <input
                      type="text"
                      {...registerWithValidation('nickname')}
                      className={getInputClassName('nickname')}
                      disabled={!canEdit}
                    />
                    {errors.nickname && (
                      <p className="mt-1 text-sm text-red-600">{errors.nickname.message}</p>
                    )}
                  </div>
                  <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Access Code <span className="text-red-500">*</span>
                      </label>
                    <input
                      type="text"
                      {...registerWithValidation('access_code')}
                      className={getInputClassName('access_code')}
                      disabled={!canEdit}
                      maxLength={4}
                    />
                      {errors.access_code && (
                        <p className="mt-1 text-sm text-red-600">{errors.access_code.message}</p>
                      )}
                  </div>
                </div>
              </div>

              {/* ID Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">ID Information</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  {/* ID1 Field */}
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700">
                      ID1 {idMask1 && <span className="text-gray-500">({idMask1})</span>}
                      {errors.id1 && (
                        <span className="ml-2 text-red-600 text-xs font-semibold">{errors.id1.message}</span>
                      )}
                    </label>
                    <input
                      type="text"
                      {...register('id1', {
                        required: id1Mandatory ? 'ID1 is required' : false,
                        maxLength: idMask1.length,
                        validate: (value) => {
                          if (!value) return !id1Mandatory || 'ID1 is required';
                          return validateMaskInput(value, idMask1) || 'ID1 does not match the required format';
                        }
                      })}
                      onChange={(e) => handleIdInputChange('id1', e.target.value)}
                      className={getInputClassName('id1')}
                      disabled={!canEdit}
                    />
                    {errors.id1 && (
                      <p className="mt-1 text-sm text-red-600">{errors.id1.message}</p>
                    )}
                  </div>
                  {/* ID2 Field */}
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700">
                      ID2 {idMask2 && <span className="text-gray-500">({idMask2})</span>}
                      {errors.id2 && (
                        <span className="ml-2 text-red-600 text-xs font-semibold">{errors.id2.message}</span>
                      )}
                    </label>
                    <input
                      type="text"
                      {...register('id2', {
                        required: id2Mandatory ? 'ID2 is required' : false,
                        maxLength: idMask2.length,
                        validate: (value) => {
                          if (!value) return !id2Mandatory || 'ID2 is required';
                          return validateMaskInput(value, idMask2) || 'ID2 does not match the required format';
                        }
                      })}
                      onChange={(e) => handleIdInputChange('id2', e.target.value)}
                      className={getInputClassName('id2')}
                      disabled={!canEdit}
                    />
                    {errors.id2 && (
                      <p className="mt-1 text-sm text-red-600">{errors.id2.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone #1</label>
                    <input
                      type="text"
                      {...registerWithValidation('phone1', {
                        pattern: {
                          value: /^\(\d{3}\) \d{3}-\d{4}$/,
                          message: 'Phone number must be in (XXX) XXX-XXXX format'
                        }
                      })}
                      className={getInputClassName('phone1')}
                      disabled={!canEdit}
                      placeholder="(XXX) XXX-XXXX"
                      value={watch('phone1') || ''}
                      onChange={(e) => handlePhoneNumberChange(e, 'phone1')}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); } }}
                      autoComplete="new-phone"
                      name="phone1-no-autofill"
                      readOnly
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                    {errors.phone1 && (
                      <p className="mt-1 text-sm text-red-600">{errors.phone1.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Phone #2</label>
                    <input
                      type="text"
                      {...registerWithValidation('phone2', {
                        pattern: {
                          value: /^\(\d{3}\) \d{3}-\d{4}$/,
                          message: 'Phone number must be in (XXX) XXX-XXXX format'
                        }
                      })}
                      className={getInputClassName('phone2')}
                      disabled={!canEdit}
                      placeholder="(XXX) XXX-XXXX"
                      value={watch('phone2') || ''}
                      onChange={(e) => handlePhoneNumberChange(e, 'phone2')}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); } }}
                      autoComplete="new-phone2"
                      name="phone2-no-autofill"
                      readOnly
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                    {errors.phone2 && (
                      <p className="mt-1 text-sm text-red-600">{errors.phone2.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email Address</label>
                    <input
                      type="email"
                      {...registerWithValidation('email_address', {
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address'
                        }
                      })}
                      className={getInputClassName('email_address')}
                      disabled={!canEdit}
                    />
                      {errors.email_address && (
                        <p className="mt-1 text-sm text-red-600">{errors.email_address.message}</p>
                      )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Emergency Contact</label>
                    <input
                      type="text"
                      {...registerWithValidation('emergency_contact')}
                      className={getInputClassName('emergency_contact')}
                      disabled={!canEdit}
                      autoComplete="new-emergency"
                      name="emergency-no-autofill"
                      value={watch('emergency_contact') || ''}
                      onChange={e => setValue('emergency_contact', e.target.value)}
                      readOnly
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                      {errors.emergency_contact && (
                        <p className="mt-1 text-sm text-red-600">{errors.emergency_contact.message}</p>
                      )}
                  </div>
                </div>
              </div>

              {/* Address Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Address Information</h3>
                  <div className="grid grid-cols-1 gap-4">
                  <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Street Address
                      </label>
                    <input
                      type="text"
                      {...registerWithValidation('address', {
                        required: false
                      })}
                      className={getInputClassName('address')}
                      disabled={!canEdit}
                      placeholder="123 Main St"
                      autoComplete="new-address"
                      name="address-no-autofill"
                      value={watch('address') || ''}
                      onChange={e => {
                        const formatted = formatAddress(e.target.value);
                        setValue('address', formatted);
                      }}
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                      {errors.address && (
                        <p className="mt-1 text-sm text-red-600">{errors.address.message}</p>
                      )}
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                        <label className="block text-sm font-medium text-gray-700">
                          City
                        </label>
                    <input
                      type="text"
                      {...registerWithValidation('city', {
                        required: false
                      })}
                      className={getInputClassName('city')}
                      disabled={!canEdit}
                      placeholder="City"
                      autoComplete="new-city"
                      name="city-no-autofill"
                      value={watch('city') || ''}
                      onChange={e => {
                        const formatted = formatAddress(e.target.value);
                        setValue('city', formatted);
                      }}
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                        {errors.city && (
                          <p className="mt-1 text-sm text-red-600">{errors.city.message}</p>
                        )}
                  </div>
                  <div>
                        <label className="block text-sm font-medium text-gray-700">
                          State
                        </label>
                        <select
                          {...registerWithValidation('state', {
                            required: false
                          })}
                          className={`${getInputClassName('state')} pr-8`}
                      disabled={!canEdit}
                          value={watch('state') || ''}
                          onChange={e => setValue('state', e.target.value)}
                        >
                          <option value="">Select State</option>
                          {US_STATES.map(state => (
                            <option key={state.value} value={state.value}>
                              {state.label}
                            </option>
                          ))}
                        </select>
                        {errors.state && (
                          <p className="mt-1 text-sm text-red-600">{errors.state.message}</p>
                        )}
                  </div>
                  <div>
                        <label className="block text-sm font-medium text-gray-700">
                          ZIP Code
                        </label>
                    <input
                      type="text"
                      {...registerWithValidation('zip_code', {
                        required: false,
                        pattern: {
                          value: /^\d{5}(-\d{4})?$/,
                          message: 'Enter a valid ZIP code (e.g., 12345 or 12345-6789)'
                        },
                        validate: (value) => {
                          if (value && !/^\d{5}(-\d{4})?$/.test(value)) {
                            return 'Enter a valid ZIP code (e.g., 12345 or 12345-6789)';
                          }
                          return true;
                        }
                      })}
                      className={getInputClassName('zip_code')}
                      disabled={!canEdit}
                      placeholder="12345"
                      maxLength={10}
                      autoComplete="new-zip"
                      name="zip-no-autofill"
                      value={watch('zip_code') || ''}
                      onChange={e => setValue('zip_code', e.target.value)}
                      readOnly
                      onFocus={e => e.currentTarget.readOnly = false}
                    />
                        {errors.zip_code && (
                          <p className="mt-1 text-sm text-red-600">{errors.zip_code.message}</p>
                        )}
                      </div>
                  </div>
                </div>
              </div>

              {/* Employment Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Employment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Status</label>
                      <select
                        {...registerWithValidation('status')}
                        className={getInputClassName('status')}
                        disabled={!canEdit}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Terminated">Terminated</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Termination Reason {watch('status') === 'Terminated' && <span className="text-red-500">*</span>}
                      </label>
                      <select
                        {...registerWithValidation('termination_id', {
                          required: watch('status') === 'Terminated' ? 'Termination reason is required when status is Terminated' : false
                        })}
                        className={getInputClassName('termination_id')}
                        disabled={!canEdit || watch('status') !== 'Terminated'}
                      >
                        <option value="">Select a reason</option>
                        {terminationReasons.map(reason => (
                          <option key={reason.termination_reasons_id} value={reason.termination_reasons_id}>
                            {reason.name}
                          </option>
                        ))}
                      </select>
                      {errors.termination_id && (
                        <p className="mt-1 text-sm text-red-600">{errors.termination_id.message}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Date Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Date Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Birth Date (MM/DD/YYYY)</label>
                    <input
                        type="text"
                        {...registerWithValidation('birth_date', {
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                        })}
                      className={getInputClassName('birth_date')}
                      disabled={!canEdit}
                      placeholder="MM/DD/YYYY"
                        value={watch('birth_date') || ''}
                        onChange={(e) => handleDateChange(e, 'birth_date')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                      />
                      {errors.birth_date && (
                        <p className="mt-1 text-sm text-red-600">{errors.birth_date.message}</p>
                      )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Hire Date (MM/DD/YYYY)</label>
                    <input
                        type="text"
                        {...registerWithValidation('hire_date', {
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                        })}
                      className={getInputClassName('hire_date')}
                      disabled={!canEdit}
                      placeholder="MM/DD/YYYY"
                        value={watch('hire_date') || ''}
                        onChange={(e) => handleDateChange(e, 'hire_date')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                      />
                      {errors.hire_date && (
                        <p className="mt-1 text-sm text-red-600">{errors.hire_date.message}</p>
                      )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Last Raise Date (MM/DD/YYYY)</label>
                    <input
                        type="text"
                        {...registerWithValidation('last_raise_date', {
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                        })}
                      className={getInputClassName('last_raise_date')}
                      disabled={!canEdit}
                      placeholder="MM/DD/YYYY"
                        value={watch('last_raise_date') || ''}
                        onChange={(e) => handleDateChange(e, 'last_raise_date')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                      />
                      {errors.last_raise_date && (
                        <p className="mt-1 text-sm text-red-600">{errors.last_raise_date.message}</p>
                      )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Termination Date (MM/DD/YYYY)
                      {watch('status') === 'Terminated' && <span className="text-red-500">*</span>}
                    </label>
                    <input
                        type="text"
                      {...registerWithValidation('termination_date', {
                          required: watch('status') === 'Terminated' ? 'Termination date is required when status is Terminated' : false,
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                      })}
                      className={getInputClassName('termination_date')}
                      disabled={!canEdit || watch('status') !== 'Terminated'}
                      placeholder="MM/DD/YYYY"
                        value={watch('termination_date') || ''}
                        onChange={(e) => handleDateChange(e, 'termination_date')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                    />
                    {errors.termination_date && (
                      <p className="mt-1 text-sm text-red-600">{errors.termination_date.message}</p>
                    )}
                  </div>
                </div>
              </div>

                {/* Certification Dates */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Certification Dates</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        {certName1 ? (<><b>{certName1}</b> Date</>) : 'Certification Date 1 (MM/DD/YYYY)'}
                      </label>
                      <input
                        type="text"
                        {...registerWithValidation('cert_date1', {
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                        })}
                        className={getInputClassName('cert_date1')}
                        disabled={!canEdit}
                        placeholder="MM/DD/YYYY"
                        value={watch('cert_date1') || ''}
                        onChange={(e) => handleDateChange(e, 'cert_date1')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                      />
                      {errors.cert_date1 && (
                        <p className="mt-1 text-sm text-red-600">{errors.cert_date1.message}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        {certName2 ? (<><b>{certName2}</b> Date</>) : 'Certification Date 2 (MM/DD/YYYY)'}
                      </label>
                      <input
                        type="text"
                        {...registerWithValidation('cert_date2', {
                          pattern: {
                            value: /^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])\/\d{4}$/,
                            message: 'Date must be in MM/DD/YYYY format'
                          }
                        })}
                        className={getInputClassName('cert_date2')}
                        disabled={!canEdit}
                        placeholder="MM/DD/YYYY"
                        value={watch('cert_date2') || ''}
                        onChange={(e) => handleDateChange(e, 'cert_date2')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                          }
                        }}
                      />
                      {errors.cert_date2 && (
                        <p className="mt-1 text-sm text-red-600">{errors.cert_date2.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Language Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Language Information</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Language</label>
                    <select
                      {...registerWithValidation('language_status')}
                      className={getInputClassName('language_status')}
                      disabled={!canEdit}
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* W4 Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">W4 Information</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">W4 Status</label>
                    <select
                      {...registerWithValidation('w4_status')}
                      className={getInputClassName('w4_status')}
                      disabled={!canEdit}
                    >
                      <option value="Single">Single</option>
                      <option value="Married">Married</option>
                      <option value="Married/Single Rate">Married/Single Rate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Amount</label>
                    <input
                      type="number"
                      step="0.01"
                        {...registerWithValidation('w4_amount', {
                          min: {
                            value: 0,
                            message: 'Amount must be greater than or equal to 0'
                          },
                          max: {
                            value: 999.99,
                            message: 'Amount cannot exceed 999.99'
                          },
                          pattern: {
                            value: /^\d{1,3}(\.\d{1,2})?$/,
                            message: 'Amount must be a number with up to 2 decimal places'
                          }
                        })}
                      className={getInputClassName('w4_amount')}
                      disabled={!canEdit}
                        placeholder="0.00"
                    />
                      {errors.w4_amount && (
                        <p className="mt-1 text-sm text-red-600">{errors.w4_amount.message}</p>
                      )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Allowances</label>
                      <select
                      {...registerWithValidation('w4_allowances')}
                      className={getInputClassName('w4_allowances')}
                      disabled={!canEdit}
                      >
                        <option value="0">0</option>
                        <option value="1">1</option>
                      </select>
                      {errors.w4_allowances && (
                        <p className="mt-1 text-sm text-red-600">{errors.w4_allowances.message}</p>
                      )}
                  </div>
                </div>
              </div>

              {/* Salary Information */}
              <div className="mb-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Salary Information</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Salary/Day</label>
                    <input
                      type="number"
                        step="0.01"
                        {...registerWithValidation('salary_day', {
                          min: {
                            value: 0,
                            message: 'Salary must be greater than or equal to 0'
                          },
                          max: {
                            value: 999.99,
                            message: 'Salary cannot exceed 999.99'
                          },
                          pattern: {
                            value: /^\d{1,3}(\.\d{1,2})?$/,
                            message: 'Salary must be a number with up to 2 decimal places'
                          }
                        })}
                      className={getInputClassName('salary_day')}
                      disabled={!canEdit}
                        placeholder="0.00"
                    />
                      {errors.salary_day && (
                        <p className="mt-1 text-sm text-red-600">{errors.salary_day.message}</p>
                      )}
                  </div>
                </div>
              </div>

              {/* Checkboxes */}
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="require_card"
                      {...registerWithValidation('require_card')}
                    className="h-4 w-4 rounded border-gray-300"
                      disabled={!canEdit}
                  />
                  <label htmlFor="require_card" className="text-sm font-medium text-gray-700">
                    Require Card
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="clock_in_out"
                      {...registerWithValidation('clock_in_out')}
                    className="h-4 w-4 rounded border-gray-300"
                      disabled={!canEdit}
                  />
                  <label htmlFor="clock_in_out" className="text-sm font-medium text-gray-700">
                    Clock In/Clock Out
                  </label>
                </div>
              </div>

                {/* Jobs Section - Improved Compact Layout */}
                <div className="mb-6 bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold mb-3 text-gray-900 border-b pb-2">Jobs & Pay Rates</h3>
                  <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((num) => {
                  const currentJobId = watch(`job${num}` as keyof FormData);
                  const currentJob = jobs.find(job => job.jobs_id === currentJobId);
                  
                  return (
                      <div key={`job${num}`} className="flex items-center gap-2 bg-white p-2 rounded shadow-sm">
                        <div className="flex-grow">
                      <select
                            {...register(`job${num}` as keyof FormData)}
                            className="w-full rounded border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500"
                        disabled={!canEdit}
                      >
                            <option value="">&lt;empty&gt;</option>
                            {jobs
                              .sort((a, b) => a.job_number - b.job_number)
                              .map((job) => (
                                <option key={job.jobs_id} value={job.jobs_id}>
                                  #{job.job_number} - {job.name}
                                </option>
                              ))}
                      </select>
                                             {currentJob && (
                         <div className="text-xs text-gray-500 mt-1">
                           Current: #{currentJob.job_number} - {currentJob.name}
                         </div>
                       )}
                    </div>
                        <div className="w-28">
                      <input
                        type="number"
                        step="0.01"
                            {...register(`pay_rate${num}` as keyof FormData)}
                            className="w-full rounded border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500"
                            placeholder="$ Rate"
                        disabled={!canEdit}
                      />
                    </div>
                  </div>
                )})}
                  </div>
              </div>

                {/* Skills Section - Collapsible Box */}
                <div className="mb-6 bg-gray-50 p-4 rounded-lg">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsSkillsExpanded(!isSkillsExpanded);
                    }}
                    className="w-full flex items-center justify-between text-lg font-semibold text-gray-900 border-b pb-2 hover:bg-gray-100 rounded-t-lg p-2"
                  >
                    <div className="flex items-center gap-2">
                      <span>Skills</span>
                      {Object.keys(errors).some(key => key.startsWith('level')) && (
                        <span className="text-red-500 text-sm">(Changes need to be saved)</span>
                      )}
                    </div>
                    <span className="text-gray-500">
                      {isSkillsExpanded ? '▼' : '▶'}
                    </span>
                  </button>
                  {isSkillsExpanded && (
                    <div className="grid grid-cols-4 gap-3 mt-3">
                      {[...Array(20)].map((_, index) => {
                        const skillNum = index + 1;
                        const skill = skills.find(s => s.skill_number === skillNum);
                        const levelKey = `level${skillNum}` as keyof FormData;
                        const hasError = errors[levelKey];
                        
                        return (
                          <div key={`skill${skillNum}`} className={`flex items-center gap-2 bg-white p-2 rounded shadow-sm ${hasError ? 'border border-red-500' : ''}`}>
                            <div className="flex-grow">
                              <label className="text-sm font-medium text-gray-600 truncate block" title={skill?.name || `Skill ${skillNum}`}>
                                {skill?.name || `Skill ${skillNum}`}
                              </label>
                            </div>
                            <input
                              type="text"
                              {...register(levelKey)}
                              className={`w-20 rounded border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500 ${hasError ? 'border-red-500' : ''}`}
                              disabled={!canEdit}
                              maxLength={2}
                              placeholder="0-10"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
            </div>
          </form>
        ) : (
          <div className="bg-white shadow rounded-lg p-6 text-center text-gray-500">
            Select an employee from the list or click Add to create a new employee
          </div>
        )}
      </div>
    </div>
  </div>
  );
}

// Add API functions for employee operations
const updateEmployee = async (employeeId: number, data: any) => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }

  const response = await fetch(`/api/employees/${employeeId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to update employee');
  }

  return response.json();
};

const createEmployee = async (data: any) => {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No authentication token found');
  }

  const response = await fetch('/api/employees', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to create employee');
  }

  return response.json();
}; 