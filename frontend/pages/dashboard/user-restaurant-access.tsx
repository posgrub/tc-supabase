import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { UserRestaurantAccessSplitView } from '../../components/UserRestaurantAccessSplitView';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';

export default function UserRestaurantAccess() {
  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="User Restaurant Access"
        viewPermission="can_view_user_restaurant_settings"
        editPermission="can_edit_user_restaurant_settings"
        title="User Restaurant Access"
        description="Manage user access and permissions for each restaurant."
      >
        <UserRestaurantAccessSplitView />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 