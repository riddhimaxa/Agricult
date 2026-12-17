import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { 
  getUserProfile, 
  checkUserProfileExists 
} from "../../lib/user-database";
import { 
  getFarmData, 
  getWeatherSoilRecord 
} from "../../lib/farming-data";
import { 
  getUserActiveCrops, 
  getUserAllCrops, 
  getCropInfo 
} from "../../lib/crop-data";
import { getCreditSimulations, getLatestCreditSummary } from "../../lib/credit-data";
import { 
  collection, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit 
} from "firebase/firestore";
import { db, auth } from "../../lib/firebase";
import { COLLECTIONS } from "../../lib/firebase-database-schema";
import { getGlobalCurrentUserId } from "../../lib/useVoiceSession";
import { getLoanEligibilityHistory, getLoanEligibilitySummary } from "../../lib/loan-data";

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

// ==================== USER PROFILE TOOLS ====================

export const getUserProfileTool = tool({
  name: "getUserProfile",
  description: "Fetch the current user's profile information including name, email, and contact details",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      console.log('getUserProfileTool resolved userId:', userId);
      const profile = await getUserProfile(userId);
      console.log('getUserProfile result:', profile);
      
      if (!profile) {
        console.log('No profile found for userId:', userId);
        return `User profile not found. The profile may not exist in the database yet.`;
      }
      
      // Handle missing names gracefully
      const firstName = profile.firstName || 'User';
      const lastName = profile.lastName || '';
      const fullName = lastName ? `${firstName} ${lastName}` : firstName;
      
      console.log('Processed name:', { firstName, lastName, fullName });
      
      return `**User Profile for ${fullName}**\n\n` +
             `**Personal Information:**\n` +
             `- Full Name: ${fullName}\n` +
             `- Email: ${profile.email}\n` +
             `- Phone: ${profile.phoneNumber || 'Not provided'}\n\n` +
             `**Account Information:**\n` +
             `- User ID: ${profile.uid}\n` +
             `- Created: ${profile.createdAt?.toDate?.() || profile.createdAt}\n` +
             `- Last Login: ${profile.lastLogin?.toDate?.() || profile.lastLogin}\n` +
             `- Last Updated: ${profile.updatedAt?.toDate?.() || profile.updatedAt}`;
    } catch (error) {
      console.error('Error in getUserProfileTool:', error);
      return `Error fetching user profile: ${error}`;
    }
  }
});

export const checkUserExistsTool = tool({
  name: "checkUserExists",
  description: "Check if a user profile exists in the database",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const exists = await checkUserProfileExists(userId);
      return exists ? `User profile exists` : `User profile does not exist`;
    } catch (error) {
      return `Error checking user existence: ${error}`;
    }
  }
});

// ==================== FARM DATA TOOLS ====================

export const getUserFarmDataTool = tool({
  name: "getUserFarmData",
  description: "Fetch the current user's farm information including location, size, and characteristics",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const farmData = await getFarmData(userId);
      if (!farmData) {
        return `Farm data not found`;
      }
      
      const location = farmData.location;
      return `**Farm Information**\n\n` +
             `**Location Details:**\n` +
             `- Location: ${location.state}, ${location.district}${location.village ? `, ${location.village}` : ''}\n` +
             `- Land Area: ${location.landArea} ${location.landAreaUnit}\n` +
             `- Address: ${location.address || 'Not specified'}\n` +
             `- Landmark: ${location.landmark || 'Not specified'}\n\n` +
             `**Land Information:**\n` +
             `- Land Area: ${location.landArea} ${location.landAreaUnit}\n` +
             `- Soil Type: ${farmData.soilType || 'Not specified'}\n` +
             `- Irrigation Type: ${farmData.irrigationType || 'Not specified'}\n\n` +
             `**Timestamps:**\n` +
             `- Created: ${farmData.createdAt?.toDate?.() || farmData.createdAt}\n` +
             `- Last Updated: ${farmData.updatedAt?.toDate?.() || farmData.updatedAt}`;
    } catch (error) {
      return `Error fetching farm data: ${error}`;
    }
  }
});

// ==================== WEATHER & SOIL TOOLS ====================

export const getUserWeatherSoilDataTool = tool({
  name: "getUserWeatherSoilData",
  description: "Fetch the current user's weather and air quality data including current conditions",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const weatherSoilData = await getWeatherSoilRecord(userId);
      if (!weatherSoilData) {
        return `Weather and air quality data not found`;
      }
      
      const weather = weatherSoilData.currentWeather;
      const airQuality = weatherSoilData.currentAirQuality;
      
      return `**Current Weather & Air Quality Data**\n\n` +
             `**Weather Conditions:**\n` +
             `- Temperature: ${weather.temperature}°C\n` +
             `- Humidity: ${weather.humidity}%\n` +
             `- Wind Speed: ${weather.windSpeed} km/h\n` +
             `- Wind Direction: ${weather.windDirection}\n` +
             `- Pressure: ${weather.pressure} hPa\n` +
             `- Visibility: ${weather.visibility} km\n` +
             `- Rainfall: ${weather.rainfall} mm\n` +
             `- Condition: ${weather.condition}\n` +
             `- Description: ${weather.description}\n\n` +
             `**Air Quality Conditions:**\n` +
             `- AQI: ${airQuality.aqi}\n` +
             `- Category: ${airQuality.category}\n` +
             `- Primary Pollutant: ${airQuality.pollutant}\n` +
             `- Concentration: ${airQuality.concentration}\n` +
             `- CO: ${airQuality.co} ppm\n` +
             `- NO2: ${airQuality.no2} ppb\n` +
             `- Ozone: ${airQuality.ozone} ppb\n` +
             `- PM10: ${airQuality.pm10} μg/m³\n` +
             `- PM2.5: ${airQuality.pm25} μg/m³\n` +
             `- SO2: ${airQuality.so2} ppb\n\n` +
             `**Location:**\n` +
             `- City: ${airQuality.location.city}\n` +
             `- State: ${airQuality.location.state}\n` +
             `- Country: ${airQuality.location.country}\n` +
             `- Coordinates: ${airQuality.location.lat}, ${airQuality.location.lng}\n\n` +
             `**Last Updated:** ${weatherSoilData.lastUpdated?.toDate?.() || weatherSoilData.lastUpdated}`;
    } catch (error) {
      return `Error fetching weather and air quality data: ${error}`;
    }
  }
});

// ==================== CROP MANAGEMENT TOOLS ====================

export const getUserActiveCropsTool = tool({
  name: "getUserActiveCrops",
  description: "Fetch all currently active crops being grown by the user",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const activeCrops = await getUserActiveCrops(userId);
      
      if (activeCrops.length === 0) {
        return `No active crops found`;
      }
      
      let response = `**Active Crops**\n\n`;
      
      activeCrops.forEach((crop, index) => {
        response += `**Crop ${index + 1}: ${crop.cropName}**\n` +
                   `- Type: ${crop.cropType}\n` +
                   `- Status: ${crop.status}\n` +
                   `- Disease: ${crop.diseaseType}\n` +
                   `- Market Price: ₹${crop.currentMarketPrice} ${crop.marketPriceUnit}\n` +
                   `- Market Location: ${crop.marketLocation}\n` +
                   `- Required Soil: ${crop.requiredSoilType}\n` +
                   `- Water Requirement: ${crop.waterRequirement} L/day\n` +
                   `- Irrigation Required: ${crop.irrigationRequired ? 'Yes' : 'No'}\n` +
                   `- Fertilizer Required: ${crop.fertilizerRequired}\n` +
                   `- Sowing Time: ${crop.sowingTime?.toDate?.() || crop.sowingTime}\n` +
                   `- Harvesting Time: ${crop.harvestingTime?.toDate?.() || crop.harvestingTime}\n` +
                   `- Created: ${crop.createdAt?.toDate?.() || crop.createdAt}\n\n`;
      });
      
      return response;
    } catch (error) {
      return `Error fetching active crops: ${error}`;
    }
  }
});

export const getUserAllCropsTool = tool({
  name: "getUserAllCrops",
  description: "Fetch all crops (active, harvested, and diseased) for the user",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const allCrops = await getUserAllCrops(userId);
      
      if (allCrops.length === 0) {
        return `No crops found`;
      }
      
      const activeCrops = allCrops.filter(crop => crop.isActive);
      const harvestedCrops = allCrops.filter(crop => crop.status === 'harvested');
      const diseasedCrops = allCrops.filter(crop => crop.status === 'diseased');
      
      let response = `**All Crops**\n\n` +
                    `**Summary:**\n` +
                    `- Total Crops: ${allCrops.length}\n` +
                    `- Active: ${activeCrops.length}\n` +
                    `- Harvested: ${harvestedCrops.length}\n` +
                    `- Diseased: ${diseasedCrops.length}\n\n`;
      
      if (activeCrops.length > 0) {
        response += `**Active Crops:**\n`;
        activeCrops.forEach((crop, index) => {
          response += `${index + 1}. ${crop.cropName} (${crop.cropType})\n`;
        });
        response += `\n`;
      }
      
      if (harvestedCrops.length > 0) {
        response += `**Harvested Crops:**\n`;
        harvestedCrops.forEach((crop, index) => {
          response += `${index + 1}. ${crop.cropName} (${crop.cropType})\n`;
        });
        response += `\n`;
      }
      
      if (diseasedCrops.length > 0) {
        response += `**Diseased Crops:**\n`;
        diseasedCrops.forEach((crop, index) => {
          response += `${index + 1}. ${crop.cropName} (${crop.cropType}) - ${crop.diseaseType}\n`;
        });
        response += `\n`;
      }
      
      return response;
    } catch (error) {
      return `Error fetching all crops: ${error}`;
    }
  }
});

export const getUserCropByIdTool = tool({
  name: "getUserCropById",
  description: "Fetch detailed information about a specific crop by its ID",
  parameters: z.object({
    cropId: z.string().min(1),
  }),
  execute: async ({ cropId }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const crop = await getCropInfo(cropId);
      
      if (!crop) {
        return `Crop not found with ID: ${cropId}`;
      }
      
      if (crop.uid !== userId) {
        return `Crop ${cropId} does not belong to current user`;
      }
      
      return `**Crop Details: ${crop.cropName}**\n\n` +
             `**Basic Information:**\n` +
             `- Crop ID: ${crop.id}\n` +
             `- Name: ${crop.cropName}\n` +
             `- Type: ${crop.cropType}\n` +
             `- Status: ${crop.status}\n` +
             `- Active: ${crop.isActive ? 'Yes' : 'No'}\n\n` +
             `**Timing Information:**\n` +
             `- Sowing Time: ${crop.sowingTime?.toDate?.() || crop.sowingTime}\n` +
             `- Harvesting Time: ${crop.harvestingTime?.toDate?.() || crop.harvestingTime}\n\n` +
             `**Health Information:**\n` +
             `- Disease Type: ${crop.diseaseType}\n` +
             `- Disease Severity: ${crop.diseaseSeverity || 'N/A'}\n` +
             `- Pesticide Required: ${crop.pesticideRequired || 'N/A'}\n` +
             `- Treatment Steps: ${crop.treatmentSteps?.join(', ') || 'N/A'}\n\n` +
             `**Market Information:**\n` +
             `- Current Price: ₹${crop.currentMarketPrice} ${crop.marketPriceUnit}\n` +
             `- Market Location: ${crop.marketLocation}\n\n` +
             `**Environmental Requirements:**\n` +
             `- Required Soil Type: ${crop.requiredSoilType}\n` +
             `- Water Requirement: ${crop.waterRequirement} L/day\n` +
             `- Irrigation Required: ${crop.irrigationRequired ? 'Yes' : 'No'}\n\n` +
             `**Care Information:**\n` +
             `- Fertilizer Required: ${crop.fertilizerRequired}\n` +
             `- Last Fertilizer Date: ${crop.lastFertilizerDate?.toDate?.() || crop.lastFertilizerDate || 'Not recorded'}\n` +
             `- Last Irrigation Date: ${crop.lastIrrigationDate?.toDate?.() || crop.lastIrrigationDate || 'Not recorded'}\n\n` +
             `**Timestamps:**\n` +
             `- Created: ${crop.createdAt?.toDate?.() || crop.createdAt}\n` +
             `- Last Updated: ${crop.updatedAt?.toDate?.() || crop.updatedAt}`;
    } catch (error) {
      return `Error fetching crop details: ${error}`;
    }
  }
});

// ==================== DASHBOARD IMAGE TOOLS ====================

export const getUserDashboardImageTool = tool({
  name: "getUserDashboardImage",
  description: "Fetch the current dashboard image information for the user",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return `Error: Not authenticated.`;
      const imagesRef = collection(db, COLLECTIONS.IMAGES);
      const q = query(
        imagesRef,
        where('createdBy', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return `No dashboard image found`;
      }
      
      const imageData = snapshot.docs[0].data();
      
      return `**Dashboard Image**\n\n` +
             `**Image Information:**\n` +
             `- Type: ${imageData.type}\n` +
             `- Name: ${imageData.name}\n` +
             `- Variant: ${imageData.variant}\n` +
             `- Has Image Data: ${imageData.imageBase64 ? 'Yes' : 'No'}\n` +
             `- Created: ${imageData.createdAt?.toDate?.() || imageData.createdAt}\n` +
             `- Created By: ${imageData.createdBy}`;
    } catch (error) {
      return `Error fetching dashboard image: ${error}`;
    }
  }
});

// ==================== CREDIT SIMULATION FETCH TOOLS ====================

export const getUserCreditSummaryTool = tool({
  name: "getUserCreditSummary",
  description: "Fetch the latest simulated credit score summary for the current user",
  parameters: z.object({}),
  execute: async (_params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const summary = await getLatestCreditSummary(userId);
      if (!summary) {
        // Try to initialize default data if none exists
        try {
          const { initializeDefaultCreditData } = await import('../../lib/user-database');
          await initializeDefaultCreditData(userId);
          return "📊 **Default Credit Score:** 300 (Very Poor)\n💡 **Next Steps:** Complete your profile and run a credit simulation to get a personalized score.";
        } catch (initError) {
          return "No credit score data found. Please run a credit simulation first.";
        }
      }
      return `📊 **Latest Credit Score:** ${summary.latestScore} (Rating: ${summary.latestRating})\n💡 **Range:** 300-900 (like CIBIL/FICO)`;
    } catch (e) {
      return `Error fetching credit summary: ${e}`;
    }
  }
});

export const getUserCreditHistoryTool = tool({
  name: "getUserCreditHistory",
  description: "Fetch recent credit score simulations performed for the current user",
  parameters: z.object({}),
  execute: async (_params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const records = await getCreditSimulations(userId, 10);
      if (!records.length) return "No credit score simulations found";
      let out = `Recent Credit Score Simulations (latest first):\n`;
      for (const r of records) {
        out += `- Score ${r.score} (${r.rating}) • Income ₹${r.inputs.income.toLocaleString()} • Loans ${r.inputs.activeLoans} • Timeliness ${r.inputs.repaymentTimeliness}%\n`;
      }
      return out.trim();
    } catch (e) {
      return `Error fetching credit history: ${e}`;
    }
  }
});

// ==================== LOAN ELIGIBILITY FETCH TOOLS ====================

export const getUserLoanEligibilitySummaryTool = tool({
  name: "getUserLoanEligibilitySummary",
  description: "Fetch the latest loan eligibility decision summary for the current user",
  parameters: z.object({}),
  execute: async (_params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const summary = await getLoanEligibilitySummary(userId);
      if (!summary) {
        // Try to initialize default data if none exists
        try {
          const { initializeDefaultLoanData } = await import('../../lib/user-database');
          await initializeDefaultLoanData(userId);
          return "🏦 **Loan Eligibility:** Not currently eligible\n💡 **Next Steps:** Complete your profile with income and land details, then run a loan eligibility check.";
        } catch (initError) {
          return "No loan eligibility data found. Please run a loan eligibility check first.";
        }
      }
      return `🏦 **Latest Eligibility:** ${summary.lastEligible.length ? summary.lastEligible.join(', ') : 'None eligible'}\n💡 **Check with:** Local bank/cooperative for exact eligibility`;
    } catch (e) {
      return `Error fetching loan eligibility summary: ${e}`;
    }
  }
});

export const getUserLoanEligibilityHistoryTool = tool({
  name: "getUserLoanEligibilityHistory",
  description: "Fetch recent loan eligibility advisor evaluations for the current user",
  parameters: z.object({}),
  execute: async (_params: any, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) return "Error: Not authenticated.";
      const records = await getLoanEligibilityHistory(userId, 10);
      if (!records.length) return "No loan eligibility history found";
      let out = `Recent Loan Eligibility Results (latest first):\n`;
      for (const r of records) {
        out += `- Eligible: ${r.eligibility.length ? r.eligibility.join(', ') : 'None'} • Income ₹${r.inputs.income.toLocaleString()} • Score ${r.inputs.creditScore}\n`;
      }
      return out.trim();
    } catch (e) {
      return `Error fetching loan eligibility history: ${e}`;
    }
  }
});
