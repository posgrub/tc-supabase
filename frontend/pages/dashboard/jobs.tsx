import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { JobsForm } from '@/components/restaurant/JobsForm';

export default function JobsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Jobs"
        viewPermission="can_view_jobs"
        editPermission="can_edit_jobs"
        title="Jobs Management"
        description="Manage job positions, pay rates, and job requirements."
      >
        <JobsForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 