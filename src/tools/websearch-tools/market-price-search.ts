import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getGlobalCurrentUserId } from "../../lib/useVoiceSession";
import { auth } from "../../lib/firebase";
import { getFarmData } from "../../lib/farming-data";
import { getUserActiveCrops, updateCropMarketPrice } from "../../lib/crop-data";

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

export const marketPriceSearch = tool({
  name: "marketPriceSearch",
  description: "Search for current market prices of crops being grown by the user, based on their farm location and nearby markets. This tool fetches the user's farm data and active crops, then uses web search to find current market prices for those specific crops in nearby markets.",
  parameters: z.object({
    updateDatabase: z.boolean().describe("Whether to update the crop-info collection with new market prices"),
    specificCrop: z.string().nullable().describe("Search for a specific crop only (optional)"),
  }),
  execute: async ({ updateDatabase, specificCrop }, context?: any) => {
    try {
      const userId = getCurrentUserId(context);
      if (!userId) {
        return "Error: Not authenticated. Please log in to get market price updates.";
      }

      console.log(`Performing market price search for user: ${userId}`);

      // Step 1: Fetch user's farm data
      console.log('Fetching farm data...');
      const farmData = await getFarmData(userId);
      if (!farmData?.location) {
        return "Error: Farm data not found. Please complete your farm setup first to get market prices.";
      }

      console.log('Farm data retrieved:', farmData);

      // Step 2: Fetch user's active crops
      console.log('Fetching active crops...');
      const activeCrops = await getUserActiveCrops(userId);
      if (!activeCrops || activeCrops.length === 0) {
        return "No active crops found. Please add crops to your farm first to get market prices.";
      }

      console.log('Active crops retrieved:', activeCrops);

      // Step 3: Prepare location information
      const locationInfo = {
        state: farmData.location.state,
        district: farmData.location.district,
        village: farmData.location.village
      };

      // Step 4: Prepare crop information
      const cropNames = specificCrop ? [specificCrop] : activeCrops.map(crop => crop.cropName);

      console.log(`Searching for market prices of: ${cropNames.join(', ')}`);

      // Step 5: Call the server-side API route for web search
      const response = await fetch('/api/websearch/market-price', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          updateDatabase: true, // Always update database with new prices
          specificCrop: specificCrop || undefined,
          // Pass the fetched data to avoid server-side fetching issues
          farmData: locationInfo,
          cropData: activeCrops.map(crop => ({
            id: crop.id,
            cropName: crop.cropName,
            currentMarketPrice: crop.currentMarketPrice,
            marketPriceUnit: crop.marketPriceUnit,
            marketLocation: crop.marketLocation
          }))
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return `Error: ${errorData.error || 'Failed to get market prices'}`;
      }

      const data = await response.json();

      // Step 6: Format the response with comprehensive information
      let result = `**📊 Market Price Update for ${locationInfo.district}, ${locationInfo.state}**\n\n`;
      
      result += `**📍 Your Farm Location:**\n`;
      result += `- District: ${locationInfo.district}, ${locationInfo.state}, India\n`;
      if (locationInfo.village) {
        result += `- Village: ${locationInfo.village}\n`;
      }
      result += `\n`;

      result += `**🌾 Crops Being Monitored:**\n`;
      activeCrops.forEach(crop => {
        result += `- ${crop.cropName}: Currently ₹${crop.currentMarketPrice} per kg at ${crop.marketLocation}\n`;
      });
      result += `\n`;

      if (data.searchResults) {
        result += `**🔍 Latest Market Information:**\n`;
        result += `${data.searchResults}\n\n`;
      }

      if (data.extractedPrice) {
        result += `**💰 New Price Found:**\n`;
        result += `- Price: ₹${data.extractedPrice} per kg\n`;
        result += `- Location: ${data.userLocation}\n`;
        result += `- Updated: ${new Date(data.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\n\n`;
        
        // Prefer server-side update results to avoid duplicate writes
        if (data.pricesUpdated > 0) {
          result += `**✅ Database Updated:**\n`;
          result += `- Prices updated for ${data.pricesUpdated} crops\n`;
          result += `- Last updated: ${new Date(data.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\n\n`;
        } else if (updateDatabase) {
          // Fallback to client-side update only if server didn't update
          try {
            console.log(`Server did not update prices. Falling back to client-side update for ${activeCrops.length} crops.`);
            let pricesUpdated = 0;
            for (const crop of activeCrops) {
              await updateCropMarketPrice(crop.id, data.extractedPrice, data.userLocation);
              pricesUpdated++;
            }
            result += `**✅ Database Updated (client):**\n`;
            result += `- Prices updated for ${pricesUpdated} crops\n`;
            result += `- Last updated: ${new Date(data.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}\n\n`;
          } catch (error) {
            console.error('Client-side database update failed:', error);
            result += `**⚠️ Database Update Failed:**\n`;
            result += `- Could not update crop prices in database\n`;
            result += `- Please try again later\n\n`;
          }
        }
      }

      // If server already reported updates above, the section is already appended

      result += `*Market prices are sourced from local mandi rates and wholesale markets. Prices may vary by location and quality.*`;

      return result;

    } catch (error) {
      console.error('Error in market price search:', error);
      return `Error performing market price search: ${error}`;
    }
  }
});
