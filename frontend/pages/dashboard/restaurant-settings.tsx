import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { RestaurantSettingsForm } from '../../components/restaurant/RestaurantSettingsForm';
import { useAuth } from '@/context/AuthContext';
import { PermissionPageTemplate } from '@/components/templates/PermissionPageTemplate';

export default function RestaurantSettings() {
  const { restaurant } = useAuth();

  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Restaurant Settings"
        viewPermission="can_view_restaurant_settings"
        editPermission="can_edit_restaurant_settings"
        title="Restaurant Settings"
        description={`Configure settings for ${restaurant?.restaurant_name || 'your restaurant'}`}
      >
        <RestaurantSettingsForm />
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 