import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getLogger, logToolExecution } from "../../lib/agri-logger";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";

const logger = getLogger();

// Hardcoded government schemes database
const GOVERNMENT_SCHEMES = [
  {
    "name": "Pradhan Mantri Krishi Sinchai Yojana (PMKSY)",
    "benefit": "Provides subsidies for irrigation projects, drip irrigation, and efficient water use to improve farm productivity.",
    "eligibility": "All farmers, priority to small and marginal farmers.",
    "documents": ["Aadhaar Card", "Land Ownership Proof", "Bank Passbook"],
    "states": "All India",
    "link": "https://pmksy.gov.in",
    "notes": "Focuses on 'Har Khet Ko Pani' and water-use efficiency."
  },
  {
    "name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
    "benefit": "Direct income support of ₹6,000 per year in 3 installments.",
    "eligibility": "All small and marginal farmers with cultivable land (up to 2 hectares).",
    "documents": ["Aadhaar Card", "Land Record", "Bank Details"],
    "states": "All India",
    "link": "https://pmkisan.gov.in",
    "notes": "Central sector scheme; amount directly transferred to bank."
  },
  {
    "name": "National Food Security Mission (NFSM)",
    "benefit": "Support for seed distribution, machinery, and training to enhance food grain production.",
    "eligibility": "All farmers, special focus on rice, wheat, pulses, and coarse cereals growers.",
    "documents": ["Aadhaar", "Land Record", "Bank Passbook"],
    "states": "Implemented in 28 states including Maharashtra, MP, UP, Bihar, Punjab.",
    "link": "https://nfsm.gov.in",
    "notes": "Mission mode program."
  },
  {
    "name": "Paramparagat Krishi Vikas Yojana (PKVY)",
    "benefit": "Financial assistance for organic farming and certification.",
    "eligibility": "Farmers in clusters willing to adopt organic practices.",
    "documents": ["Aadhaar", "Land Ownership Proof", "Bank Details"],
    "states": "All India",
    "link": "https://pgsindia-ncof.gov.in",
    "notes": "Implemented under National Mission on Sustainable Agriculture."
  },
  {
    "name": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    "benefit": "Crop insurance against natural calamities, pests, and diseases.",
    "eligibility": "All farmers with insurable interest in notified crops.",
    "documents": ["Aadhaar", "Land Record", "Bank Account"],
    "states": "Implemented in 23 states (except a few like West Bengal).",
    "link": "https://pmfby.gov.in",
    "notes": "Premium 2% for Kharif, 1.5% for Rabi, 5% for horticulture."
  },
  {
    "name": "Soil Health Card Scheme",
    "benefit": "Provides soil health cards with recommendations for nutrient use.",
    "eligibility": "All farmers.",
    "documents": ["Aadhaar Card"],
    "states": "All India",
    "link": "https://soilhealth.dac.gov.in",
    "notes": "Lab-based soil analysis every 3 years."
  },
  {
    "name": "Sustainable Agriculture",
    "benefit": "Support for eco-friendly and climate-resilient farming practices.",
    "eligibility": "Farmers practicing low-chemical input farming.",
    "documents": ["Aadhaar", "Land Ownership Proof"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Part of NMSA (National Mission on Sustainable Agriculture)."
  },
  {
    "name": "National Mission on Edible Oils (NMEO - Oil Palm)",
    "benefit": "Financial support for oilseed & oil palm production.",
    "eligibility": "Farmers cultivating oilseeds and oil palm.",
    "documents": ["Aadhaar", "Land Record"],
    "states": "Andhra Pradesh, Telangana, Tamil Nadu, Kerala, NE states.",
    "link": "https://nmeo.dac.gov.in",
    "notes": "Focus on reducing import dependency."
  },
  {
    "name": "Rashtriya Krishi Vikas Yojana (RKVY-RAFTAAR)",
    "benefit": "Grants for agricultural innovation, start-ups, and infrastructure.",
    "eligibility": "Farmers, start-ups, entrepreneurs.",
    "documents": ["Aadhaar", "Proposal Document", "Bank Details"],
    "states": "All India (State-level implementation).",
    "link": "https://rkvy.nic.in",
    "notes": "Launched in 2007, revamped as RKVY-RAFTAAR."
  },
  {
    "name": "Agriculture Infrastructure Fund (AIF)",
    "benefit": "Credit at subsidized interest for warehouses, cold storage, processing units.",
    "eligibility": "Farmers, FPOs, agri-entrepreneurs, cooperatives.",
    "documents": ["Aadhaar", "Project Report", "Bank Documents"],
    "states": "All India",
    "link": "https://agriinfra.dac.gov.in",
    "notes": "10-year scheme with ₹1 lakh crore fund."
  },
  {
    "name": "National Agriculture Market (e-NAM)",
    "benefit": "Online trading platform for agricultural commodities.",
    "eligibility": "All registered farmers and traders.",
    "documents": ["Aadhaar", "Bank Account", "Mobile Number"],
    "states": "Implemented in 18 states and 3 UTs.",
    "link": "https://enam.gov.in",
    "notes": "PAN-India electronic trading platform."
  },
  {
    "name": "Sub-Mission on Agricultural Mechanization (SMAM)",
    "benefit": "Subsidies for purchase of tractors, power tillers, and farm machinery.",
    "eligibility": "All farmers, priority for SC/ST/women farmers.",
    "documents": ["Aadhaar", "Land Record", "Bank Account"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Mechanization support at individual and cluster level."
  },
  {
    "name": "Interest Subvention Scheme (ISS)",
    "benefit": "Short-term crop loans up to ₹3 lakhs at 4% interest.",
    "eligibility": "All farmers with Kisan Credit Card.",
    "documents": ["Aadhaar", "KCC", "Bank Details"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Implemented via NABARD and RBI."
  },
  {
    "name": "Mission for Integrated Development of Horticulture (MIDH)",
    "benefit": "Support for fruits, vegetables, flowers, spices cultivation.",
    "eligibility": "Horticulture farmers.",
    "documents": ["Aadhaar", "Land Record"],
    "states": "All India",
    "link": "https://midh.gov.in",
    "notes": "Includes NHM, HMNEH, NBM sub-missions."
  },
  {
    "name": "Group Accident Insurance Scheme for Farmers",
    "benefit": "Insurance coverage for accidental death/disability of farmers.",
    "eligibility": "All farmers enrolled via banks/cooperatives.",
    "documents": ["Aadhaar", "Bank Details"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Implemented by various state agencies."
  },
  {
    "name": "Kisan Credit Card (KCC)",
    "benefit": "Timely credit support for cultivation and allied activities.",
    "eligibility": "All farmers including fisheries and animal husbandry farmers.",
    "documents": ["Aadhaar", "Land Record", "Bank Account"],
    "states": "All India",
    "link": "https://pmkisan.gov.in",
    "notes": "Linked with PM-KISAN database."
  },
  {
    "name": "Rainfed Area Development (RAD)",
    "benefit": "Support for integrated farming in rainfed areas.",
    "eligibility": "Farmers in rainfed and drought-prone regions.",
    "documents": ["Aadhaar", "Land Record"],
    "states": "All rainfed states (MP, Maharashtra, Rajasthan, AP, etc.)",
    "link": "https://agricoop.nic.in",
    "notes": "Sub-mission under NMSA."
  },
  {
    "name": "Agri-Clinics and Agri-Business Centres (ACABC)",
    "benefit": "Financial support and training to agri-graduates to set up clinics/business.",
    "eligibility": "Agri graduates, diploma holders, agri-entrepreneurs.",
    "documents": ["Educational Certificates", "Aadhaar", "Bank Account"],
    "states": "All India",
    "link": "https://acabcmis.gov.in",
    "notes": "Implemented by MANAGE Hyderabad."
  },
  {
    "name": "Dairy Entrepreneurship Development Scheme (DEDS)",
    "benefit": "Subsidy for setting up dairy farms and allied activities.",
    "eligibility": "Farmers, entrepreneurs, NGOs, SHGs.",
    "documents": ["Aadhaar", "Land Record", "Bank Loan Papers"],
    "states": "All India",
    "link": "https://nabard.org",
    "notes": "Implemented by NABARD."
  },
  {
    "name": "Integrated Scheme for Agricultural Marketing (ISAM)",
    "benefit": "Support for marketing infrastructure including godowns, markets, cold chains.",
    "eligibility": "Farmers, FPOs, cooperatives.",
    "documents": ["Aadhaar", "Bank Account", "Project Report"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Umbrella scheme for marketing reforms."
  },
  {
    "name": "Agricultural Insurance (General)",
    "benefit": "Covers crops, assets, and livestock under insurance.",
    "eligibility": "All farmers opting for insurance schemes.",
    "documents": ["Aadhaar", "Bank Details", "Land Record"],
    "states": "All India",
    "link": "https://pmfby.gov.in",
    "notes": "Includes PMFBY and RWBCIS."
  },
  {
    "name": "Credit Facility for Farmers",
    "benefit": "Short and long-term loans at subsidized interest.",
    "eligibility": "All farmers.",
    "documents": ["Aadhaar", "Land Ownership Proof", "Bank Account"],
    "states": "All India",
    "link": "https://agricoop.nic.in",
    "notes": "Operates via cooperative banks and RRBs."
  },
  {
    "name": "KCC for Animal Husbandry & Fisheries",
    "benefit": "Working capital loans for dairy, poultry, fisheries farmers.",
    "eligibility": "Farmers engaged in allied sectors.",
    "documents": ["Aadhaar", "Bank Account", "Proof of Activity"],
    "states": "All India",
    "link": "https://pmkisan.gov.in",
    "notes": "Special extension of KCC."
  }
];

// DeepResearchMCP client setup
async function createMCPClient() {
  try {
    const url = new URL("https://server.smithery.ai/@ameeralns/DeepResearchMCP/mcp");
    url.searchParams.set("api_key", "9c751f3f-279e-4763-94ab-3d80d3b5a24e");
    const serverUrl = url.toString();
    
    const transport = new StreamableHTTPClientTransport(new URL(serverUrl));
    const client = new Client({
      name: "Aura Farming Agent",
      version: "1.0.0"
    });
    
    await client.connect(transport);
    return client;
  } catch (error) {
    logger.logError('Failed to create MCP client', 'AGRICULTURE', error as Error);
    return null;
  }
}

// Search for schemes using DeepResearchMCP
async function searchSchemesWithMCP(query: string, location?: string): Promise<string> {
  try {
    const client = await createMCPClient();
    if (!client) {
      throw new Error('MCP client initialization failed');
    }

    const tools = await client.listTools();
    const searchTool = (tools as unknown as any[]).find((t: any) => t.name === 'deep_research' || t.name === 'search');
    
    if (!searchTool) {
      throw new Error('Search tool not found in MCP server');
    }

    let searchQuery = `Indian government agricultural schemes ${query}`;
    if (location) {
      searchQuery += ` for ${location} state farmers`;
    }
    searchQuery += ` eligibility documents benefits application process 2024`;

    const result = await client.callTool(searchTool.name, {
      query: searchQuery
    } as any);

    return (result as any).content?.[0]?.text || 'No results found from web search';
  } catch (error) {
    logger.logError('MCP search failed', 'AGRICULTURE', error as Error);
    throw error;
  }
}

// ===== GOVERNMENT SCHEMES FINDER =====
// Finds relevant government schemes for farmers
// Uses hardcoded database + web search for comprehensive coverage

export const governmentSchemesFinder = tool({
  name: "government_schemes_finder",
  description: "Find relevant government agricultural schemes and subsidies for farmers with eligibility criteria and application process",
  
  parameters: z.object({
    schemeType: z.string().describe("Type of scheme needed (irrigation, insurance, credit, subsidy, etc.) or 'all' for general search"),
    location: z.string().nullable().optional().describe("State/region for location-specific schemes"),
    farmerCategory: z.string().nullable().optional().describe("Farmer category (small/marginal, SC/ST, women, etc.)"),
    cropType: z.string().nullable().optional().describe("Specific crop type if relevant")
  }),
  
  execute: async ({ schemeType, location, farmerCategory, cropType }) => {
    return await logToolExecution(
      'government_schemes_finder',
      'AGRICULTURE',
      { schemeType, location, farmerCategory, cropType },
      async () => {
        logger.logSystem('Finding government schemes', { schemeType, location, farmerCategory });
        
        // Search in hardcoded schemes first
        const matchingSchemes = GOVERNMENT_SCHEMES.filter(scheme => {
          const searchTerms = schemeType.toLowerCase();
          const schemeName = scheme.name.toLowerCase();
          const schemeBenefit = scheme.benefit.toLowerCase();
          const schemeNotes = scheme.notes.toLowerCase();
          
          // Check if scheme matches the search criteria
          if (searchTerms === 'all') return true;
          
          return schemeName.includes(searchTerms) || 
                 schemeBenefit.includes(searchTerms) || 
                 schemeNotes.includes(searchTerms) ||
                 (searchTerms.includes('credit') && (schemeName.includes('credit') || schemeName.includes('kcc') || schemeName.includes('loan'))) ||
                 (searchTerms.includes('insurance') && (schemeName.includes('insurance') || schemeName.includes('bima'))) ||
                 (searchTerms.includes('irrigation') && (schemeName.includes('irrigation') || schemeName.includes('sinchai'))) ||
                 (searchTerms.includes('subsidy') && schemeBenefit.includes('subsidy'));
        });

        let responseMessage = '';
        
        if (matchingSchemes.length > 0) {
          responseMessage = `🏛️ **GOVERNMENT SCHEMES FOUND**\n\n`;
          
          matchingSchemes.slice(0, 5).forEach((scheme, index) => {
            responseMessage += `**${index + 1}. ${scheme.name}**\n`;
            responseMessage += `💰 **Benefit**: ${scheme.benefit}\n`;
            responseMessage += `✅ **Eligibility**: ${scheme.eligibility}\n`;
            responseMessage += `📄 **Documents**: ${scheme.documents.join(', ')}\n`;
            responseMessage += `🗺️ **Coverage**: ${scheme.states}\n`;
            responseMessage += `🔗 **Link**: ${scheme.link}\n`;
            if (scheme.notes) {
              responseMessage += `📝 **Notes**: ${scheme.notes}\n`;
            }
            responseMessage += `\n`;
          });
          
          if (matchingSchemes.length > 5) {
            responseMessage += `*... and ${matchingSchemes.length - 5} more schemes available*\n\n`;
          }
        }
        
        // If no hardcoded schemes found or user wants comprehensive search, use MCP
        let webSearchResults = '';
        if (matchingSchemes.length === 0 || schemeType.toLowerCase().includes('latest') || schemeType.toLowerCase().includes('new')) {
          try {
            logger.logSystem('Searching for additional schemes via MCP', { schemeType });
            webSearchResults = await searchSchemesWithMCP(schemeType, location);
            
            if (webSearchResults && webSearchResults !== 'No results found from web search') {
              responseMessage += `\n🔍 **ADDITIONAL SCHEMES (Web Search)**\n\n${webSearchResults}\n\n`;
            }
          } catch (error) {
            logger.logError('Web search for schemes failed', 'AGRICULTURE', error as Error);
            if (matchingSchemes.length === 0) {
              responseMessage = `⚠️ **SCHEMES SEARCH**\n\nFound ${matchingSchemes.length} matching schemes in our database. Web search is currently unavailable.\n\n**Recommendation**: Visit your nearest Krishi Vigyan Kendra (KVK) or Agricultural Extension Office for the latest scheme information.\n\n**General Contact**: Call 1551 (Kisan Call Centre) for agricultural scheme guidance.`;
            }
          }
        }
        
        // Add location-specific guidance
        if (location) {
          responseMessage += `\n📍 **For ${location} farmers**: Contact your state agriculture department or district collector office for state-specific schemes and faster processing.\n`;
        }
        
        // Add category-specific guidance
        if (farmerCategory) {
          responseMessage += `\n👥 **For ${farmerCategory} farmers**: You may be eligible for additional benefits and priority processing under most schemes.\n`;
        }
        
        responseMessage += `\n*Information updated: ${new Date().toLocaleDateString('en-IN')}*`;
        
        return {
          success: true,
          message: responseMessage,
          data: {
            hardcodedMatches: matchingSchemes.length,
            searchQuery: schemeType,
            location,
            farmerCategory,
            cropType,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date().toISOString()
        };
      }
    );
  }
});
