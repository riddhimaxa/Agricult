import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";
import { FinancialAdviceParams } from "../../../types/tools";

// Government APIs for real-time scheme data
const PM_KISAN_API_URL = 'https://pmkisan.gov.in/api';
const DBT_API_URL = 'https://dbtbharat.gov.in/api';
const AGRI_PORTAL_API_KEY = process.env.AGRI_PORTAL_API_KEY;
const AGRI_PORTAL_URL = 'https://farmer.gov.in/api';

// Remove all hardcoded scheme data - using APIs only


async function getFinancialSchemesWithAPI(topic: string): Promise<{
  schemes: any[];
  source: string;
}> {
  const topicLower = topic.toLowerCase();
  
  // Try PM-KISAN API for subsidy queries
  if (topicLower.includes('pm-kisan') || topicLower.includes('subsidy')) {
    try {
      const response = await fetch(`${PM_KISAN_API_URL}/schemes`);
      if (response.ok) {
        const data = await response.json();
        return {
          schemes: data.schemes || [],
          source: 'PM-KISAN API'
        };
      }
    } catch (error) {
      console.warn('PM-KISAN API failed:', error);
    }
  }
  
  // Try DBT Portal API for general schemes
  if (AGRI_PORTAL_API_KEY) {
    try {
      const response = await fetch(`${AGRI_PORTAL_URL}/schemes?category=agriculture&key=${AGRI_PORTAL_API_KEY}`);
      if (response.ok) {
        const data = await response.json();
        return {
          schemes: data.schemes || [],
          source: 'Agriculture Portal API'
        };
      }
    } catch (error) {
      console.warn('Agriculture Portal API failed:', error);
    }
  }
  
  // Try DBT API for general benefit schemes
  try {
    const response = await fetch(`${DBT_API_URL}/schemes?sector=agriculture`);
    if (response.ok) {
      const data = await response.json();
      return {
        schemes: data.schemes || [],
        source: 'DBT Portal API'
      };
    }
  } catch (error) {
    console.warn('DBT API failed:', error);
  }
  
  // If all APIs fail
  return {
    schemes: [],
    source: 'No API Available'
  };
}

export const getFinancialAdvice = tool({
  name: "getFinancialAdvice",
  description: "Get information about real government agricultural loans, subsidies, insurance schemes, and financial support programs",
  parameters: z.object({
    topic: z.string().min(1),
  }),
  execute: async ({ topic }: FinancialAdviceParams) => {
    const result = await getFinancialSchemesWithAPI(topic);
    
    if (result.source === 'No API Available') {
      return `**Financial Advisory Service Unavailable**\n\n` +
             `Unable to fetch current information about agricultural financial schemes for: ${topic}\n\n` +
             `**Required API Access:**\n` +
             `- PM-KISAN API for subsidy information\n` +
             `- DBT Portal API for benefit schemes\n` +
             `- AGRI_PORTAL_API_KEY for comprehensive scheme data\n\n` +
             `**Alternative Resources:**\n` +
             `- Visit pmkisan.gov.in for PM-KISAN scheme\n` +
             `- Check dbtbharat.gov.in for direct benefit transfers\n` +
             `- Contact your local agricultural extension officer\n` +
             `- Visit nearest Common Service Center (CSC)`;
    }
    
    let response = `**Agricultural Financial Schemes**\n\n`;
    response += `**Query:** ${topic}\n\n`;
    
    if (result.schemes.length > 0) {
      response += `**Available Schemes:**\n`;
      result.schemes.forEach((scheme, index) => {
        response += `${index + 1}. **${scheme.name || scheme.scheme_name || 'Unnamed Scheme'}**\n`;
        if (scheme.description) {
          response += `   Description: ${scheme.description}\n`;
        }
        if (scheme.benefit_amount || scheme.amount) {
          response += `   Benefit: ${scheme.benefit_amount || scheme.amount}\n`;
        }
        if (scheme.eligibility) {
          response += `   Eligibility: ${scheme.eligibility}\n`;
        }
        if (scheme.application_process) {
          response += `   How to Apply: ${scheme.application_process}\n`;
        }
        response += `\n`;
      });
    } else {
      response += `No specific schemes found for "${topic}".\n\n`;
      response += `**General Categories:**\n`;
      response += `- **Loans**: Kisan Credit Card, Agricultural Term Loans\n`;
      response += `- **Subsidies**: PM-KISAN, Soil Health Card, Organic Farming\n`;
      response += `- **Insurance**: PMFBY, Weather-based Insurance\n`;
      response += `- **Equipment**: Agricultural Mechanization Subsidies\n\n`;
    }
    
    response += `**Data Source:** ${result.source}\n\n`;
    response += `**Note:** For the most current information and application procedures, ` +
               `please visit the official government portals or contact your local agricultural office.`;
    
    return response;
  }
});
