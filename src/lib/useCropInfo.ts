import { useState, useEffect, useCallback } from 'react';
import { useFirebaseAuth } from './useFirebaseAuth';
import {
  createCropInfo,
  getCropInfo,
  getUserActiveCrops,
  getUserAllCrops,
  updateCropInfo,
  deleteCropInfo,
  harvestCrop,
  markCropAsDiseased,
  updateCropMarketPrice,
  updateCropIrrigationStatus,
  addFertilizerToCrop,
  getCropsByType,
  getDiseasedCrops,
  CropInfo
} from './crop-data';

export const useCropInfo = () => {
  const { user } = useFirebaseAuth();
  const [activeCrops, setActiveCrops] = useState<CropInfo[]>([]);
  const [allCrops, setAllCrops] = useState<CropInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load user's active crops
  const loadActiveCrops = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      setError(null);
      const crops = await getUserActiveCrops(user.uid);
      setActiveCrops(crops);
    } catch (err) {
      console.error('Error loading active crops:', err);
      setError('Failed to load active crops');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  // Load all user's crops
  const loadAllCrops = useCallback(async () => {
    if (!user?.uid) return;
    
    try {
      setLoading(true);
      setError(null);
      const crops = await getUserAllCrops(user.uid);
      setAllCrops(crops);
    } catch (err) {
      console.error('Error loading all crops:', err);
      setError('Failed to load crops');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  // Create new crop
  const createNewCrop = useCallback(async (cropData: Omit<CropInfo, 'id' | 'uid' | 'createdAt' | 'updatedAt'>) => {
    if (!user?.uid) throw new Error('User not authenticated');
    
    try {
      setLoading(true);
      setError(null);
      const cropId = await createCropInfo(user.uid, cropData);
      await loadActiveCrops(); // Refresh the list
      return cropId;
    } catch (err) {
      console.error('Error creating crop:', err);
      setError('Failed to create crop');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user?.uid, loadActiveCrops]);

  // Update crop
  const updateCrop = useCallback(async (cropId: string, updates: Partial<CropInfo>) => {
    try {
      setLoading(true);
      setError(null);
      await updateCropInfo(cropId, updates);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error updating crop:', err);
      setError('Failed to update crop');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Delete crop
  const deleteCrop = useCallback(async (cropId: string) => {
    try {
      setLoading(true);
      setError(null);
      await deleteCropInfo(cropId);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error deleting crop:', err);
      setError('Failed to delete crop');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Harvest crop
  const harvestCropById = useCallback(async (cropId: string) => {
    try {
      setLoading(true);
      setError(null);
      await harvestCrop(cropId);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error harvesting crop:', err);
      setError('Failed to harvest crop');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Mark crop as diseased
  const markCropDiseased = useCallback(async (cropId: string, diseaseType: string, severity: number, treatmentSteps: string[]) => {
    try {
      setLoading(true);
      setError(null);
      await markCropAsDiseased(cropId, diseaseType, severity, treatmentSteps);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error marking crop as diseased:', err);
      setError('Failed to mark crop as diseased');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Update market price
  const updateMarketPrice = useCallback(async (cropId: string, newPrice: number, marketLocation: string) => {
    try {
      setLoading(true);
      setError(null);
      await updateCropMarketPrice(cropId, newPrice, marketLocation);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error updating market price:', err);
      setError('Failed to update market price');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Update irrigation status
  const updateIrrigationStatus = useCallback(async (cropId: string, irrigationRequired: boolean, currentSoilMoisture: number) => {
    try {
      setLoading(true);
      setError(null);
      await updateCropIrrigationStatus(cropId, irrigationRequired, currentSoilMoisture);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error updating irrigation status:', err);
      setError('Failed to update irrigation status');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Add fertilizer
  const addFertilizer = useCallback(async (cropId: string, fertilizerType: string) => {
    try {
      setLoading(true);
      setError(null);
      await addFertilizerToCrop(cropId, fertilizerType);
      await loadActiveCrops(); // Refresh the list
    } catch (err) {
      console.error('Error adding fertilizer:', err);
      setError('Failed to add fertilizer');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [loadActiveCrops]);

  // Get crops by type
  const getCropsByTypeForUser = useCallback(async (cropType: string) => {
    try {
      setLoading(true);
      setError(null);
      const crops = await getCropsByType(cropType);
      return crops;
    } catch (err) {
      console.error('Error getting crops by type:', err);
      setError('Failed to get crops by type');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Get diseased crops
  const getDiseasedCropsForUser = useCallback(async () => {
    if (!user?.uid) return [];
    
    try {
      setLoading(true);
      setError(null);
      const crops = await getDiseasedCrops(user.uid);
      return crops;
    } catch (err) {
      console.error('Error getting diseased crops:', err);
      setError('Failed to get diseased crops');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  // Load crops on mount and when user changes
  useEffect(() => {
    if (user?.uid) {
      loadActiveCrops();
      loadAllCrops();
    } else {
      setActiveCrops([]);
      setAllCrops([]);
    }
  }, [user?.uid, loadActiveCrops, loadAllCrops]);

  return {
    // State
    activeCrops,
    allCrops,
    loading,
    error,
    
    // Actions
    createNewCrop,
    updateCrop,
    deleteCrop,
    harvestCropById,
    markCropDiseased,
    updateMarketPrice,
    updateIrrigationStatus,
    addFertilizer,
    getCropsByTypeForUser,
    getDiseasedCropsForUser,
    
    // Refresh functions
    loadActiveCrops,
    loadAllCrops,
    
    // Utility
    clearError: () => setError(null)
  };
};
