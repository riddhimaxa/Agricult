import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  collection,
  query,
  where
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  CropInfo,
  COLLECTIONS 
} from './firebase-database-schema';

// ==================== CROP INFO MANAGEMENT ====================

export const createCropInfo = async (userId: string, cropData: Omit<CropInfo, 'id' | 'uid' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  try {
    console.log('Creating crop info for user:', userId);
    
    const cropInfo: Omit<CropInfo, 'id'> = {
      uid: userId,
      ...cropData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const docRef = await addDoc(collection(db, COLLECTIONS.CROP_INFO), cropInfo);
    console.log('Crop info created successfully with ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error creating crop info:', error);
    throw error;
  }
};

export const getCropInfo = async (cropId: string): Promise<CropInfo | null> => {
  try {
    console.log('Getting crop info for ID:', cropId);
    const cropDoc = await getDoc(doc(db, COLLECTIONS.CROP_INFO, cropId));
    const exists = cropDoc.exists();
    console.log('Crop info exists:', exists);
    return exists ? { id: cropDoc.id, ...cropDoc.data() } as CropInfo : null;
  } catch (error) {
    console.error('Error getting crop info:', error);
    throw error;
  }
};

function toMillis(value: any): number {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (value.seconds) return value.seconds * 1000 + (value.nanoseconds ? Math.floor(value.nanoseconds / 1e6) : 0);
  const date = new Date(value);
  return isNaN(date.getTime()) ? 0 : date.getTime();
}

export const getUserActiveCrops = async (userId: string): Promise<CropInfo[]> => {
  try {
    console.log('Getting active crops for user:', userId);
    
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const q = query(
      cropsRef,
      where('uid', '==', userId),
      where('isActive', '==', true)
    );
    
    const querySnapshot = await getDocs(q);
    const crops: CropInfo[] = [];
    
    querySnapshot.forEach(docSnap => {
      crops.push({ id: docSnap.id, ...docSnap.data() } as CropInfo);
    });

    // Sort client-side by createdAt desc to avoid composite index requirement
    crops.sort((a: any, b: any) => toMillis(b.createdAt) - toMillis(a.createdAt));
    
    console.log(`Found ${crops.length} active crops for user:`, userId);
    return crops;
  } catch (error) {
    console.error('Error getting user active crops:', error);
    throw error;
  }
};

export const getUserAllCrops = async (userId: string): Promise<CropInfo[]> => {
  try {
    console.log('Getting all crops for user:', userId);
    
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const q = query(
      cropsRef,
      where('uid', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const crops: CropInfo[] = [];
    
    querySnapshot.forEach(docSnap => {
      crops.push({ id: docSnap.id, ...docSnap.data() } as CropInfo);
    });

    // Sort client-side by createdAt desc
    crops.sort((a: any, b: any) => toMillis(b.createdAt) - toMillis(a.createdAt));
    
    console.log(`Found ${crops.length} total crops for user:`, userId);
    return crops;
  } catch (error) {
    console.error('Error getting user all crops:', error);
    throw error;
  }
};

export const updateCropInfo = async (cropId: string, updates: Partial<CropInfo>): Promise<void> => {
  try {
    console.log('Updating crop info for ID:', cropId);
    await updateDoc(doc(db, COLLECTIONS.CROP_INFO, cropId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
    console.log('Crop info updated successfully for ID:', cropId);
  } catch (error) {
    console.error('Error updating crop info:', error);
    throw error;
  }
};

export const deleteCropInfo = async (cropId: string): Promise<void> => {
  try {
    console.log('Deleting crop info for ID:', cropId);
    await deleteDoc(doc(db, COLLECTIONS.CROP_INFO, cropId));
    console.log('Crop info deleted successfully for ID:', cropId);
  } catch (error) {
    console.error('Error deleting crop info:', error);
    throw error;
  }
};

export const harvestCrop = async (cropId: string): Promise<void> => {
  try {
    console.log('Harvesting crop for ID:', cropId);
    await updateCropInfo(cropId, {
      status: 'harvested',
      isActive: false,
      updatedAt: serverTimestamp()
    });
    console.log('Crop harvested successfully for ID:', cropId);
  } catch (error) {
    console.error('Error harvesting crop:', error);
    throw error;
  }
};

export const markCropAsDiseased = async (cropId: string, diseaseType: string, severity: number, treatmentSteps: string[]): Promise<void> => {
  try {
    console.log('Marking crop as diseased for ID:', cropId);
    await updateCropInfo(cropId, {
      status: 'diseased',
      diseaseType,
      diseaseSeverity: severity,
      treatmentSteps,
      updatedAt: serverTimestamp()
    });
    console.log('Crop marked as diseased successfully for ID:', cropId);
  } catch (error) {
    console.error('Error marking crop as diseased:', error);
    throw error;
  }
};

export const updateCropMarketPrice = async (cropId: string, newPrice: number, marketLocation: string): Promise<void> => {
  try {
    console.log('Updating market price for crop ID:', cropId);
    await updateCropInfo(cropId, {
      currentMarketPrice: newPrice,
      marketLocation,
      updatedAt: serverTimestamp()
    });
    console.log('Market price updated successfully for crop ID:', cropId);
  } catch (error) {
    console.error('Error updating market price:', error);
    throw error;
  }
};

export const updateCropIrrigationStatus = async (cropId: string, irrigationRequired: boolean, currentSoilMoisture: number): Promise<void> => {
  try {
    console.log('Updating irrigation status for crop ID:', cropId);
    const updates: Partial<CropInfo> = {
      irrigationRequired,
      currentSoilMoisture,
      updatedAt: serverTimestamp()
    };
    
    if (irrigationRequired) {
      updates.lastIrrigationDate = serverTimestamp();
    }
    
    await updateCropInfo(cropId, updates);
    console.log('Irrigation status updated successfully for crop ID:', cropId);
  } catch (error) {
    console.error('Error updating irrigation status:', error);
    throw error;
  }
};

export const addFertilizerToCrop = async (cropId: string, fertilizerType: string): Promise<void> => {
  try {
    console.log('Adding fertilizer to crop ID:', cropId);
    await updateCropInfo(cropId, {
      fertilizerRequired: fertilizerType,
      lastFertilizerDate: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    console.log('Fertilizer added successfully to crop ID:', cropId);
  } catch (error) {
    console.error('Error adding fertilizer to crop:', error);
    throw error;
  }
};

// ==================== UTILITY FUNCTIONS ====================

export const convertTimestampToDate = (timestamp: any): Date => {
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  return new Date(timestamp);
};

export const convertDateToTimestamp = (date: Date): Timestamp => {
  return Timestamp.fromDate(date);
};

export const getAllCropInfo = async (): Promise<CropInfo[]> => {
  try {
    console.log('Getting all crop info from Firestore');
    
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const querySnapshot = await getDocs(cropsRef);
    
    const crops: CropInfo[] = [];
    querySnapshot.forEach(docSnap => {
      crops.push({ id: docSnap.id, ...docSnap.data() } as CropInfo);
    });
    
    console.log(`Found ${crops.length} crop records in Firestore`);
    return crops;
  } catch (error) {
    console.error('Error getting all crop info:', error);
    throw error;
  }
};

export const getCropsByType = async (cropType: string): Promise<CropInfo[]> => {
  try {
    console.log('Getting crops by type:', cropType);
    
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const q = query(
      cropsRef,
      where('cropType', '==', cropType),
      where('isActive', '==', true)
    );
    
    const querySnapshot = await getDocs(q);
    const crops: CropInfo[] = [];
    
    querySnapshot.forEach(docSnap => {
      crops.push({ id: docSnap.id, ...docSnap.data() } as CropInfo);
    });
    
    console.log(`Found ${crops.length} active crops of type:`, cropType);
    return crops;
  } catch (error) {
    console.error('Error getting crops by type:', error);
    throw error;
  }
};

export const getDiseasedCrops = async (userId?: string): Promise<CropInfo[]> => {
  try {
    console.log('Getting diseased crops');
    
    const cropsRef = collection(db, COLLECTIONS.CROP_INFO);
    const q = userId
      ? query(cropsRef, where('uid', '==', userId), where('status', '==', 'diseased'))
      : query(cropsRef, where('status', '==', 'diseased'));
    
    const querySnapshot = await getDocs(q);
    const crops: CropInfo[] = [];
    
    querySnapshot.forEach(docSnap => {
      crops.push({ id: docSnap.id, ...docSnap.data() } as CropInfo);
    });
    
    console.log(`Found ${crops.length} diseased crops`);
    return crops;
  } catch (error) {
    console.error('Error getting diseased crops:', error);
    throw error;
  }
};

// Re-export CropInfo type for use in other modules
export type { CropInfo };
