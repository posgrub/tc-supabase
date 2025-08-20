import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { LaborGroupsForm } from '@/components/restaurant/LaborGroupsForm';

export default function LaborGroupsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Labor Groups"
        viewPermission="can_view_labor"
        editPermission="can_edit_labor"
        title="Labor Groups Management"
        description="Manage labor groups for your restaurant."
      >
        <LaborGroupsForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 