import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getGlobalCurrentUserId } from "../../lib/useVoiceSession";
import { auth } from "../../lib/firebase";
import { getFarmData } from "../../lib/farming-data";
import { getWeatherSoilRecord } from "../../lib/farming-data";

// Helper function to get current user ID from context or auth
function getCurrentUserId(context?: any): string | null {
  if (context?.user?.id) return context.user.id;
  if (context?.session?.user?.id) return context.session.user.id;
  if (context?.metadata?.userId) return context.metadata.userId;
  if (context?.metadata?.user) return context.metadata.user;
  if (context?.id) return context.id;
  if (context?.user) return context.user;
  const globalUserId = getGlobalCurrentUserId();
  if (globalUserId) return globalUserId;
  if (auth.currentUser?.uid) return auth.currentUser.uid;
  return null;
}

export const cropRecommendationSearch = tool({
  name: "cropRecommendationSearch",
  description: "Search for the best crops to grow based on the user's farm location and current weather-soil conditions. This tool fetches the user's farm data and weather information from the database, then uses web search to find optimal crop recommendations for that specific location and conditions.",
  parameters: z.object({
    additionalContext: z.string().nullable().describe("Any additional context or specific requirements for crop selection"),
    season: z.string().nullable().describe("Specific season to consider (e.g., 'kharif', 'rabi', 'zaid')"),
    cropType: z.string().nullable().describe("Type of crop to focus on (e.g., 'grains', 'vegetables', 'fruits', 'pulses')"),
  }),
  execute: async ({ additionalContext, season, cropType }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) {
        return "Error: Not authenticated. Please log in to get personalized crop recommendations.";
      }

      console.log(`Performing crop recommendation search for user: ${userId}`);

      // Step 1: Fetch user's farm data
      console.log('Fetching farm data...');
      const farmData = await getFarmData(userId);
      if (!farmData?.location) {
        return "Error: Farm data not found. Please complete your farm setup first to get personalized crop recommendations.";
      }

      console.log('Farm data retrieved:', farmData);

      // Step 2: Fetch user's weather-soil data
      console.log('Fetching weather-soil data...');
      const weatherSoilData = await getWeatherSoilRecord(userId);
      if (!weatherSoilData) {
        console.log('No weather-soil data found, proceeding with farm data only');
      }

      console.log('Weather-soil data retrieved:', weatherSoilData);

      // Step 3: Prepare location information
      const locationInfo = {
        state: farmData.location.state,
        district: farmData.location.district,
        village: farmData.location.village,
        landArea: farmData.location.landArea,
        landAreaUnit: farmData.location.landAreaUnit,
        soilType: farmData.soilType,
        irrigationType: farmData.irrigationType
      };

      // Step 4: Build search query with all available information
      let userLocation = `${locationInfo.district}, ${locationInfo.state}, India`;
      let searchQuery = `best crops to grow in ${locationInfo.district}, ${locationInfo.state}, India`;
      
      if (locationInfo.village) {
        searchQuery += ` near ${locationInfo.village}`;
        userLocation = `${locationInfo.village}, ${locationInfo.district}, ${locationInfo.state}, India`;
      }
      
      // Add soil and irrigation context if available
      if (locationInfo.soilType) {
        searchQuery += ` for ${locationInfo.soilType} soil`;
      }
      
      if (locationInfo.irrigationType) {
        searchQuery += ` with ${locationInfo.irrigationType} irrigation`;
      }

      // Add current weather conditions if available
      if (weatherSoilData?.currentWeather) {
        const weather = weatherSoilData.currentWeather;
        searchQuery += ` with current temperature ${weather.temperature}°C, humidity ${weather.humidity}%, and ${weather.condition} weather`;
      }

      // Add air quality if available
      if (weatherSoilData?.currentAirQuality) {
        const airQuality = weatherSoilData.currentAirQuality;
        searchQuery += ` and air quality ${airQuality.category} (AQI: ${airQuality.aqi})`;
      }
      
      if (season) {
        searchQuery += ` during ${season} season`;
      }
      
      if (cropType) {
        searchQuery += ` focusing on ${cropType}`;
      }
      
      if (additionalContext) {
        searchQuery += `. Additional requirements: ${additionalContext}`;
      }

      console.log(`Searching for: ${searchQuery}`);

      // Step 5: Call the server-side API route for web search
      const response = await fetch('/api/websearch/crop-recommendation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          additionalContext: additionalContext || undefined,
          season: season || undefined,
          cropType: cropType || undefined,
          // Pass the fetched data to avoid server-side fetching issues
          farmData: locationInfo,
          weatherData: weatherSoilData ? {
            temperature: weatherSoilData.currentWeather?.temperature,
            humidity: weatherSoilData.currentWeather?.humidity,
            condition: weatherSoilData.currentWeather?.condition,
            description: weatherSoilData.currentWeather?.description,
            airQuality: weatherSoilData.currentAirQuality?.category,
            aqi: weatherSoilData.currentAirQuality?.aqi
          } : null
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return `Error: ${errorData.error || 'Failed to get crop recommendations'}`;
      }

      const data = await response.json();

      // Step 6: Format the response with comprehensive user data
      let result = `**🌾 Crop Recommendations for ${locationInfo.district}, ${locationInfo.state}**\n\n`;
      
      result += `**📍 Your Farm Details:**\n`;
      result += `- Location: ${locationInfo.district}, ${locationInfo.state}, India\n`;
      if (locationInfo.village) {
        result += `- Village: ${locationInfo.village}\n`;
      }
      result += `- Land Area: ${locationInfo.landArea} ${locationInfo.landAreaUnit}\n`;
      if (locationInfo.soilType) {
        result += `- Soil Type: ${locationInfo.soilType}\n`;
      }
      if (locationInfo.irrigationType) {
        result += `- Irrigation: ${locationInfo.irrigationType}\n`;
      }
      result += `\n`;

      if (weatherSoilData?.currentWeather) {
        const weather = weatherSoilData.currentWeather;
        result += `**🌤️ Current Weather Conditions:**\n`;
        result += `- Temperature: ${weather.temperature}°C\n`;
        result += `- Humidity: ${weather.humidity}%\n`;
        result += `- Weather: ${weather.condition} (${weather.description})\n`;
        
        if (weatherSoilData.currentAirQuality) {
          const airQuality = weatherSoilData.currentAirQuality;
          result += `- Air Quality: ${airQuality.category} (AQI: ${airQuality.aqi})\n`;
        }
        result += `\n`;
      }

      result += `**🔍 Web Search Results:**\n`;
      result += `${data.searchResults}\n\n`;
      result += `*Recommendations are based on your specific location and current weather conditions. Consider consulting local agricultural experts for final decisions.*`;

      return result;

    } catch (error) {
      console.error('Error in crop recommendation search:', error);
      return `Error performing crop recommendation search: ${error}`;
    }
  }
});
