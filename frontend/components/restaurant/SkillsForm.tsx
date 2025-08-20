import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'react-hot-toast';

interface Skill {
  id: number;
  skill_number: number;
  restaurant_id: number;
  name: string;
  code: string;
}

interface SkillFormData {
  name: string;
  skill_number: number;
  code: string;
}

interface SkillsFormProps {
  canEdit?: boolean;
}

export function SkillsForm({ canEdit = false }: SkillsFormProps) {
  const { restaurant, user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [originalSkill, setOriginalSkill] = useState<Skill | null>(null);
  
  const { register, handleSubmit, reset, formState: { isDirty, errors }, setValue, watch } = useForm<SkillFormData>({
    defaultValues: {
      name: '',
      skill_number: 1,
      code: ''
    }
  });

  useEffect(() => {
    if (restaurant?.restaurant_id && user) {
      fetchSkills();
    }
  }, [restaurant?.restaurant_id, user]);

  const fetchSkills = async () => {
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

      const response = await fetch(`/api/skills/${restaurant.restaurant_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch skills');
      }
      
      const data = await response.json();
      // Sort skills by ID
      const sortedSkills = [...data].sort((a, b) => a.id - b.id);
      setSkills(sortedSkills);
    } catch (err) {
      console.error('Error fetching skills:', err);
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching skills';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: SkillFormData) => {
    if (!restaurant?.restaurant_id || !canEdit || !editingSkill) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Authentication token not found');
        return;
      }

      const response = await fetch(`/api/skills/${restaurant.restaurant_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id: editingSkill.id,
          name: data.name,
          skill_number: data.skill_number,
          code: data.code
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update skill');
      }

      const updatedSkill = await response.json();
      setSkills(skills => 
        skills.map(skill => skill.id === editingSkill.id ? updatedSkill : skill)
          .sort((a, b) => a.id - b.id)
      );
      toast.success('Skill updated successfully');
      setEditingSkill(null);
      reset();
      
    } catch (err) {
      console.error('Error saving skill:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while saving skill');
      toast.error('Failed to save skill');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSkill = (skill: Skill) => {
    setEditingSkill(skill);
    setOriginalSkill(skill);
    setValue('name', skill.name);
    setValue('skill_number', skill.skill_number);
    setValue('code', skill.code);
  };

  const handleCancel = () => {
    setEditingSkill(null);
    setOriginalSkill(null);
    reset({
      name: '',
      skill_number: 1,
      code: ''
    });
  };

  if (isLoading) {
    return <div className="flex justify-center items-center min-h-[400px]">
      <div className="text-gray-500">Loading...</div>
    </div>;
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-200px)]">
      {/* Left Side - Skills List */}
      <div className="w-1/3 bg-white shadow rounded-lg p-4 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Skills List</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="space-y-1">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className={`p-2 rounded cursor-pointer hover:bg-gray-50 ${
                  editingSkill?.id === skill.id ? 'bg-blue-50 border border-blue-200' : 'border border-gray-200'
                }`}
                onClick={() => handleSelectSkill(skill)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900 text-sm">{skill.name}</h3>
                    <p className="text-xs text-gray-500">
                      #{skill.skill_number} • {skill.code}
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
        {editingSkill ? (
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {canEdit ? 'Edit Skill' : 'View Skill'}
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
                <label htmlFor="skill_number" className="block text-sm font-medium text-gray-700">
                  Skill Number
                </label>
                <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                  {editingSkill?.skill_number}
                </div>
              </div>

              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Skill Name
                </label>
                <Input
                  type="text"
                  id="name"
                  {...register('name', { required: true })}
                  className="mt-1"
                  disabled={!canEdit}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">Skill name is required</p>
                )}
              </div>

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700">
                  Skill Code
                </label>
                <Input
                  type="text"
                  id="code"
                  {...register('code', { required: true })}
                  className="mt-1"
                  disabled={!canEdit}
                />
                {errors.code && (
                  <p className="mt-1 text-sm text-red-600">Skill code is required</p>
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
            <p className="text-gray-500">Select a skill to view or edit details</p>
          </div>
        )}
      </div>
    </div>
  );
} 