import { WeatherData, AirQualityData, FarmData, FarmLocation } from './firebase-database-schema';
import { getFarmData, createFarmData, updateFarmData } from './farming-data';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export interface FarmSetupData {
  state: string;
  district: string;
  village?: string;
  landArea: number;
  landAreaUnit: string;
}

export const completeFarmSetup = async (userId: string, farmSetupData: FarmSetupData) => {
  try {
    console.log('🌾 Starting complete farm setup for user:', userId);
    
    // Step 1: Create farm data with location information (no coordinates needed)
    const farmLocation: FarmLocation = {
      state: farmSetupData.state,
      district: farmSetupData.district,
      village: farmSetupData.village,
      landArea: farmSetupData.landArea,
      landAreaUnit: farmSetupData.landAreaUnit
    };
    
    await createFarmData(userId, farmLocation);
    console.log('✅ Farm data created with location information');
    
    // Step 2: Fetch weather and air quality data using farm location
    const weatherData = await fetchWeatherData(farmLocation);
    const airQualityData = await fetchAirQualityData(farmLocation);
    
    // Step 3: Create weather-soil record with API data
    await createWeatherSoilRecord(userId, weatherData, airQualityData);
    console.log('✅ Weather-soil record created with API data');
    
    return {
      farmLocation,
      weatherData,
      airQualityData
    };
    
  } catch (error) {
    console.error('Error in complete farm setup:', error);
    throw error;
  }
};

export const updateWeatherOnLogin = async (userId: string) => {
  try {
    console.log('🔄 Updating weather data on login for user:', userId);
    
    // Step 1: Get farm data
    const farmData = await getFarmData(userId);
    
    if (!farmData || !farmData.location) {
      console.log('❌ No farm data found for user, cannot update weather');
      return null;
    }
    
    console.log('📍 Using farm location:', farmData.location);
    
    // Step 2: Fetch fresh weather and air quality data using location
    const weatherData = await fetchWeatherData(farmData.location);
    const airQualityData = await fetchAirQualityData(farmData.location);
    
    // Step 3: Update weather-soil record
    await updateWeatherSoilRecord(userId, weatherData, airQualityData);
    console.log('✅ Weather data updated on login');
    
    return {
      weatherData,
      airQualityData
    };
    
  } catch (error) {
    console.error('Error updating weather on login:', error);
    throw error;
  }
};

const fetchWeatherData = async (farmLocation: FarmLocation): Promise<WeatherData> => {
  try {
    // Build city name for weather API call
    const cityName = `${farmLocation.district},${farmLocation.state},IN`;
    const url = `/api/current-weather?city=${encodeURIComponent(cityName)}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    const raw = data.raw;
    
    const getWindDirection = (degrees: number): string => {
      const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
      const index = Math.round(degrees / 22.5) % 16;
      return directions[index];
    };
    
    return {
      temperature: raw.main.temp,
      humidity: raw.main.humidity,
      windSpeed: raw.wind.speed,
      windDirection: getWindDirection(raw.wind.deg),
      pressure: raw.main.pressure,
      visibility: raw.visibility / 1000,
      rainfall: raw.rain?.['1h'] || 0,
      condition: data.main,
      description: data.description,
      location: {
        name: raw.name,
        country: raw.sys.country,
        lat: raw.coord.lat,
        lon: raw.coord.lon
      },
      timestamp: serverTimestamp(),
      date: new Date().toISOString().split('T')[0]
    };
  } catch (error) {
    console.error('Error fetching weather data:', error);
    throw error;
  }
};

const fetchAirQualityData = async (farmLocation: FarmLocation): Promise<AirQualityData> => {
  try {
    // Use district name for air quality API call
    const url = `/api/air-quality?city=${encodeURIComponent(farmLocation.district)}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Air quality API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    const station = data.raw?.stations?.[0];
    
    if (!station) {
      throw new Error('No air quality data available for this location');
    }
    
    return {
      aqi: station.AQI,
      category: station.aqiInfo?.category || 'Unknown',
      pollutant: station.aqiInfo?.pollutant || 'Unknown',
      concentration: station.aqiInfo?.concentration || 0,
      co: station.CO,
      no2: station.NO2,
      ozone: station.OZONE,
      pm10: station.PM10,
      pm25: station.PM25,
      so2: station.SO2,
      location: {
        city: station.city,
        state: station.state,
        country: station.countryCode,
        lat: station.lat,
        lng: station.lng,
        placeName: station.placeName,
        postalCode: station.postalCode
      },
      timestamp: serverTimestamp(),
      date: new Date().toISOString().split('T')[0],
      updatedAt: station.updatedAt
    };
  } catch (error) {
    console.error('Error fetching air quality data:', error);
    throw error;
  }
};

const createWeatherSoilRecord = async (userId: string, weatherData: WeatherData, airQualityData: AirQualityData) => {
  try {
    console.log('📊 Creating weather-soil record for user:', userId);
    
    const record = {
      uid: userId,
      currentWeather: weatherData,
      currentAirQuality: airQualityData,
      lastUpdated: serverTimestamp(),
      createdAt: serverTimestamp()
    };
    
    await setDoc(doc(db, 'weather-soil', userId), record);
    console.log('✅ Weather-soil record created successfully');
  } catch (error) {
    console.error('Error creating weather-soil record:', error);
    throw error;
  }
};

const updateWeatherSoilRecord = async (userId: string, weatherData: WeatherData, airQualityData: AirQualityData) => {
  try {
    console.log('📊 Updating weather-soil record for user:', userId);
    
    const record = {
      currentWeather: weatherData,
      currentAirQuality: airQualityData,
      lastUpdated: serverTimestamp()
    };
    
    await setDoc(doc(db, 'weather-soil', userId), record, { merge: true });
    console.log('✅ Weather-soil record updated successfully');
  } catch (error) {
    console.error('Error updating weather-soil record:', error);
    throw error;
  }
};
