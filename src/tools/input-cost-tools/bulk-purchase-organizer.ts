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

// ===== BULK PURCHASE ORGANIZER =====
// Organizes group buying for better rates
// Connects farmers for cooperative purchasing

export const bulkPurchaseOrganizer = tool({
  name: "bulk_purchase_organizer",
  description: "Organize group buying opportunities for agricultural inputs to achieve better bulk rates",
  
  parameters: z.object({
    inputType: z.string().describe("Type of input (fertilizer, seeds, pesticides, etc.)"),
    location: z.string().nullable().optional().describe("Location for local farmer coordination"),
    quantity: z.number().nullable().optional().describe("Individual farmer's required quantity"),
    targetSavings: z.number().nullable().optional().describe("Target savings percentage")
  }),
  
  execute: async ({ inputType, location, quantity, targetSavings }) => {
    return await logToolExecution(
      'bulk_purchase_organizer',
      'AGRICULTURE',
      { inputType, location, quantity, targetSavings },
      async () => {
        logger.logSystem('Organizing bulk purchase', { inputType, location, quantity });
        
        // Build search query for GPT-5 web search
        let searchQuery = `bulk purchase group buying ${inputType} agricultural inputs cooperative societies FPO India`;
        
        if (location) {
          searchQuery += ` near ${location}`;
        }
        
        if (quantity) {
          searchQuery += ` for ${quantity} units`;
        }
        
        if (targetSavings) {
          searchQuery += ` targeting ${targetSavings}% savings`;
        }
        
        searchQuery += ` farmer producer organizations cooperative societies group buying platforms bulk suppliers wholesale rates minimum order quantities`;
        
        console.log(`Bulk Purchase Search Query: ${searchQuery}`);
        
        let searchResults: string | null = null;
        try {
          // Use GPT-5 web search for real-time bulk purchase opportunities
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
              search_context_size: "low"
            }],
            input: searchQuery
          });
          searchResults = response.output_text;
        } catch (error) {
          logger.logError('GPT-5 web search failed for bulk purchase organizing', 'AGRICULTURE', error as Error);
          
          // Fallback with basic guidance
          const fallbackStrategies = {
            fertilizer: ['Join local FPO', 'Contact IFFCO/KRIBHCO cooperatives', 'Form WhatsApp farmer groups', 'Approach agricultural input dealers for bulk rates'],
            seeds: ['Connect with seed company distributors', 'Join farmer producer organizations', 'Coordinate with neighboring farmers', 'Contact agricultural universities for certified seeds'],
            pesticides: ['Form pesticide buying groups', 'Contact cooperative societies', 'Approach agro-chemical dealers', 'Join digital farming platforms'],
            equipment: ['Join custom hiring centers', 'Form machinery sharing groups', 'Contact equipment manufacturers', 'Coordinate with cooperative societies']
          };
          
          const inputKey = inputType.toLowerCase();
          const strategies = fallbackStrategies[inputKey as keyof typeof fallbackStrategies] || ['Contact local agricultural extension office', 'Join farmer WhatsApp groups', 'Approach cooperative societies'];
          
          const savingsInfo = targetSavings ? `Target savings: ${targetSavings}%` : 'Typical bulk savings: 10-25%';
          const quantityInfo = quantity ? `Your quantity: ${quantity} units` : 'Minimum bulk quantities vary by supplier';
          
          searchResults = `**BULK PURCHASE OPPORTUNITIES (Fallback)**\n\n**${inputType} Group Buying Strategies:**\n${strategies.map(s => `• ${s}`).join('\n')}\n\n**Key Information:**\n• ${savingsInfo}\n• ${quantityInfo}\n• Form groups of 5-10 farmers for better rates\n• Coordinate delivery and payment collectively\n\n*Note: Web search unavailable. Contact local FPO or cooperative society for current bulk opportunities.*`;
        }
        
        return {
          success: true,
          message: `🤝 **BULK PURCHASE COORDINATION**\n\n${searchResults}\n\n*Analysis completed at ${new Date().toLocaleString('en-IN')}*`,
          data: {
            inputType,
            location,
            quantity,
            targetSavings,
            searchQuery,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date().toISOString()
        };
      }
    );
  }
});
