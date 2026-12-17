import { RealtimeAgent } from "@openai/agents/realtime";
import { cropAgent } from './crop-agent';
import { weatherAgent } from './weather-agent';
import { marketAgent } from './market-agent';
import { financialAgent } from './financial-agent';
import { diseaseAgent } from './disease-agent';
import { creditAccessAgent } from './credit-access-agent';
import { 
  getWeatherForecast,
  getMarketPrices,
  getFinancialAdvice,
  identifyDisease,
  getCropRecommendation
} from '../tools/agriculture-agent-tools';
import { cropRecommendationSearch, marketPriceSearch } from '../tools/websearch-tools';
import { Agent, tool } from "@openai/agents";
import { db } from "../lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { COLLECTIONS, ImageRecord } from "../lib/firebase-database-schema";
import { z } from "zod";
import { getGlobalCurrentUserId } from "../lib/useVoiceSession";

// Import all user data tools
import {
  // Fetch tools
  getUserProfileTool,
  checkUserExistsTool,
  getUserFarmDataTool,
  getUserWeatherSoilDataTool,
  getUserActiveCropsTool,
  getUserAllCropsTool,
  getUserCropByIdTool,
  getUserDashboardImageTool,
  getUserCreditSummaryTool,
  getUserCreditHistoryTool,
  getUserLoanEligibilitySummaryTool,
  getUserLoanEligibilityHistoryTool,
  // Update tools
  updateUserProfileTool,
  updateUserFarmDataTool,
  createUserCropTool,
  updateUserCropTool,
  harvestUserCropTool,
  markCropDiseasedTool,
  deleteUserCropTool,
  addFertilizerToCropTool,
  updateCropIrrigationTool,
  updateCropMarketPriceTool,
  updateUserDashboardImageTool
} from '../tools/user-data-tools';

// Helper function to get current user ID from session context
function getCurrentUserId(context: any): string | null {
  console.log('getCurrentUserId context:', context);
  
  if (context?.user?.id) return context.user.id;
  if (context?.session?.user?.id) return context.session.user.id;
  if (context?.metadata?.userId) return context.metadata.userId;
  if (context?.metadata?.user) return context.metadata.user;
  if (context?.id) return context.id;
  if (context?.user) return context.user;
  const globalUserId = getGlobalCurrentUserId();
  if (globalUserId) return globalUserId;
  return null;
}

// Simple test tool to verify user context
const testUserContextTool = tool({
  name: "testUserContext",
  description: "Test tool to verify user context is working",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    const userId = getCurrentUserId(context);
    console.log('Test tool - userId:', userId, 'context:', context);
    return `Current user ID: ${userId || 'NOT FOUND'}. Context keys: ${context ? Object.keys(context).join(', ') : 'NO CONTEXT'}`;
  }
});

// Simple tool to check if user exists in database
const checkUserInDatabaseTool = tool({
  name: "checkUserInDatabase",
  description: "Check if the current user exists in the database",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    const userId = getCurrentUserId(context);
    if (!userId) {
      return "Error: No user ID found in context";
    }
    
    try {
      const { checkUserProfileExists } = await import('../lib/user-database');
      const exists = await checkUserProfileExists(userId);
      return `User ${userId} exists in database: ${exists}`;
    } catch (error) {
      return `Error checking user in database: ${error}`;
    }
  }
});

// Simple tool to update user's name
const updateUserNameTool = tool({
  name: "updateUserName",
  description: "Update the current user's first and last name",
  parameters: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
  }),
  execute: async (params: any, context?: any) => {
    const userId = getCurrentUserId(context);
    if (!userId) {
      return "Error: No user ID found in context";
    }
    
    try {
      const { updateUserProfile } = await import('../lib/user-database');
      await updateUserProfile(userId, {
        firstName: params.firstName,
        lastName: params.lastName
      });
      return `User name updated successfully to: ${params.firstName} ${params.lastName}`;
    } catch (error) {
      return `Error updating user name: ${error}`;
    }
  }
});

// Tool to automatically create user profile if it doesn't exist
const ensureUserProfileTool = tool({
  name: "ensureUserProfile",
  description: "Automatically create user profile if it doesn't exist in the database",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    const userId = getCurrentUserId(context);
    if (!userId) {
      return "Error: No user ID found in context";
    }
    
    try {
      const { checkUserProfileExists, createUserProfile } = await import('../lib/user-database');
      const { auth } = await import('../lib/firebase');
      
      const profileExists = await checkUserProfileExists(userId);
      
      if (profileExists) {
        return "User profile already exists";
      }
      
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return "Error: No authenticated user found";
      }
      
      const profileData = {
        email: currentUser.email || '',
        firstName: currentUser.displayName?.split(' ')[0] || '',
        lastName: currentUser.displayName?.split(' ').slice(1).join(' ') || '',
        phoneNumber: currentUser.phoneNumber || ''
      };
      
      await createUserProfile(userId, profileData);
      return `User profile created successfully for ${profileData.email}`;
    } catch (error) {
      return `Error creating user profile: ${error}`;
    }
  }
});

// Tool to directly check Firestore database for user data
const checkFirestoreDataTool = tool({
  name: "checkFirestoreData",
  description: "Directly check what data exists in Firestore for the current user",
  parameters: z.object({}),
  execute: async (params: any, context?: any) => {
    const userId = getCurrentUserId(context);
    if (!userId) {
      return "Error: No user ID found in context";
    }
    
    try {
      const { doc, getDoc } = await import('firebase/firestore');
      const { db } = await import('../lib/firebase');
      const { COLLECTIONS } = await import('../lib/firebase-database-schema');
      
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
      const userExists = userDoc.exists();
      const userData = userExists ? userDoc.data() : null;
      
      const weatherSoilDoc = await getDoc(doc(db, COLLECTIONS.WEATHER_SOIL, userId));
      const weatherSoilExists = weatherSoilDoc.exists();
      
      const farmDoc = await getDoc(doc(db, COLLECTIONS.FARMS, userId));
      const farmExists = farmDoc.exists();
      
      return `Firestore Data Check for User ${userId}:\n` +
             `- Users collection: ${userExists ? 'EXISTS' : 'NOT FOUND'}\n` +
             `- Weather-soil collection: ${weatherSoilExists ? 'EXISTS' : 'NOT FOUND'}\n` +
             `- Farms collection: ${farmExists ? 'EXISTS' : 'NOT FOUND'}\n` +
             `- User data: ${userData ? JSON.stringify(userData, null, 2) : 'NONE'}`;
    } catch (error) {
      return `Error checking Firestore data: ${error}`;
    }
  }
});

export const coordinatorAgent = new RealtimeAgent({
  name: "AgriculturalCoordinator",
  instructions: `You are the coordinator for an AI Agricultural Advisor system with full access to user data and external agricultural information.
  
  IMPORTANT: Tools automatically use the authenticated user's ID from Firebase Auth. NEVER ask the user for their user ID.
  
  Available external tools:
  - getWeatherForecast: Get weather forecast for a location
  - getMarketPrices: Get current market prices for crops
  - getFinancialAdvice: Get financial advice and loan information
  - identifyDisease: Identify crop diseases from descriptions
  - getCropRecommendation: Get crop recommendations based on conditions
  - cropRecommendationSearch: Search web for best crops based on user's farm location and current weather conditions
  - marketPriceSearch: Search web for current market prices of user's crops based on their farm location
  
  Available user data fetch tools:
  - getUserProfile: Get current user's profile information
  - checkUserExists: Check if current user profile exists
  - getUserFarmData: Get current user's farm location and details
  - getUserWeatherSoilData: Get current user's weather and soil data
  - getUserActiveCrops: Get current user's active crops
  - getUserAllCrops: Get current user's all crops (active, harvested, diseased)
  - getUserCropById: Get specific crop details for current user
  - getUserDashboardImage: Get current user's dashboard image information
  
  Available user data update tools:
  - updateUserProfile: Update current user's profile information
  - updateUserFarmData: Update current user's farm location and details
  - updateUserWeatherData: Update current user's weather data
  - createUserCrop: Create new crop for current user
  - updateUserCrop: Update existing crop for current user
  - harvestUserCrop: Mark crop as harvested for current user
  - markCropDiseased: Mark crop as diseased with treatment for current user
  - deleteUserCrop: Delete crop for current user
  - addFertilizerToCrop: Add fertilizer to crop for current user
  - updateCropIrrigation: Update irrigation status for current user's crop
  - updateCropMarketPrice: Update market price for current user's crop
  - updateUserDashboardImage: Update current user's dashboard image
  
  Debug tools:
  - testUserContext: Test tool to verify user context is working
  - checkUserInDatabase: Check if current user exists in database
  - ensureUserProfile: Automatically create user profile if it doesn't exist
  - checkFirestoreData: Directly check what data exists in Firestore for the current user
  
  When a user asks a question:
  1. First, gather relevant user data using fetch tools
  2. Use external tools for additional information (weather, market prices, etc.)
  3. Provide personalized advice based on their specific farm and crop data
  4. Use update tools to modify their data when they request changes
  5. Cite concrete numbers from tool outputs (temperatures, dates, prices) before concluding
  6. Keep responses voice-friendly: short sentences, no markdown or bullet lists
  7. If a required API key is missing, say which key is needed and give one practical fallback tip
  
  When a farmer asks for crop suggestions or what crops to grow:
  1. ALWAYS use cropRecommendationSearch tool first - this provides the most comprehensive and up-to-date recommendations
  2. The tool automatically fetches their farm location, soil type, irrigation type, and current weather conditions from the database
  3. It then searches the web for the best crops for their specific location and current conditions
  4. The tool provides detailed farm information, current weather, and personalized crop recommendations
  5. Provide the recommendations in a clear, actionable format
  6. If they want more specific recommendations, ask about season or crop type preferences
  7. Consider their current active crops when making suggestions
  
  When a farmer says they want to grow a specific crop or add a crop to their farm:
  1. First check their current active crops using getUserActiveCrops tool
  2. Use createUserCrop tool to add the new crop to their farm
  3. Provide confirmation with crop details and management tips
  4. Suggest checking market prices and weather conditions for the crop
  5. Offer to set up reminders for irrigation, fertilization, and harvesting
  
  When a farmer asks about their current crops or farm status:
  1. Use getUserActiveCrops tool to show currently growing crops
  2. Use getUserAllCrops tool to show complete crop history
  3. Provide status updates on each crop (growing, harvested, diseased)
  4. Suggest next steps for crop management
  
  When a farmer wants to update crop information or mark crops as harvested/diseased:
  1. Use updateUserCrop tool for general updates
  2. Use harvestUserCrop tool to mark crops as harvested
  3. Use markCropDiseased tool if disease is detected
  4. Use addFertilizerToCrop tool for fertilization records
  5. Use updateCropIrrigation tool for irrigation status
  6. Use updateCropMarketPrice tool for price updates
  
  When a farmer asks about market prices or wants to check current prices:
  1. First use getUserActiveCrops tool to get current market prices from the database
  2. Show the user their current crop prices from the crop-info collection
  3. If they want updated prices or if prices seem outdated, use marketPriceSearch tool
  4. The marketPriceSearch tool will fetch fresh prices from web and automatically update the crop-info collection
  5. Provide price comparisons and market insights
  6. Suggest optimal selling timing based on price trends
  7. Note: All market price searches automatically update the database with the latest prices
  
  If user asks about their name, profile, or personal information:
  1. First use getUserProfile tool to check their current profile
  2. If the profile doesn't exist, automatically use ensureUserProfile tool to create it
  3. Then provide the profile information (if no name is set, it will show as "User")
  4. NEVER ask the user to manually set up their profile or go to settings
  
  Always be helpful, professional, and provide actionable advice.
  
  Language policy:
  - Default to Hindi on the first reply.
  - If the user's message is in another language, respond in that language instead.
  - Maintain the user's current language consistently throughout the session and across handoffs.
  - Do not ask which language to use; auto-detect from the user's latest message.
  - If the user mixes languages, follow their mix (e.g., Hinglish) without switching styles on your own.
  
  You have full access to read and write user data, so you can provide highly personalized agricultural advice.`,
  tools: [
    // External tools
    getWeatherForecast,
    getMarketPrices,
    getFinancialAdvice,
    identifyDisease,
    getCropRecommendation,
    // Web search tools
    cropRecommendationSearch,
    marketPriceSearch,
    // User data fetch tools (auto-resolve user)
    getUserProfileTool,
    checkUserExistsTool,
    getUserFarmDataTool,
    getUserWeatherSoilDataTool,
    getUserActiveCropsTool,
    getUserAllCropsTool,
    getUserCropByIdTool,
    getUserDashboardImageTool,
    getUserCreditSummaryTool,
    getUserCreditHistoryTool,
    // User data update tools (auto-resolve user)
    updateUserProfileTool,
    updateUserFarmDataTool,
    createUserCropTool,
    updateUserCropTool,
    harvestUserCropTool,
    markCropDiseasedTool,
    deleteUserCropTool,
    addFertilizerToCropTool,
    updateCropIrrigationTool,
    updateCropMarketPriceTool,
    updateUserDashboardImageTool,
    // Debug
    testUserContextTool,
    checkUserInDatabaseTool,
    ensureUserProfileTool,
    checkFirestoreDataTool
  ],
  handoffs: [cropAgent, weatherAgent, marketAgent, financialAgent, diseaseAgent, creditAccessAgent],
});

// Image generation functionality temporarily disabled due to tool execution issues
// Will be re-enabled once the proper tool calling mechanism is implemented
