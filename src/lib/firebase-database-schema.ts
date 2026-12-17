// Firebase Database Schema for Aura Farming - Enhanced User Management
// This defines the structure for storing user data, weather-soil conditions, and farm information

export interface UserProfile {
  // Basic Authentication Info (linked to Firebase Auth)
  uid: string;
  email: string;

  // Essential User Information
  firstName: string;
  lastName: string;
  phoneNumber?: string;

  // Timestamps
  createdAt: any; // Firestore timestamp
  lastLogin: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

export interface AirQualityData {
  // Data from Ambee Data API only
  aqi: number; // Air Quality Index (0-500+)
  category: string; // e.g., "Good", "Moderate", "Unhealthy for Sensitive Groups"
  pollutant: string; // Primary pollutant (e.g., "PM2.5", "PM10", "OZONE")
  concentration: number; // Concentration of primary pollutant
  
  // Individual pollutants from API
  co: number; // Carbon Monoxide (ppm)
  no2: number; // Nitrogen Dioxide (ppb)
  ozone: number; // Ozone (ppb)
  pm10: number; // Particulate Matter 10 (μg/m³)
  pm25: number; // Particulate Matter 2.5 (μg/m³)
  so2: number; // Sulfur Dioxide (ppb)
  
  // Location from API
  location: {
    city: string;
    state: string;
    country: string;
    lat: number;
    lng: number;
    placeName: string;
    postalCode: string;
  };
  
  // Timestamps
  timestamp: any; // Firestore timestamp
  date: string; // YYYY-MM-DD format
  updatedAt: string; // ISO string from API
}

export interface WeatherData {
  // Data from OpenWeatherMap API only
  temperature: number; // in Celsius
  humidity: number; // percentage
  windSpeed: number; // km/h
  windDirection: string; // e.g., "N", "NE", "E", etc.
  pressure: number; // hPa
  visibility: number; // km
  rainfall: number; // mm
  condition: string; // e.g., "Sunny", "Cloudy", "Rainy"
  description: string; // detailed description
  
  // Location from API
  location: {
    name: string;
    country: string;
    lat: number;
    lon: number;
  };
  
  // Timestamps
  timestamp: any; // Firestore timestamp
  date: string; // YYYY-MM-DD format
}

export interface SoilData {
  // Basic soil properties
  moisture: number; // percentage
  temperature: number; // in Celsius
  ph: number; // pH level (0-14)
  
  // Chemical composition
  nitrogen: number; // N content (mg/kg)
  phosphorus: number; // P content (mg/kg)
  potassium: number; // K content (mg/kg)
  organicMatter: number; // percentage
  
  // Additional soil properties
  texture: string; // e.g., "Clay", "Sandy", "Loamy"
  conductivity: number; // EC (dS/m)
  
  // Fertilizer/manure history
  lastFertilizerAdded: string; // type of fertilizer
  lastFertilizerDate: any; // Firestore timestamp
  lastManureAdded: string; // type of manure
  lastManureDate: any; // Firestore timestamp
  
  // Timestamps
  timestamp: any; // Firestore timestamp
  date: string; // YYYY-MM-DD format
}

export interface WeatherSoilRecord {
  // Document ID will be the user ID
  uid: string; // user ID
  
  // Current weather and air quality data from APIs only
  currentWeather: WeatherData;
  currentAirQuality: AirQualityData;
  
  // Timestamps
  lastUpdated: any; // Firestore timestamp
  createdAt: any; // Firestore timestamp
}

export interface FarmLocation {
  // Administrative information
  state: string;
  district: string;
  village?: string;
  pincode?: string;
  
  // Land information
  landArea: number; // in acres
  landAreaUnit: string; // "acres", "hectares", etc.
  
  // Additional location details
  address?: string;
  landmark?: string;
}

export interface FarmData {
  // Document ID will be the user ID
  uid: string; // user ID
  
  // Farm location and details
  location: FarmLocation;
  
  // Farm characteristics
  soilType?: string; // e.g., "Clay", "Sandy", "Loamy"
  irrigationType?: string; // e.g., "Drip", "Sprinkler", "Flood"
  
  // Timestamps
  createdAt: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
}

export interface CropInfo {
  // Document ID will be auto-generated
  id: string; // auto-generated document ID
  uid: string; // user ID (farmer)
  
  // Basic crop information
  cropName: string;
  cropType: string; // e.g., "Grain", "Vegetable", "Fruit", "Pulse"
  
  // Timing information
  sowingTime: any; // Firestore timestamp
  harvestingTime: any; // Firestore timestamp (estimated)
  
  // Disease and health information
  diseaseType: string; // initially "none", can be updated if disease detected
  diseaseSeverity?: number; // 1-5 scale, optional
  
  // Market and financial information
  currentMarketPrice: number; // price per unit (kg/ton)
  marketPriceUnit: string; // "per kg", "per ton", etc.
  marketLocation: string; // nearby market location
  
  // Soil and environmental requirements
  requiredSoilType: string; // e.g., "Clay", "Sandy", "Loamy"
  waterRequirement: number; // liters per day or mm per day
  currentSoilMoisture?: number; // current soil moisture percentage
  irrigationRequired: boolean; // based on current soil moisture and crop needs
  
  // Treatment and care information
  fertilizerRequired: string; // type of fertilizer needed
  pesticideRequired?: string; // if disease detected
  treatmentSteps?: string[]; // steps to treat disease if present
  
  // Status and lifecycle
  status: 'growing' | 'harvested' | 'diseased'; // current status
  isActive: boolean; // true if crop is currently growing
  
  // Image URLs for different conditions
  imageUrls?: {
    [condition: string]: string;
  };
  
  // Timestamps
  createdAt: any; // Firestore timestamp
  updatedAt: any; // Firestore timestamp
  lastIrrigationDate?: any; // Firestore timestamp
  lastFertilizerDate?: any; // Firestore timestamp
}

export interface ImageRecord {
  // Document for dashboard imagery
  type: 'soil' | 'crop';
  name: string; // crop name or 'soil'
  variant: 'day' | 'night' | 'sunny' | 'cloudy' | 'rainy';
  // Image content as base64 (without data URI prefix)
  imageBase64: string;
  // Metadata
  createdAt: any; // Firestore timestamp
  createdBy?: string; // uid if available
}

// Database Collections Structure
export const COLLECTIONS = {
  USERS: 'users',
  WEATHER_SOIL: 'weather-soil',
  FARMS: 'farms',
  CROP_INFO: 'crop-info',
  IMAGES: 'images'
} as const;
