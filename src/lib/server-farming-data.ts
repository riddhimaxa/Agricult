import { adminDb, verifyUserId } from './firebase-admin';
import { COLLECTIONS, FarmData, WeatherSoilRecord } from './firebase-database-schema';

// Server-side function to get farm data
export const getServerFarmData = async (userId: string): Promise<FarmData | null> => {
  try {
    if (!verifyUserId(userId)) {
      throw new Error('Invalid user ID');
    }

    console.log(`Getting farm data for user: ${userId}`);
    const farmDoc = await adminDb.collection(COLLECTIONS.FARMS).doc(userId).get();
    
    if (!farmDoc.exists) {
      console.log(`No farm data found for user: ${userId}`);
      return null;
    }

    const farmData = farmDoc.data() as FarmData;
    console.log(`Farm data retrieved for user: ${userId}`);
    return farmData;
  } catch (error) {
    console.error(`Error getting farm data for user ${userId}:`, error);
    throw error;
  }
};

// Server-side function to get weather-soil data
export const getServerWeatherSoilRecord = async (userId: string): Promise<WeatherSoilRecord | null> => {
  try {
    if (!verifyUserId(userId)) {
      throw new Error('Invalid user ID');
    }

    console.log(`Getting weather-soil data for user: ${userId}`);
    const weatherSoilDoc = await adminDb.collection(COLLECTIONS.WEATHER_SOIL).doc(userId).get();
    
    if (!weatherSoilDoc.exists) {
      console.log(`No weather-soil data found for user: ${userId}`);
      return null;
    }

    const weatherSoilData = weatherSoilDoc.data() as WeatherSoilRecord;
    console.log(`Weather-soil data retrieved for user: ${userId}`);
    return weatherSoilData;
  } catch (error) {
    console.error(`Error getting weather-soil data for user ${userId}:`, error);
    throw error;
  }
};
