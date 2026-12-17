import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";
import { CropRecommendationParams } from "../../../types/tools";
import { getGlobalCurrentUserId } from "../../../lib/useVoiceSession";
import { getFarmData } from "../../../lib/farming-data";
import { getWeatherSoilRecord } from "../../../lib/farming-data";

// Soil API for real-time soil analysis
const AMBEE_API_KEY = process.env.NEXT_PUBLIC_AMBEE_API_KEY || '1c2eae4e6f04312d3d86a3f6ee36cee499e6f86c3f102bf54fe67c83f607ed9c';
const AMBEE_SOIL_URL = 'https://api.ambeedata.com/soil/latest';

// OpenWeatherMap for climate data (already used in weather tool)
const WEATHER_API_KEY = process.env.NEXT_PUBLIC_WEATHER_API_KEY || 'e25f74d0c5592107d0fc7f6427039093';
const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5';

// Agricultural ML API for crop recommendations
const CROP_API_KEY = process.env.CROP_RECOMMENDATION_API_KEY;
const CROP_API_URL = 'https://api.agromonitoring.com/agro/1.0';

// Remove all hardcoded crop data - using APIs only


async function getCropRecommendationWithAPI(
  soilType: string,
  climate: string, 
  season: string,
  location?: { lat: number; lon: number }
): Promise<{
  crops: string[];
  soilData?: any;
  climateData?: any;
  source: string;
}> {
  let soilData = null;
  let climateData = null;

  // Get real soil data if location provided
  if (location && AMBEE_API_KEY) {
    try {
      const soilResponse = await fetch(
        `/api/air-quality?lat=${location.lat}&lon=${location.lon}`
      );
      if (soilResponse.ok) {
        const data = await soilResponse.json();
        soilData = data.raw;
      }
    } catch (error) {
      console.warn('Soil API failed:', error);
    }
  }

  // Get climate data if location provided
  if (location && WEATHER_API_KEY) {
    try {
      const weatherResponse = await fetch(
        `/api/current-weather?lat=${location.lat}&lon=${location.lon}`
      );
      if (weatherResponse.ok) {
        const data = await weatherResponse.json();
        climateData = data.raw;
      }
    } catch (error) {
      console.warn('Weather API failed:', error);
    }
  }

  // Try crop recommendation API
  if (CROP_API_KEY && location) {
    try {
      const cropResponse = await fetch(
        `${CROP_API_URL}/crop_calendar?lat=${location.lat}&lon=${location.lon}&appid=${CROP_API_KEY}`
      );
      if (cropResponse.ok) {
        const cropData = await cropResponse.json();
        return {
          crops: cropData.crops || ['Unable to determine from API'],
          soilData,
          climateData,
          source: 'AgroMonitoring API'
        };
      }
    } catch (error) {
      console.warn('Crop API failed:', error);
    }
  }

  // If APIs fail, return error message
  return {
    crops: ['API Service Unavailable'],
    soilData,
    climateData,
    source: 'No API Available'
  };
}

export const getCropRecommendation = tool({
  name: "getCropRecommendation",
  description: "Get personalized crop recommendations based on the user's farm location, soil type, climate, and season. Automatically fetches farm data and current weather conditions for location-specific recommendations. Provides immediate feedback during the analysis process.",
  strict: true,
  parameters: z.object({
    soilType: z.string().min(1),
    climate: z.string().min(1),
    season: z.string().min(1),
  }),
  execute: async ({ soilType, climate, season }: CropRecommendationParams, context?: any) => {
    // First, fetch the user's farm data to get location-specific information
    const userId = getGlobalCurrentUserId();
    if (!userId) {
      return "Error: User not authenticated. Please sign in to get personalized crop recommendations.";
    }

    // Provide immediate feedback that we're working on the request
    console.log("Starting crop recommendation process...");

    let farmData = null;
    let weatherData = null;
    let locationInfo = "";

    try {
      // Fetch farm data first
      farmData = await getFarmData(userId);
      if (!farmData || !farmData.location) {
        return "Error: Farm setup not complete. Please complete your farm setup first to get location-specific crop recommendations.";
      }

      // Fetch current weather data for the farm location
      try {
        weatherData = await getWeatherSoilRecord(userId);
      } catch (weatherError) {
        console.warn('Could not fetch weather data:', weatherError);
      }

      // Build location info
      locationInfo = `${farmData.location.district}, ${farmData.location.state}, India`;
      if (farmData.location.village) {
        locationInfo = `${farmData.location.village}, ${locationInfo}`;
      }

      console.log(`Fetching crop recommendations for: ${locationInfo}`);
      console.log('Farm data:', farmData.location);
      if (weatherData) {
        console.log('Weather data:', weatherData);
      }

      // Add a note about the process
      console.log("Analyzing farm conditions and current weather for personalized recommendations...");

    } catch (error) {
      console.error('Error fetching farm data:', error);
      return "Error: Could not fetch your farm details. Please ensure your farm setup is complete.";
    }

    // Use the farm location for API calls - since we don't have exact coordinates,
    // we'll use the location info for better recommendations
    const location = undefined; // No exact coordinates available

    const result = await getCropRecommendationWithAPI(soilType, climate, season, location);
    
    if (result.source === 'No API Available') {
      return `**Crop Recommendation Service Unavailable**\n\n` +
             `Unable to provide crop recommendations for ${soilType} soil in ${climate} climate during ${season} season.\n\n` +
             `**Required API Keys:**\n` +
             `- AMBEE_API_KEY for soil analysis\n` +
             `- WEATHER_API_KEY for climate data\n` +
             `- CROP_RECOMMENDATION_API_KEY for ML-based recommendations\n\n` +
             `Please configure these API keys or consult your local agricultural extension officer.`;
    }
    
    let response = `**Crop Recommendations for ${locationInfo}**\n\n`;
    response += `**Farm Location:**\n`;
    response += `- District: ${farmData.location.district}\n`;
    response += `- State: ${farmData.location.state}\n`;
    if (farmData.location.village) {
      response += `- Village: ${farmData.location.village}\n`;
    }
    response += `- Land Area: ${farmData.location.landArea} ${farmData.location.landAreaUnit}\n`;
    if (farmData.soilType) {
      response += `- Soil Type: ${farmData.soilType}\n`;
    }
    if (farmData.irrigationType) {
      response += `- Irrigation: ${farmData.irrigationType}\n`;
    }
    response += `\n**Input Parameters:**\n`;
    response += `- Soil Type: ${soilType}\n`;
    response += `- Climate: ${climate}\n`;
    response += `- Season: ${season}\n\n`;
    
    // Add current weather conditions if available
    if (weatherData) {
      response += `**Current Weather Conditions:**\n`;
      if (weatherData.currentWeather?.temperature) {
        response += `- Temperature: ${weatherData.currentWeather.temperature}°C\n`;
      }
      if (weatherData.currentWeather?.humidity) {
        response += `- Humidity: ${weatherData.currentWeather.humidity}%\n`;
      }
      if (weatherData.currentWeather?.condition) {
        response += `- Weather: ${weatherData.currentWeather.condition}\n`;
      }
      if (weatherData.currentAirQuality?.category) {
        response += `- Air Quality: ${weatherData.currentAirQuality.category} (AQI: ${weatherData.currentAirQuality.aqi})\n`;
      }
      response += `\n`;
    }
    
    if (result.crops.length > 0 && result.crops[0] !== 'API Service Unavailable') {
      response += `**Recommended Crops:** ${result.crops.join(', ')}\n\n`;
    }
    
    if (result.soilData) {
      response += `**Real-time Soil Data:**\n`;
      response += `- pH: ${result.soilData.ph || 'N/A'}\n`;
      response += `- Moisture: ${result.soilData.moisture || 'N/A'}%\n`;
      response += `- Temperature: ${result.soilData.temperature || 'N/A'}°C\n\n`;
    }
    
    if (result.climateData) {
      response += `**Current Climate Data:**\n`;
      response += `- Temperature: ${result.climateData.main?.temp || 'N/A'}°C\n`;
      response += `- Humidity: ${result.climateData.main?.humidity || 'N/A'}%\n`;
      response += `- Weather: ${result.climateData.weather?.[0]?.description || 'N/A'}\n\n`;
    }
    
    response += `**Data Source:** ${result.source}\n\n`;
    response += `Note: For location-specific recommendations, please provide GPS coordinates.`;
    
    return response;
  }
});
