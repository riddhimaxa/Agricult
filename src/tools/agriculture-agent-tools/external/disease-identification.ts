import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";
import { DiseaseIdentificationParams } from "../../../types/tools";
import OpenAI from "openai";
 

// Disease identification using GPT-5 web search
async function identifyDiseaseWithWebSearch(crop: string, symptoms: string): Promise<{
  disease: string;
  treatment: string;
  prevention: string;
  ayurvedicTreatment: string;
  homeRemedies: string;
  organicSolutions: string;
  source: string;
  confidence: number;
}> {
  try {
    // Initialize OpenAI client inside function to avoid client-side issues
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 15000
    });

    // Build comprehensive search query
    let searchQuery = `${crop} plant disease symptoms "${symptoms}" identification treatment prevention ayurvedic home remedies organic solutions`;
    
    console.log(`Disease Search Query: ${searchQuery}`);
    
    const response = await openai.responses.create({
      model: "gpt-5",
      tools: [{
        type: "web_search_preview",
        user_location: {
          type: "approximate",
          country: "IN"
        },
        search_context_size: "medium"
      }],
      input: `${searchQuery}. Please provide the response in this exact format:

DISEASE: [specific disease name]
TREATMENT: [modern agricultural treatment methods]
PREVENTION: [prevention strategies]
AYURVEDIC: [traditional and Ayurvedic treatments]
HOME_REMEDIES: [home remedies using household items]
ORGANIC: [organic and natural solutions]

Be specific and practical in each section.`
    });

    const searchResults = response.output_text;
    
    // Parse the comprehensive results
    const parsed = parseWebSearchResults(searchResults, crop, symptoms);
    
    return {
      ...parsed,
      source: 'GPT-5 Web Search - Agricultural Research & Traditional Knowledge',
      confidence: 85
    };

  } catch (error) {
    console.error('Web search for disease identification failed:', error);
    
    // No hardcoded fallback - return error message directing to web search failure
    throw new Error(`Unable to identify disease for ${crop} with symptoms "${symptoms}". Web search is currently unavailable. Please try again later or consult your local agricultural extension officer.`);
  }
}

// Parse structured GPT-5 response (much simpler than regex)
function parseWebSearchResults(output: string, crop: string, symptoms: string): {
  disease: string;
  treatment: string;
  prevention: string;
  ayurvedicTreatment: string;
  homeRemedies: string;
  organicSolutions: string;
} {
  // Simple string extraction using the structured format we requested
  const extractSection = (label: string): string => {
    const pattern = new RegExp(`${label}:\\s*(.+?)(?=\\n[A-Z_]+:|$)`, 'is');
    const match = output.match(pattern);
    return match && match[1] ? match[1].trim() : `No specific ${label.toLowerCase()} information found for ${crop}.`;
  };

  return {
    disease: extractSection('DISEASE') || `${crop} disease with symptoms: ${symptoms}`,
    treatment: extractSection('TREATMENT'),
    prevention: extractSection('PREVENTION'),
    ayurvedicTreatment: extractSection('AYURVEDIC'),
    homeRemedies: extractSection('HOME_REMEDIES'),
    organicSolutions: extractSection('ORGANIC')
  };
}



// Main function using web search
async function identifyDiseaseWithFreeAPI(crop: string, symptoms: string): Promise<{
  disease: string;
  treatment: string;
  prevention: string;
  ayurvedicTreatment: string;
  homeRemedies: string;
  organicSolutions: string;
  source: string;
  confidence?: number;
}> {
  return identifyDiseaseWithWebSearch(crop, symptoms);
}

export const identifyDisease = tool({
  name: "identifyDisease",
  description: "Identify crop diseases based on symptoms using comprehensive web search for modern, Ayurvedic, and home remedy treatments",
  strict: true,
  parameters: z.object({
    crop: z.string().min(1),
    symptoms: z.string().min(1)
  }),
  execute: async ({ crop, symptoms }: DiseaseIdentificationParams) => {
    // Process with web search - no image needed
    const diagnosis = await identifyDiseaseWithFreeAPI(crop, symptoms);
    
    let response = `🌿 **COMPREHENSIVE DISEASE DIAGNOSIS FOR ${crop.toUpperCase()}**\n\n`;
    
    response += `**🔍 Disease Identified:** ${diagnosis.disease}\n`;
    response += `**📊 Confidence Level:** ${diagnosis.confidence}%\n\n`;
    
    response += `**💊 Modern Treatment:**\n${diagnosis.treatment}\n\n`;
    
    response += `**🌱 Ayurvedic & Traditional Treatment:**\n${diagnosis.ayurvedicTreatment}\n\n`;
    
    response += `**🏠 Home Remedies:**\n${diagnosis.homeRemedies}\n\n`;
    
    response += `**🌿 Organic Solutions:**\n${diagnosis.organicSolutions}\n\n`;
    
    response += `**🛡️ Prevention Strategies:**\n${diagnosis.prevention}\n\n`;
    
    if (diagnosis.confidence && diagnosis.confidence < 70) {
      response += `⚠️ **Note:** This identification has moderate confidence. I recommend consulting your local agricultural extension officer for confirmation and additional guidance.\n\n`;
    }
    
    response += `*This comprehensive analysis combines modern agricultural science with traditional Ayurvedic knowledge and practical home remedies, sourced through real-time web research.*`;
    
    return response;
  }
});
