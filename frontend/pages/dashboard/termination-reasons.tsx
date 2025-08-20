import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { TerminationReasonsForm } from '../../components/restaurant/TerminationReasonsForm';

export default function TerminationReasonsPage() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Termination Reasons"
        viewPermission="can_view_termination_reasons"
        editPermission="can_edit_termination_reasons"
        title="Termination Reasons Management"
        description="Manage termination reasons and their descriptions."
      >
        <TerminationReasonsForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 