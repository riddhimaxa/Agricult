import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getLogger, logToolExecution } from "../../lib/agri-logger";
import OpenAI from "openai";

const logger = getLogger();

// Initialize OpenAI client for GPT-5 web search
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 15000
});

// ===== MACHINERY RENTAL FINDER =====
// Finds equipment rental options vs purchase analysis
// Connects farmers to custom hiring service providers

export const machineryRentalFinder = tool({
  name: "machinery_rental_finder",
  description: "Find equipment rental options and analyze rental vs purchase costs for agricultural machinery",
  
  parameters: z.object({
    equipmentType: z.string().describe("Type of equipment (tractor, harvester, thresher, etc.)"),
    location: z.string().nullable().optional().describe("Location for local rental services"),
    usageDays: z.number().nullable().optional().describe("Expected usage days per year"),
    includeCustomHiring: z.boolean().default(true).describe("Include custom hiring services")
  }),
  
  execute: async ({ equipmentType, location, usageDays, includeCustomHiring }) => {
    return await logToolExecution(
      'machinery_rental_finder',
      'AGRICULTURE',
      { equipmentType, location, usageDays, includeCustomHiring },
      async () => {
        logger.logSystem('Finding machinery rental options', { equipmentType, location, duration: usageDays });
        
        // Build search query for GPT-5 web search
        let searchQuery = `agricultural equipment rental ${equipmentType} custom hiring services in India`;
        
        if (location) {
          searchQuery += ` near ${location}`;
        }
        
        if (usageDays) {
          searchQuery += ` for ${usageDays} days`;
        }
        
        searchQuery += ` with current rental rates, availability, custom hiring centers, machinery banks, cooperative societies, rental vs purchase cost analysis`;
        
        console.log(`Machinery Rental Search Query: ${searchQuery}`);
        
        let searchResults: string | null = null;
        try {
          // Use GPT-5 web search for real-time machinery rental data
          const response = await openai.responses.create({
            model: "gpt-5",
            tools: [{
              type: "web_search_preview",
              user_location: {
                type: "approximate",
                country: "IN",
                city: location || "",
                region: location || ""
              },
              search_context_size: "medium"
            }],
            input: searchQuery
          });
          searchResults = response.output_text;
        } catch (error) {
          logger.logError('GPT-5 web search failed for machinery rental', 'AGRICULTURE', error as Error);
          
          // Fallback with basic guidance
          const fallbackOptions = {
            tractor: ['Custom Hiring Centers', 'Cooperative Societies', 'Private Rental Services', 'Government Machinery Banks'],
            harvester: ['Custom Hiring Centers', 'Seasonal Rental Services', 'Farmer Producer Organizations'],
            plough: ['Local Equipment Rental', 'Cooperative Societies', 'Custom Hiring Centers'],
            seeder: ['Custom Hiring Centers', 'Agricultural Service Centers', 'Cooperative Equipment Sharing'],
            sprayer: ['Local Rental Services', 'Custom Hiring Centers', 'Equipment Sharing Groups']
          };
          
          const equipmentKey = equipmentType.toLowerCase();
          const options = fallbackOptions[equipmentKey as keyof typeof fallbackOptions] || ['Contact local agricultural extension office'];
          
          searchResults = `**MACHINERY RENTAL OPTIONS (Fallback)**\n\nRental sources for ${equipmentType}:\n${options.map(o => `• ${o}`).join('\n')}\n\n**Cost Analysis:**\n• Rental typically 5-15% of purchase price per day\n• Consider frequency of use vs ownership costs\n• Factor in maintenance, storage, and depreciation\n\n*Note: Web search unavailable. Contact local custom hiring centers for current rates.*`;
        }
        
        return {
          success: true,
          message: `🚜 **MACHINERY RENTAL ANALYSIS**\n\n${searchResults}\n\n*Analysis completed at ${new Date().toLocaleString('en-IN')}*`,
          data: {
            equipmentType,
            location,
            duration: usageDays,
            searchQuery,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date().toISOString()
        };
      }
    );
  }
});
