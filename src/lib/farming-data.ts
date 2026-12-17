import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  WeatherSoilRecord, 
  FarmData, 
  WeatherData, 
  SoilData, 
  AirQualityData,
  FarmLocation,
  COLLECTIONS 
} from './firebase-database-schema';

// ==================== WEATHER-SOIL DATA MANAGEMENT ====================

export const createWeatherSoilRecord = async (userId: string, weatherData: WeatherData, airQualityData: AirQualityData) => {
  try {
    console.log('Creating weather-soil record for user:', userId);
    
    const record: WeatherSoilRecord = {
      uid: userId,
      currentWeather: weatherData,
      currentAirQuality: airQualityData,
      lastUpdated: serverTimestamp(),
      createdAt: serverTimestamp()
    };

    await setDoc(doc(db, COLLECTIONS.WEATHER_SOIL, userId), record);
    console.log('Weather-soil record created successfully for:', userId);
    return record;
  } catch (error) {
    console.error('Error creating weather-soil record:', error);
    throw error;
  }
};

export const getWeatherSoilRecord = async (userId: string): Promise<WeatherSoilRecord | null> => {
  try {
    console.log('Getting weather-soil record for user:', userId);
    const recordDoc = await getDoc(doc(db, COLLECTIONS.WEATHER_SOIL, userId));
    const exists = recordDoc.exists();
    console.log('Weather-soil record exists:', exists);
    return exists ? recordDoc.data() as WeatherSoilRecord : null;
  } catch (error) {
    console.error('Error getting weather-soil record:', error);
    throw error;
  }
};

export const updateWeatherSoilData = async (userId: string, weatherData: WeatherData, airQualityData: AirQualityData) => {
  try {
    console.log('Updating weather-soil data for user:', userId);
    
    const existingRecord = await getWeatherSoilRecord(userId);
    
    if (existingRecord) {
      // Update existing record
      await updateDoc(doc(db, COLLECTIONS.WEATHER_SOIL, userId), {
        currentWeather: weatherData,
        currentAirQuality: airQualityData,
        lastUpdated: serverTimestamp()
      });
      console.log('Weather-soil data updated successfully for:', userId);
    } else {
      // Create new record
      await createWeatherSoilRecord(userId, weatherData, airQualityData);
    }
  } catch (error) {
    console.error('Error updating weather-soil data:', error);
    throw error;
  }
};

export const ensureWeatherSoilRecordExists = async (userId: string) => {
  try {
    console.log('Ensuring weather-soil record exists for user:', userId);
    
    const recordExists = await getWeatherSoilRecord(userId);
    
    if (!recordExists) {
      throw new Error('Weather-soil record does not exist. User must complete farm setup first.');
    }
  } catch (error) {
    console.error('Error ensuring weather-soil record exists:', error);
    throw error;
  }
};



// ==================== FARM DATA MANAGEMENT ====================

export const createFarmData = async (userId: string, location: FarmLocation, additionalData?: Partial<FarmData>) => {
  try {
    console.log('Creating farm data for user:', userId);
    
    const farmData: FarmData = {
      uid: userId,
      location,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    // Only add optional fields if they are defined
    if (additionalData?.soilType) {
      farmData.soilType = additionalData.soilType;
    }
    if (additionalData?.irrigationType) {
      farmData.irrigationType = additionalData.irrigationType;
    }

    await setDoc(doc(db, COLLECTIONS.FARMS, userId), farmData);
    console.log('Farm data created successfully for:', userId);
    return farmData;
  } catch (error) {
    console.error('Error creating farm data:', error);
    throw error;
  }
};

export const getFarmData = async (userId: string): Promise<FarmData | null> => {
  try {
    console.log('Getting farm data for user:', userId);
    const farmDoc = await getDoc(doc(db, COLLECTIONS.FARMS, userId));
    const exists = farmDoc.exists();
    console.log('Farm data exists:', exists);
    return exists ? farmDoc.data() as FarmData : null;
  } catch (error) {
    console.error('Error getting farm data:', error);
    throw error;
  }
};

export const updateFarmData = async (userId: string, updates: Partial<FarmData>) => {
  try {
    console.log('Updating farm data for user:', userId);
    await updateDoc(doc(db, COLLECTIONS.FARMS, userId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
    console.log('Farm data updated successfully for:', userId);
  } catch (error) {
    console.error('Error updating farm data:', error);
    throw error;
  }
};

export const ensureFarmDataExists = async (userId: string) => {
  try {
    console.log('Ensuring farm data exists for user:', userId);
    
    const farmExists = await getFarmData(userId);
    
    if (!farmExists) {
      throw new Error('Farm data does not exist. User must complete farm setup first.');
    }
  } catch (error) {
    console.error('Error ensuring farm data exists:', error);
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

export const getAllWeatherSoilRecords = async (): Promise<WeatherSoilRecord[]> => {
  try {
    console.log('Getting all weather-soil records from Firestore');
    
    const recordsRef = collection(db, COLLECTIONS.WEATHER_SOIL);
    const querySnapshot = await getDocs(recordsRef);
    
    const records: WeatherSoilRecord[] = [];
    querySnapshot.forEach(doc => {
      records.push(doc.data() as WeatherSoilRecord);
    });
    
    console.log(`Found ${records.length} weather-soil records in Firestore`);
    return records;
  } catch (error) {
    console.error('Error getting all weather-soil records:', error);
    throw error;
  }
};

export const getAllFarmData = async (): Promise<FarmData[]> => {
  try {
    console.log('Getting all farm data from Firestore');
    
    const farmsRef = collection(db, COLLECTIONS.FARMS);
    const querySnapshot = await getDocs(farmsRef);
    
    const farms: FarmData[] = [];
    querySnapshot.forEach(doc => {
      farms.push(doc.data() as FarmData);
    });
    
    console.log(`Found ${farms.length} farm records in Firestore`);
    return farms;
  } catch (error) {
    console.error('Error getting all farm data:', error);
    throw error;
  }
};
