import React from 'react';
import { Card } from '../ui/Card';
import { ViewOnlyBanner } from '../ui/ViewOnlyBanner';
import { useAuth } from '../../context/AuthContext';

interface PermissionPageTemplateProps {
  moduleName: string;
  viewPermission: keyof import('../../context/AuthContext').UserRestaurantAccess;
  editPermission: keyof import('../../context/AuthContext').UserRestaurantAccess;
  children: React.ReactNode;
  title: string;
  description?: string;
}

export function PermissionPageTemplate({
  moduleName,
  viewPermission,
  editPermission,
  children,
  title,
  description
}: PermissionPageTemplateProps) {
  const { canView, hasViewOnlyAccess, hasFullAccess } = useAuth();

  // Check permissions
  const canViewModule = canView(viewPermission);
  const isViewOnly = hasViewOnlyAccess(viewPermission, editPermission);
  const hasFullModuleAccess = hasFullAccess(viewPermission, editPermission);

  // If no view permission, show access denied
  if (!canViewModule) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <div className="p-6">
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            <div className="text-center py-8">
              <div className="text-red-500 text-lg font-semibold mb-2">Access Denied</div>
              <div className="text-gray-600">You don't have permission to view {moduleName}.</div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <Card>
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          {description && (
            <p className="text-gray-600 mt-2">{description}</p>
          )}
          
          {/* Show view-only banner if user has view-only access */}
          {isViewOnly && (
            <ViewOnlyBanner moduleName={moduleName} className="mt-4 mb-6" />
          )}
          
          {/* Render children with edit permission context */}
          {React.cloneElement(children as React.ReactElement, { canEdit: hasFullModuleAccess })}
        </div>
      </Card>
    </div>
  );
} 