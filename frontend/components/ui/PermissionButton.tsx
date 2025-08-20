import React from 'react';
import { Button } from './Button';
import { useAuth, UserRestaurantAccess } from '../../context/AuthContext';

interface PermissionButtonProps {
  // Button props
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  
  // Permission props
  viewPermission: keyof UserRestaurantAccess;
  editPermission?: keyof UserRestaurantAccess;
  requireEdit?: boolean; // If true, requires edit permission. If false, only requires view permission
  
  // Tooltip props
  tooltip?: string;
  disabledTooltip?: string;
}

export function PermissionButton({
  children,
  onClick,
  variant = 'default',
  size = 'default',
  disabled = false,
  className = '',
  type = 'button',
  viewPermission,
  editPermission,
  requireEdit = false,
  tooltip,
  disabledTooltip
}: PermissionButtonProps) {
  const { canView, canEdit, hasPermission, user, userAccess } = useAuth();
  
  // Determine if the button should be disabled based on permissions
  const hasRequiredPermission = () => {
    // Super admin always has permission
    if (user?.is_super_admin) return true;
    
    // If no user or access, no permission
    if (!user || !userAccess) return false;
    
    // First check if user has view permission
    const hasView = userAccess[viewPermission] || false;
    if (!hasView) return false;
    
    // If edit is required, check edit permission
    if (requireEdit && editPermission) {
      return userAccess[editPermission] || false;
    }
    
    // If only view is required, we already know they have view permission
    return true;
  };
  
  const isDisabled = disabled || !hasRequiredPermission();
  
  // Determine tooltip text
  const getTooltip = () => {
    if (isDisabled && disabledTooltip) {
      return disabledTooltip;
    }
    if (!hasRequiredPermission()) {
      const viewPermName = String(viewPermission).replace('can_view_', 'view ');
      const editPermName = editPermission ? String(editPermission).replace('can_edit_', 'edit ') : 'edit';
      return requireEdit 
        ? `Requires ${viewPermName} and ${editPermName} permissions`
        : `Requires ${viewPermName} permission`;
    }
    return tooltip;
  };
  
  const finalTooltip = getTooltip();
  
  return (
    <Button
      onClick={onClick}
      variant={variant}
      size={size}
      disabled={isDisabled}
      className={`${className} ${!hasRequiredPermission() ? 'opacity-50 cursor-not-allowed' : ''}`}
      type={type}
      title={finalTooltip}
    >
      {children}
    </Button>
  );
}

// Convenience components for common CRUD operations
export function AddButton({ 
  viewPermission, 
  editPermission, 
  ...props 
}: Omit<PermissionButtonProps, 'viewPermission' | 'editPermission' | 'children'> & {
  viewPermission: keyof UserRestaurantAccess;
  editPermission?: keyof UserRestaurantAccess;
}) {
  return (
    <PermissionButton
      variant="default"
      viewPermission={viewPermission}
      editPermission={editPermission}
      requireEdit={true}
      {...props}
    >
      Add
    </PermissionButton>
  );
}

export function EditButton({ 
  viewPermission, 
  editPermission, 
  ...props 
}: Omit<PermissionButtonProps, 'viewPermission' | 'editPermission' | 'children'> & {
  viewPermission: keyof UserRestaurantAccess;
  editPermission?: keyof UserRestaurantAccess;
}) {
  return (
    <PermissionButton
      variant="outline"
      size="sm"
      viewPermission={viewPermission}
      editPermission={editPermission}
      requireEdit={true}
      {...props}
    >
      Edit
    </PermissionButton>
  );
}

export function DeleteButton({ 
  viewPermission, 
  editPermission, 
  ...props 
}: Omit<PermissionButtonProps, 'viewPermission' | 'editPermission' | 'children'> & {
  viewPermission: keyof UserRestaurantAccess;
  editPermission?: keyof UserRestaurantAccess;
}) {
  return (
    <PermissionButton
      variant="outline"
      size="sm"
      viewPermission={viewPermission}
      editPermission={editPermission}
      requireEdit={true}
      {...props}
    >
      Delete
    </PermissionButton>
  );
}

export function SaveButton({ 
  viewPermission, 
  editPermission, 
  ...props 
}: Omit<PermissionButtonProps, 'viewPermission' | 'editPermission' | 'children'> & {
  viewPermission: keyof UserRestaurantAccess;
  editPermission?: keyof UserRestaurantAccess;
}) {
  return (
    <PermissionButton
      variant="default"
      viewPermission={viewPermission}
      editPermission={editPermission}
      requireEdit={true}
      {...props}
    >
      Save
    </PermissionButton>
  );
}

export function ViewButton({ 
  viewPermission, 
  ...props 
}: Omit<PermissionButtonProps, 'viewPermission' | 'editPermission' | 'requireEdit' | 'children'> & {
  viewPermission: keyof UserRestaurantAccess;
}) {
  return (
    <PermissionButton
      variant="outline"
      size="sm"
      viewPermission={viewPermission}
      requireEdit={false}
      {...props}
    >
      View
    </PermissionButton>
  );
} 