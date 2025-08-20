import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { SkillsForm } from '@/components/restaurant/SkillsForm';

export default function SkillsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Skills"
        viewPermission="can_view_skills"
        editPermission="can_edit_skills"
        title="Skills Management"
        description="Manage skills and their associated codes."
      >
        <SkillsForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 