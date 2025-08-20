import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ViewOnlyBannerProps {
  moduleName: string;
  className?: string;
}

export function ViewOnlyBanner({ moduleName, className = '' }: ViewOnlyBannerProps) {
  return (
    <div className={`bg-yellow-50 border border-yellow-200 rounded-md p-4 ${className}`}>
      <div className="flex items-center">
        <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
        <div>
          <h3 className="text-sm font-medium text-yellow-800">
            View-Only Access
          </h3>
          <p className="text-sm text-yellow-700 mt-1">
            You have view-only access to {moduleName}. Contact an administrator for edit permissions.
          </p>
        </div>
      </div>
    </div>
  );
} 