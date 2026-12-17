import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { COLLECTIONS, CropInfo } from './firebase-database-schema';
import { useAuth } from '../components/AuthProvider';

export const useCropUpdates = () => {
  const { user } = useAuth();
  const [crops, setCrops] = useState<CropInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('useCropUpdates - User:', user?.uid, 'Authenticated:', !!user);
    
    if (!user?.uid) {
      console.log('useCropUpdates - No user ID, clearing crops');
      setCrops([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    console.log('useCropUpdates - Setting up listener for user:', user.uid);

    // Create a real-time listener for user's active crops
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const q = query(
      cropsRef,
      where('uid', '==', user.uid),
      where('isActive', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        console.log('useCropUpdates - Query snapshot received, size:', querySnapshot.size);
        const cropsData: CropInfo[] = [];
        querySnapshot.forEach((doc) => {
          cropsData.push({ id: doc.id, ...doc.data() } as CropInfo);
        });
        
        // Sort client-side by createdAt desc to avoid composite index requirement
        cropsData.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
          const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
          return bTime - aTime;
        });
        
        console.log('useCropUpdates - Setting crops:', cropsData.length);
        setCrops(cropsData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('useCropUpdates - Error listening to crop updates:', err);
        
        // Provide more specific error messages
        let errorMessage = 'Failed to load crops';
        if (err.code === 'permission-denied') {
          errorMessage = 'Permission denied. Please check your authentication.';
        } else if (err.code === 'unavailable') {
          errorMessage = 'Network error. Please check your connection.';
        } else if (err.code === 'unauthenticated') {
          errorMessage = 'Please log in to view your crops.';
        } else {
          errorMessage = `Failed to load crops: ${err.message}`;
        }
        
        setError(errorMessage);
        setLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => {
      console.log('useCropUpdates - Cleaning up listener');
      unsubscribe();
    };
  }, [user?.uid]);

  return { crops, loading, error };
};
