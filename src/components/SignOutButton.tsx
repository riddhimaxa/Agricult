'use client';

import React, { useState } from 'react';
import { useAuth } from './AuthProvider';

interface SignOutButtonProps {
  className?: string;
  children?: React.ReactNode;
}

export const SignOutButton: React.FC<SignOutButtonProps> = ({ 
  className = '', 
  children 
}) => {
  const { signOut, loading } = useAuth();
  const [isConfirming, setIsConfirming] = useState(false);

  const handleSignOut = async () => {
    if (!isConfirming) {
      setIsConfirming(true);
      return;
    }

    try {
      await signOut();
      setIsConfirming(false);
    } catch (error) {
      console.error('Sign out error:', error);
      setIsConfirming(false);
    }
  };

  const handleCancel = () => {
    setIsConfirming(false);
  };

  return (
    <div className="relative">
      {!isConfirming ? (
        <button
          onClick={handleSignOut}
          disabled={loading}
          className={`px-3 py-1.5 text-sm font-medium text-text-muted hover:text-white border border-accent/30 hover:border-accent/50 rounded-lg transition-all duration-200 hover:bg-background-light/30 ${className}`}
        >
          {children || 'Sign Out'}
        </button>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={handleSignOut}
            disabled={loading}
            className="px-3 py-1.5 text-sm font-medium text-red-300 hover:text-white border border-red-500/30 hover:border-red-500/50 rounded-lg transition-all duration-200 hover:bg-red-900/20"
          >
            {loading ? 'Signing out...' : 'Confirm Sign Out'}
          </button>
          <button
            onClick={handleCancel}
            className="px-3 py-1.5 text-sm font-medium text-text-muted hover:text-white border border-accent/30 hover:border-accent/50 rounded-lg transition-all duration-200 hover:bg-background-light/30"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};
