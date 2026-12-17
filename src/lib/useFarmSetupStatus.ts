import { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { getFarmData, getWeatherSoilRecord } from './farming-data';

export interface FarmSetupStatus {
  isComplete: boolean;
  missingFields: string[];
  isLoading: boolean;
  error: string | null;
}

export const useFarmSetupStatus = (): FarmSetupStatus => {
  const { user, isAuthenticated } = useAuth();
  const [status, setStatus] = useState<FarmSetupStatus>({
    isComplete: false,
    missingFields: [],
    isLoading: true,
    error: null
  });

  useEffect(() => {
    if (!isAuthenticated || !user?.uid) {
      setStatus({
        isComplete: false,
        missingFields: [],
        isLoading: false,
        error: null
      });
      return;
    }

    const checkFarmSetupStatus = async () => {
      try {
        setStatus(prev => ({ ...prev, isLoading: true, error: null }));

        // Get farm data
        const farmData = await getFarmData(user.uid);
        const weatherSoilData = await getWeatherSoilRecord(user.uid);

        const missingFields: string[] = [];

        // Check required farm fields
        if (!farmData?.location?.state) {
          missingFields.push('State');
        }
        if (!farmData?.location?.district) {
          missingFields.push('District');
        }
        if (!farmData?.location?.landArea || farmData.location.landArea <= 0) {
          missingFields.push('Land Area');
        }

        // Check if weather-soil data exists (this will be created during farm setup)
        if (!weatherSoilData) {
          missingFields.push('Weather-Soil Data');
        }

        const isComplete = missingFields.length === 0;

        setStatus({
          isComplete,
          missingFields,
          isLoading: false,
          error: null
        });

      } catch (error) {
        console.error('Error checking farm setup status:', error);
        setStatus({
          isComplete: false,
          missingFields: ['Farm Setup Check Failed'],
          isLoading: false,
          error: 'Failed to check farm setup status'
        });
      }
    };

    checkFarmSetupStatus();
  }, [user?.uid, isAuthenticated]);

  return status;
};
