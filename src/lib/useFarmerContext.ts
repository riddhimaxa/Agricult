import { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { farmerContextManager, FarmerContext, FarmerInsights } from './farmer-context';

export const useFarmerContext = () => {
  const { user, isAuthenticated } = useAuth();
  const [context, setContext] = useState<FarmerContext | null>(null);
  const [insights, setInsights] = useState<FarmerInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize farmer context when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      initializeContext();
    } else {
      // Clear context when user logs out
      farmerContextManager.clearContext();
      setContext(null);
      setInsights(null);
    }
  }, [isAuthenticated, user]);

  // Subscribe to context updates
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const unsubscribe = farmerContextManager.subscribeToUpdates((updatedContext) => {
      setContext(updatedContext);
      setInsights(farmerContextManager.generateFarmerInsights());
    });

    return unsubscribe;
  }, [isAuthenticated, user]);

  const initializeContext = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      const farmerContext = await farmerContextManager.initializeFarmerContext(user);
      setContext(farmerContext);
      setInsights(farmerContextManager.generateFarmerInsights());
      
    } catch (err: any) {
      console.error('Error initializing farmer context:', err);
      setError(err.message || 'Failed to load farmer data');
    } finally {
      setLoading(false);
    }
  };

  const refreshContext = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      
      await initializeContext();
    } catch (err: any) {
      console.error('Error refreshing farmer context:', err);
      setError(err.message || 'Failed to refresh farmer data');
    } finally {
      setLoading(false);
    }
  };

  return {
    // Context data
    context,
    insights,
    
    // Loading states
    loading,
    error,
    
    // Actions
    refreshContext,
    
    // Helper functions
    isInitialized: !!context,
    isAuthenticated: isAuthenticated,
    
    // Quick access to user data
    user: context?.user,
  };
};
