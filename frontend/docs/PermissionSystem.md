# Permission-Based CRUD System

This document explains how to implement permission-based access control in the time clock application, where users can view pages if they have view permissions, but CRUD buttons are automatically disabled if they don't have edit permissions.

## Overview

The system implements a hierarchical permission structure where:
- **View permissions** allow users to access pages and see data
- **Edit permissions** allow users to perform CRUD operations (Create, Read, Update, Delete)
- Edit permissions automatically require the corresponding view permission
- CRUD buttons are automatically disabled/grayed out when users lack edit permissions

## Permission Structure

### Available Permissions

The system includes the following permission pairs:

| Module | View Permission | Edit Permission |
|--------|----------------|-----------------|
| Users | `can_view_users` | `can_edit_users` |
| Labor | `can_view_labor` | `can_edit_labor` |
| Skills | `can_view_skills` | `can_edit_skills` |
| Termination Reasons | `can_view_termination_reasons` | `can_edit_termination_reasons` |
| Time Cards | `can_view_time_cards` | `can_edit_time_cards` |
| Employees | `can_view_employees` | `can_edit_employees` |
| Restaurants | `can_view_restaurants` | `can_edit_restaurants` |
| Restaurant Settings | `can_view_restaurant_settings` | `can_edit_restaurant_settings` |
| User Restaurant Settings | `can_view_user_restaurant_settings` | `can_edit_user_restaurant_settings` |
| Jobs | `can_view_jobs` | `can_edit_jobs` |
| Punch | `can_view_punch` | `can_edit_punch` |
| Payroll Reports | `can_view_payroll_reports` | `can_edit_payroll_reports` |
| General Settings | `can_view_general_settings` | `can_edit_general_settings` |
| Audit Logs | `can_view_audit_logs` | `can_edit_audit_logs` |

## Implementation

### 1. AuthContext Integration

The `AuthContext` provides permission checking functions:

```typescript
const { canView, canEdit, hasPermission } = useAuth();

// Check if user can view a specific module
const canViewUsers = canView('can_view_users');

// Check if user can edit a specific module
const canEditUsers = canEdit('can_edit_users');

// Check if user has both view and edit permissions
const hasUserPermissions = hasPermission('can_view_users', 'can_edit_users');
```

### 2. Permission-Based Components

Use the provided permission-based button components:

```typescript
import { 
  AddButton, 
  EditButton, 
  DeleteButton, 
  SaveButton, 
  ViewButton,
  PermissionButton 
} from '../ui/PermissionButton';

// Add button - requires both view and edit permissions
<AddButton
  viewPermission="can_view_users"
  editPermission="can_edit_users"
  onClick={handleAdd}
  disabledTooltip="You need edit permissions to add users"
/>

// Edit button - requires both view and edit permissions
<EditButton
  viewPermission="can_view_users"
  editPermission="can_edit_users"
  onClick={() => handleEdit(item)}
  disabledTooltip="You need edit permissions to edit users"
/>

// Delete button - requires both view and edit permissions
<DeleteButton
  viewPermission="can_view_users"
  editPermission="can_edit_users"
  onClick={() => handleDelete(item)}
  disabledTooltip="You need edit permissions to delete users"
/>

// View button - only requires view permission
<ViewButton
  viewPermission="can_view_users"
  onClick={() => handleView(item)}
/>
```

### 3. Page-Level Access Control

Implement page-level access control by checking view permissions:

```typescript
import { useAuth } from '../../context/AuthContext';

export default function UsersPage() {
  const { canView } = useAuth();

  // Check if user has view permission for users
  if (!canView('can_view_users')) {
    return (
      <div className="text-center py-8">
        <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
        <div className="text-gray-600">You don't have permission to view users.</div>
      </div>
    );
  }

  return (
    <div>
      {/* Page content */}
    </div>
  );
}
```

### 4. Form-Level Permission Control

For forms that require edit permissions:

```typescript
export function UserForm({ canEdit }: { canEdit: boolean }) {
  return (
    <form>
      {/* Form fields */}
      
      {/* Only show save button if user has edit permissions */}
      {canEdit && (
        <SaveButton
          viewPermission="can_view_users"
          editPermission="can_edit_users"
          onClick={handleSave}
        />
      )}
    </form>
  );
}
```

## Usage Examples

### Example 1: Users Table

```typescript
import { AddButton, EditButton, DeleteButton } from '../ui/PermissionButton';
import { useAuth } from '../../context/AuthContext';

export default function UsersTable() {
  const { canView } = useAuth();

  // Page-level access control
  if (!canView('can_view_users')) {
    return <AccessDenied message="You don't have permission to view users." />;
  }

  return (
    <div>
      <div className="flex justify-between">
        <h1>Users</h1>
        <AddButton
          viewPermission="can_view_users"
          editPermission="can_edit_users"
          onClick={handleAddUser}
        />
      </div>
      
      <table>
        {users.map(user => (
          <tr key={user.id}>
            <td>{user.name}</td>
            <td>
              <EditButton
                viewPermission="can_view_users"
                editPermission="can_edit_users"
                onClick={() => handleEdit(user)}
              />
              <DeleteButton
                viewPermission="can_view_users"
                editPermission="can_edit_users"
                onClick={() => handleDelete(user)}
              />
            </td>
          </tr>
        ))}
      </table>
    </div>
  );
}
```

### Example 2: Restaurant Settings Form

```typescript
import { SaveButton } from '../ui/PermissionButton';

export function RestaurantSettingsForm() {
  const { hasPermission } = useAuth();
  
  const canEditSettings = hasPermission('can_view_restaurant_settings', 'can_edit_restaurant_settings');

  return (
    <form>
      <input 
        type="text" 
        name="restaurant_name" 
        disabled={!canEditSettings}
      />
      
      <SaveButton
        viewPermission="can_view_restaurant_settings"
        editPermission="can_edit_restaurant_settings"
        onClick={handleSave}
        disabled={!canEditSettings}
      />
    </form>
  );
}
```

## Visual Feedback

The permission system provides clear visual feedback:

1. **Disabled Buttons**: Buttons are grayed out and show a tooltip explaining why they're disabled
2. **Access Denied Pages**: Users see a clear message when they don't have view permissions
3. **Disabled Form Fields**: Form inputs are disabled when users lack edit permissions
4. **Tooltips**: Hover over disabled buttons to see permission requirements

## Super Admin Override

Super admin users automatically have all permissions and bypass all permission checks:

```typescript
// Super admin users always return true for permission checks
if (user.is_super_admin) return true;
```

## Best Practices

1. **Always check view permissions at the page level** before rendering content
2. **Use the provided permission button components** instead of regular buttons
3. **Provide helpful tooltips** for disabled buttons
4. **Disable form inputs** when users lack edit permissions
5. **Show clear access denied messages** when users can't view pages
6. **Test with different permission combinations** to ensure proper behavior

## Migration Guide

To migrate existing components to use the permission system:

1. **Replace regular buttons** with permission-based buttons
2. **Add page-level access control** using `canView()`
3. **Update form components** to respect edit permissions
4. **Add tooltips** for better user experience
5. **Test thoroughly** with different user permission levels

## Troubleshooting

### Common Issues

1. **Buttons not disabling**: Ensure you're using the correct permission names
2. **Access denied on pages**: Check that the view permission is correctly set
3. **Super admin not working**: Verify the user's `is_super_admin` flag is set to true
4. **Tooltips not showing**: Make sure the `disabledTooltip` prop is provided

### Debugging

Use the browser console to check permissions:

```typescript
const { canView, canEdit, hasPermission } = useAuth();

console.log('Can view users:', canView('can_view_users'));
console.log('Can edit users:', canEdit('can_edit_users'));
console.log('Has user permissions:', hasPermission('can_view_users', 'can_edit_users'));
``` 