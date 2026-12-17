"use client"

import { ProtectedRoute } from '../../components/ProtectedRoute';
import { UserProfile } from '../../components/UserProfile';

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <div className="h-screen bg-gradient-dark p-4 md:p-8 animate-fade-in overflow-hidden">
        <div className="h-full max-w-4xl mx-auto flex flex-col">
          <header className="text-center mb-6 animate-slide-up flex-shrink-0">
            <h1 className="text-2xl md:text-3xl font-semibold text-primary">User Profile</h1>
            <p className="text-text-muted text-sm">Manage your account and preferences</p>
          </header>

          <div className="flex-1 overflow-y-auto">
            <div className="card p-6">
              <UserProfile />
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
