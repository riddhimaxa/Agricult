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

// ===== SEED VARIETY ANALYZER =====
// Analyzes seed varieties and pricing from multiple suppliers
// Provides performance vs cost recommendations

export const seedVarietyAnalyzer = tool({
  name: "seed_variety_analyzer",
  description: "Analyze seed varieties and pricing for optimal crop selection and cost management",
  
  parameters: z.object({
    cropType: z.string().describe("Type of crop (wheat, rice, cotton, etc.)"),
    location: z.string().nullable().optional().describe("Location for regional variety recommendations"),
    season: z.string().nullable().optional().describe("Growing season (Kharif, Rabi, Zaid)"),
    budgetRange: z.string().nullable().optional().describe("Budget range per acre")
  }),
  
  execute: async ({ cropType, location, season, budgetRange }) => {
    return await logToolExecution(
      'seed_variety_analyzer',
      'AGRICULTURE',
      { cropType, location, season, budgetRange },
      async () => {
        logger.logSystem('Analyzing seed varieties', { cropType, location, season });
        
        // Build search query for GPT-5 web search
        let searchQuery = `best ${cropType} seed varieties with current prices in India`;
        
        if (location) {
          searchQuery += ` for ${location} region`;
        }
        
        if (season) {
          searchQuery += ` for ${season} season`;
        }
        
        if (budgetRange) {
          searchQuery += ` within budget range ${budgetRange}`;
        }
        
        searchQuery += ` from Mahyco, Syngenta, Bayer, UPL, Rasi Seeds, Kaveri Seeds with performance data, yield potential, disease resistance, and current market prices`;
        
        console.log(`Seed Variety Search Query: ${searchQuery}`);
        
        let searchResults: string | null = null;
        try {
          // Use GPT-5 web search for real-time seed variety data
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
          logger.logError('GPT-5 web search failed for seed varieties', 'AGRICULTURE', error as Error);
          
          // Fallback with basic recommendations
          const fallbackVarieties = {
            wheat: ['HD-2967', 'PBW-343', 'DBW-88', 'HD-3086'],
            rice: ['Pusa-44', 'IR-64', 'Swarna', 'MTU-7029'],
            cotton: ['Bollgard-II', 'RCH-659', 'Ajeet-155', 'MRC-7017'],
            maize: ['NK-6240', 'DKC-9108', 'P-3396', 'Kaveri-50'],
            soybean: ['JS-335', 'MACS-450', 'NRC-37', 'JS-9305']
          };
          
          const cropKey = cropType.toLowerCase();
          const varieties = fallbackVarieties[cropKey as keyof typeof fallbackVarieties] || ['Contact local dealer for varieties'];
          
          searchResults = `**SEED VARIETY RECOMMENDATIONS (Fallback)**\n\nTop varieties for ${cropType}:\n${varieties.map(v => `• ${v}`).join('\n')}\n\n*Note: Web search unavailable. Contact local agricultural extension officer for current prices and availability.*`;
        }
        
        return {
          success: true,
          message: `🌱 **SEED VARIETY ANALYSIS**\n\n${searchResults}\n\n*Analysis completed at ${new Date().toLocaleString('en-IN')}*`,
          data: {
            cropType,
            location,
            season,
            budgetRange,
            searchQuery,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date().toISOString()
        };
      }
    );
  }
});
