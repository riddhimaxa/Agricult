'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { getUserProfile, updateUserProfile } from '../lib/user-database';
import { UserProfile as UserProfileType } from '../lib/firebase-database-schema';

export const UserProfile: React.FC = () => {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState<UserProfileType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState<Partial<UserProfileType>>({});

  useEffect(() => {
    if (user?.uid) {
      loadUserProfile();
    }
  }, [user]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const data = await getUserProfile(user!.uid);
      setProfileData(data);
      setEditForm(data || {});
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user?.uid) return;
    
    try {
      setSaving(true);
      await updateUserProfile(user.uid, editForm);
      setProfileData(prev => ({ ...prev, ...editForm } as UserProfileType));
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditForm(profileData || {});
    setIsEditing(false);
  };

  if (!user) {
    return (
      <div className="card p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-accent/20 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-accent/20 rounded"></div>
            <div className="h-4 bg-accent/20 rounded w-5/6"></div>
            <div className="h-4 bg-accent/20 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-accent/20 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-accent/20 rounded"></div>
            <div className="h-4 bg-accent/20 rounded w-5/6"></div>
            <div className="h-4 bg-accent/20 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-primary">👤 User Profile</h3>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-sm text-primary hover:text-primary-light transition-colors"
          >
            Edit Profile
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-primary mb-1">
                First Name
              </label>
              <input
                type="text"
                value={editForm.firstName || ''}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-primary mb-1">
                Last Name
              </label>
              <input
                type="text"
                value={editForm.lastName || ''}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-primary mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={editForm.phoneNumber || ''}
              onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
              className="w-full px-3 py-2 border border-accent rounded-md focus-ring bg-background-light text-text"
              placeholder="+1 (555) 123-4567"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary px-4 py-2 rounded-md focus-ring disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-accent rounded-md hover:bg-accent/10 focus-ring text-text transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-text-muted">Name:</span>
            <span className="font-medium text-text">
              {profileData?.firstName} {profileData?.lastName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Email:</span>
            <span className="font-medium text-text">{profileData?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Phone:</span>
            <span className="font-medium text-text">{profileData?.phoneNumber || 'Not provided'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Account Created:</span>
            <span className="font-medium text-text">
              {profileData?.createdAt ? new Date(profileData.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Last Login:</span>
            <span className="font-medium text-text">
              {profileData?.lastLogin ? new Date(profileData.lastLogin.seconds * 1000).toLocaleDateString() : 'N/A'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
