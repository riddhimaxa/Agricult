import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getLogger, logToolExecution } from "../../lib/agri-logger";

// ===== COMPREHENSIVE GOVERNMENT SCHEMES DATABASE =====
// Provides SPECIFIC, ACTIONABLE information about agricultural schemes
// NO generic "visit website" responses - only concrete details

interface SchemeDetails {
  name: string;
  status: 'Active' | 'Suspended' | 'Modified';
  eligibility: string[];
  benefits: {
    amount?: string;
    percentage?: string;
    description: string;
  };
  documents: string[];
  applicationProcess: string[];
  timeline: string;
  contactInfo: {
    phone?: string;
    email?: string;
    office: string;
  };
  recentUpdates: string[];
}

// Comprehensive schemes database with current information
const GOVERNMENT_SCHEMES: Record<string, SchemeDetails> = {
  'pm-kisan': {
    name: 'Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)',
    status: 'Active',
    eligibility: [
      'All landholding farmers (including sharecroppers)',
      'Land records in farmer\'s name',
      'Aadhaar card mandatory',
      'Bank account linked to Aadhaar'
    ],
    benefits: {
      amount: '₹6,000 per year',
      description: 'Direct cash transfer in 3 installments of ₹2,000 each (April-July, August-November, December-March)'
    },
    documents: [
      'Aadhaar card',
      'Bank account details',
      'Land ownership documents (Khatauni/Khasra)',
      'Mobile number for registration'
    ],
    applicationProcess: [
      '1. Visit PM-KISAN portal: pmkisan.gov.in',
      '2. Click "New Farmer Registration"',
      '3. Enter Aadhaar number and mobile number',
      '4. Fill farmer details and land information',
      '5. Upload required documents',
      '6. Submit application and note registration number',
      '7. Verification by local revenue officials (7-15 days)',
      '8. First installment credited within 30 days of approval'
    ],
    timeline: '15-30 days for approval and first payment',
    contactInfo: {
      phone: '155261 / 1800115526',
      email: 'pmkisan-ict@gov.in',
      office: 'District Agriculture Office or Common Service Center'
    },
    recentUpdates: [
      '16th installment released in February 2024',
      'eKYC mandatory for all beneficiaries',
      'Land verification through revenue records digitized'
    ]
  },
  
  'kcc': {
    name: 'Kisan Credit Card (KCC)',
    status: 'Active',
    eligibility: [
      'All farmers (individual/joint) with cultivable land',
      'Tenant farmers with valid tenancy agreement',
      'Self-Help Group members',
      'Sharecroppers with proper documentation'
    ],
    benefits: {
      amount: 'Up to ₹3 lakh at 7% interest (4% with prompt repayment)',
      description: 'Flexible credit for crop production, post-harvest expenses, and allied activities'
    },
    documents: [
      'Land ownership/tenancy documents',
      'Aadhaar card',
      'PAN card',
      'Bank account statements (6 months)',
      'Crop cultivation proof',
      'Income certificate'
    ],
    applicationProcess: [
      '1. Visit nearest bank branch (SBI, HDFC, ICICI, etc.)',
      '2. Fill KCC application form',
      '3. Submit required documents',
      '4. Bank verification and field inspection (3-7 days)',
      '5. Credit limit sanctioned based on land size and crop pattern',
      '6. KCC issued with RuPay debit card facility',
      '7. Credit available immediately after card activation'
    ],
    timeline: '7-15 days for processing and card issuance',
    contactInfo: {
      phone: 'Bank customer care numbers',
      office: 'Any participating bank branch or PACS'
    },
    recentUpdates: [
      'Interest subvention increased to 3% for prompt repayers',
      'Digital KCC applications now available',
      'Collateral-free loans up to ₹1.6 lakh'
    ]
  },

  'pmfby': {
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    status: 'Active',
    eligibility: [
      'All farmers growing notified crops',
      'Sharecroppers and tenant farmers',
      'Compulsory for loanee farmers',
      'Voluntary for non-loanee farmers'
    ],
    benefits: {
      percentage: 'Premium: 2% for Kharif, 1.5% for Rabi crops',
      description: 'Full sum insured for crop loss due to natural calamities, pests, diseases'
    },
    documents: [
      'Aadhaar card',
      'Bank account details',
      'Land records (Khatauni)',
      'Sowing certificate from Village Revenue Officer',
      'Previous year\'s harvest certificate'
    ],
    applicationProcess: [
      '1. Visit bank branch or insurance company office',
      '2. Fill crop insurance application form',
      '3. Submit land and crop details',
      '4. Pay farmer\'s premium share',
      '5. Get insurance certificate',
      '6. Report crop loss within 72 hours if occurs',
      '7. Claim settlement within 60 days of assessment'
    ],
    timeline: 'Enrollment: Before sowing season ends, Claims: 60 days',
    contactInfo: {
      phone: '14447',
      email: 'pmfby@gov.in',
      office: 'District Collector Office or participating banks'
    },
    recentUpdates: [
      'Technology integration for faster claim settlement',
      'Smartphone apps for crop loss reporting',
      'Weather-based insurance options added'
    ]
  },

  'soil-health-card': {
    name: 'Soil Health Card Scheme',
    status: 'Active',
    eligibility: [
      'All farmers with agricultural land',
      'No minimum land holding requirement',
      'Individual and institutional farmers'
    ],
    benefits: {
      description: 'Free soil testing and nutrient recommendations, fertilizer subsidy guidance'
    },
    documents: [
      'Land ownership documents',
      'Aadhaar card',
      'Mobile number for SMS updates'
    ],
    applicationProcess: [
      '1. Contact Village Level Worker (VLW) or Agriculture Extension Officer',
      '2. Provide land details and soil samples',
      '3. Soil testing at district laboratory (free)',
      '4. Receive Soil Health Card within 30 days',
      '5. Follow fertilizer recommendations for optimal yield'
    ],
    timeline: '30 days for soil testing and card issuance',
    contactInfo: {
      office: 'District Agriculture Office or Krishi Vigyan Kendra'
    },
    recentUpdates: [
      'Digital Soil Health Cards now available',
      'Mobile app for soil health monitoring',
      'Integration with fertilizer subsidy system'
    ]
  }
};

export const governmentSchemesDatabase = tool({
  name: "government_schemes_database",
  description: "Get SPECIFIC, ACTIONABLE details about government agricultural schemes - eligibility, amounts, documents, procedures, timelines",
  parameters: z.object({
    schemeQuery: z.string().describe("Scheme name or type (e.g., 'PM-KISAN', 'crop insurance', 'soil health', 'credit card')"),
    farmerProfile: z.object({
      landSize: z.number().nullable().describe("Land size in acres"),
      cropType: z.string().nullable().describe("Primary crop grown"),
      state: z.string().nullable().describe("State/location"),
      hasLoan: z.boolean().nullable().describe("Whether farmer has existing loans")
    }).nullable().describe("Farmer details for personalized scheme recommendations")
  }),
  execute: async ({ schemeQuery, farmerProfile }) => {
    return await logToolExecution(
      'governmentSchemesDatabase',
      'FINANCE',
      { schemeQuery, farmerProfile },
      async () => {
        const logger = getLogger();
        
        // 🔄 User feedback
        console.log(`🔍 Searching government schemes database for: "${schemeQuery}"`);
        
        // Normalize query for matching
        const normalizedQuery = schemeQuery.toLowerCase();
        
        // Find matching schemes
        const matchingSchemes: SchemeDetails[] = [];
        
        // Direct scheme matches
        if (normalizedQuery.includes('pm-kisan') || normalizedQuery.includes('kisan samman')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['pm-kisan']);
        }
        
        if (normalizedQuery.includes('kcc') || normalizedQuery.includes('credit card') || normalizedQuery.includes('kisan credit')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['kcc']);
        }
        
        if (normalizedQuery.includes('pmfby') || normalizedQuery.includes('crop insurance') || normalizedQuery.includes('fasal bima')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['pmfby']);
        }
        
        if (normalizedQuery.includes('soil health') || normalizedQuery.includes('soil card') || normalizedQuery.includes('soil test')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['soil-health-card']);
        }
        
        // Category-based matches
        if (normalizedQuery.includes('insurance') && matchingSchemes.length === 0) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['pmfby']);
        }
        
        if (normalizedQuery.includes('loan') || normalizedQuery.includes('credit')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['kcc']);
        }
        
        if (normalizedQuery.includes('subsidy') || normalizedQuery.includes('cash') || normalizedQuery.includes('money')) {
          matchingSchemes.push(GOVERNMENT_SCHEMES['pm-kisan']);
        }
        
        // If no specific matches, provide top 3 most relevant schemes
        if (matchingSchemes.length === 0) {
          matchingSchemes.push(
            GOVERNMENT_SCHEMES['pm-kisan'],
            GOVERNMENT_SCHEMES['kcc'],
            GOVERNMENT_SCHEMES['pmfby']
          );
        }
        
        // Format response with SPECIFIC, ACTIONABLE information
        let response = `📋 **GOVERNMENT SCHEMES INFORMATION**\n\n`;
        
        matchingSchemes.forEach((scheme, index) => {
          response += `## ${index + 1}. ${scheme.name}\n`;
          response += `**Status**: ${scheme.status}\n\n`;
          
          response += `**💰 BENEFITS**:\n`;
          if (scheme.benefits.amount) {
            response += `- Amount: ${scheme.benefits.amount}\n`;
          }
          if (scheme.benefits.percentage) {
            response += `- Rate: ${scheme.benefits.percentage}\n`;
          }
          response += `- Details: ${scheme.benefits.description}\n\n`;
          
          response += `**✅ ELIGIBILITY**:\n`;
          scheme.eligibility.forEach(criteria => {
            response += `- ${criteria}\n`;
          });
          response += `\n`;
          
          response += `**📄 REQUIRED DOCUMENTS**:\n`;
          scheme.documents.forEach(doc => {
            response += `- ${doc}\n`;
          });
          response += `\n`;
          
          response += `**📝 APPLICATION PROCESS**:\n`;
          scheme.applicationProcess.forEach(step => {
            response += `${step}\n`;
          });
          response += `\n`;
          
          response += `**⏱️ TIMELINE**: ${scheme.timeline}\n\n`;
          
          response += `**📞 CONTACT**:\n`;
          if (scheme.contactInfo.phone) {
            response += `- Phone: ${scheme.contactInfo.phone}\n`;
          }
          if (scheme.contactInfo.email) {
            response += `- Email: ${scheme.contactInfo.email}\n`;
          }
          response += `- Office: ${scheme.contactInfo.office}\n\n`;
          
          if (scheme.recentUpdates.length > 0) {
            response += `**🆕 RECENT UPDATES**:\n`;
            scheme.recentUpdates.forEach(update => {
              response += `- ${update}\n`;
            });
            response += `\n`;
          }
          
          response += `---\n\n`;
        });
        
        // Add personalized recommendations if farmer profile provided
        if (farmerProfile) {
          response += `## 🎯 PERSONALIZED RECOMMENDATIONS\n\n`;
          
          if (farmerProfile.landSize && farmerProfile.landSize > 0) {
            response += `Based on your ${farmerProfile.landSize} acres:\n`;
            response += `- PM-KISAN: You'll get ₹${farmerProfile.landSize * 6000} per year\n`;
            response += `- KCC: Credit limit up to ₹${Math.min(farmerProfile.landSize * 50000, 300000)}\n`;
          }
          
          if (farmerProfile.hasLoan) {
            response += `- PMFBY crop insurance is MANDATORY for loan holders\n`;
            response += `- KCC can consolidate your existing agricultural loans\n`;
          }
          
          if (farmerProfile.state) {
            response += `- Contact your ${farmerProfile.state} state agriculture department for state-specific schemes\n`;
          }
        }
        
        response += `\n**✅ NEXT STEPS**: Start with PM-KISAN registration (easiest), then apply for KCC for credit needs, and enroll in PMFBY for crop protection.`;
        
        logger.logSystem('Government schemes database query completed', {
          query: schemeQuery,
          schemesFound: matchingSchemes.length,
          hasPersonalization: !!farmerProfile
        });
        
        return {
          success: true,
          schemes: matchingSchemes,
          detailedInfo: response,
          query: schemeQuery,
          timestamp: new Date().toISOString(),
          source: "Government Schemes Database"
        };
      }
    );
  }
});
