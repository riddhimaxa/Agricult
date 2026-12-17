import { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { getUserProfile } from './user-database';
import { UserProfile } from './firebase-database-schema';

export const useUserProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const userProfile = await getUserProfile(user.uid);
        setProfile(userProfile);
      } catch (err) {
        console.error('Error fetching user profile:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user?.uid]);

  return {
    profile,
    loading,
    error,
    firstName: profile?.firstName || '',
    lastName: profile?.lastName || '',
    fullName: profile ? `${profile.firstName} ${profile.lastName}`.trim() : '',
  };
};
