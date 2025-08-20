import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import { useAuth } from '@/context/AuthContext';
import { EmployeesForm } from '@/components/restaurant/EmployeesForm';
import dynamic from 'next/dynamic';

// Disable automatic static optimization
export const config = {
  unstable_runtimeJS: true,
  unstable_JsPreload: false,
};

function EmployeesPage() {
  const { user, restaurant, userAccess } = useAuth();

  if (!user || !restaurant || !userAccess) {
    return null;
  }

  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Employees"
        viewPermission="can_view_employees"
        editPermission="can_edit_employees"
        title="Employee Management"
        description="Manage employee information, job assignments, and pay rates."
      >
        <EmployeesForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
}

// Disable SSR for this page
export default dynamic(() => Promise.resolve(EmployeesPage), {
  ssr: false
}); 