import ProtectedRoute from '../../components/auth/ProtectedRoute';
import { PermissionPageTemplate } from '../../components/templates/PermissionPageTemplate';
import TimeCardsForm from '@/components/restaurant/TimeCardsForm';
import { useAuth } from '@/context/AuthContext';

export default function TimecardsPage() {
  const { restaurant } = useAuth();

  return (
    <ProtectedRoute>
      <PermissionPageTemplate
        moduleName="Time Cards"
        viewPermission="can_view_time_cards"
        editPermission="can_edit_time_cards"
        title="Time Card Management"
        description="Manage, edit, and review employee time cards for payroll processing."
      >
        {restaurant && <TimeCardsForm restaurantId={restaurant.restaurant_id} />}
      </PermissionPageTemplate>
    </ProtectedRoute>
  );
} 