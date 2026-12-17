'use client';

import React, { useState, useEffect } from 'react';
import { auth } from '../lib/firebase';

interface FirebaseProviderProps {
  children: React.ReactNode;
}

export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({ children }) => {
  const [isFirebaseLoaded, setIsFirebaseLoaded] = useState(false);

  useEffect(() => {
    // Check if Firebase is properly initialized
    if (typeof window !== 'undefined') {
      if (auth) {
        setIsFirebaseLoaded(true);
        console.log('Firebase Auth loaded successfully');
      } else {
        console.error('Firebase Auth failed to load');
        setIsFirebaseLoaded(false);
      }
    }
  }, []);

  if (!isFirebaseLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-black/70">Loading Firebase...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
