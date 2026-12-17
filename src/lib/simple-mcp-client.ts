// ===== SIMPLIFIED MCP WEB SCRAPER FOR AGRICULTURAL FINANCE =====
// Real-time scraping without complex MCP server setup
// Direct integration with OpenAI SDK agents

import * as cheerio from 'cheerio';

export interface ScrapedFinanceData {
  source: string;
  title: string;
  content: string;
  lastUpdated: string;
  structured: {
    eligibility?: string[];
    documents?: string[];
    procedures?: string[];
    interestRates?: string[];
    schemes?: string[];
  };
}

class SimpleFinanceScraper {
  
  async scrapeRBIGuidelines(loanType: string): Promise<ScrapedFinanceData> {
    try {
      const url = 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12799';
      const response = await fetch(url);
      const html = await response.text();
      const $ = cheerio.load(html);
      
      const content = $('.content, .main-content, .circular-content').text().trim();
      
      return {
        source: 'RBI Master Circulars',
        title: 'Priority Sector Lending Guidelines',
        content: content.substring(0, 1000), // Limit content
        lastUpdated: new Date().toISOString(),
        structured: {
          eligibility: this.extractEligibility(content),
          documents: this.extractDocuments(content),
          procedures: this.extractProcedures(content)
        }
      };
    } catch (error) {
      console.error('❌ RBI scraping failed:', error);
      return this.getFallbackRBIData(loanType);
    }
  }

  async scrapeSBIProcedures(loanType: string): Promise<ScrapedFinanceData> {
    try {
      const url = 'https://sbi.co.in/web/agri-rural/agriculture-banking/crop-loan';
      const response = await fetch(url);
      const html = await response.text();
      const $ = cheerio.load(html);
      
      const content = $('.loan-details, .content, .main-content').text().trim();
      
      return {
        source: 'SBI Official Website',
        title: 'SBI Agricultural Loan Procedures',
        content: content.substring(0, 1000),
        lastUpdated: new Date().toISOString(),
        structured: {
          procedures: this.extractProcedures(content),
          documents: this.extractDocuments(content),
          interestRates: this.extractInterestRates(content)
        }
      };
    } catch (error) {
      console.error('❌ SBI scraping failed:', error);
      return this.getFallbackSBIData(loanType);
    }
  }

  async scrapeNABARDSchemes(): Promise<ScrapedFinanceData> {
    try {
      const url = 'https://www.nabard.org/content1.aspx?id=23&catid=23&mid=530';
      const response = await fetch(url);
      const html = await response.text();
      const $ = cheerio.load(html);
      
      const content = $('.content, .scheme-details, .main-content').text().trim();
      
      return {
        source: 'NABARD Official Website',
        title: 'Government Sponsored Schemes',
        content: content.substring(0, 1000),
        lastUpdated: new Date().toISOString(),
        structured: {
          schemes: this.extractSchemes(content),
          eligibility: this.extractEligibility(content),
          procedures: this.extractProcedures(content)
        }
      };
    } catch (error) {
      console.error('❌ NABARD scraping failed:', error);
      return this.getFallbackNABARDData();
    }
  }

  // Helper extraction methods
  private extractEligibility(text: string): string[] {
    const eligibilityPattern = /(?:eligibility|eligible)[:\s]+(.*?)(?=\n|$)/gi;
    const eligibility = [];
    let match;
    while ((match = eligibilityPattern.exec(text)) !== null) {
      eligibility.push(match[1].trim());
    }
    return eligibility.slice(0, 5);
  }

  private extractDocuments(text: string): string[] {
    const docPattern = /(?:document|required|submit)[:\s]+(.*?)(?=\n|$)/gi;
    const documents = [];
    let match;
    while ((match = docPattern.exec(text)) !== null) {
      documents.push(match[1].trim());
    }
    return documents.slice(0, 8);
  }

  private extractProcedures(text: string): string[] {
    const procPattern = /(?:step|procedure|process)[:\s]+(.*?)(?=\n|$)/gi;
    const procedures = [];
    let match;
    while ((match = procPattern.exec(text)) !== null) {
      procedures.push(match[1].trim());
    }
    return procedures.slice(0, 6);
  }

  private extractInterestRates(text: string): string[] {
    const ratePattern = /(?:interest|rate|%)[:\s]+(.*?)(?=\n|$)/gi;
    const rates = [];
    let match;
    while ((match = ratePattern.exec(text)) !== null) {
      rates.push(match[1].trim());
    }
    return rates.slice(0, 3);
  }

  private extractSchemes(text: string): string[] {
    const schemePattern = /(?:scheme|program)[:\s]+(.*?)(?=\n|$)/gi;
    const schemes = [];
    let match;
    while ((match = schemePattern.exec(text)) !== null) {
      schemes.push(match[1].trim());
    }
    return schemes.slice(0, 5);
  }

  // Fallback data methods
  private getFallbackRBIData(loanType: string): ScrapedFinanceData {
    return {
      source: 'RBI Guidelines (Cached)',
      title: 'Priority Sector Lending Guidelines',
      content: 'Fallback RBI guidelines for agricultural lending',
      lastUpdated: new Date().toISOString(),
      structured: {
        eligibility: ['Farmers with valid land records', 'Agricultural activities', 'Valid KYC documents'],
        documents: ['Land records', 'Aadhaar Card', 'PAN Card', 'Bank statements'],
        procedures: ['Visit bank branch', 'Submit application', 'Document verification', 'Loan approval']
      }
    };
  }

  private getFallbackSBIData(loanType: string): ScrapedFinanceData {
    return {
      source: 'SBI Procedures (Cached)',
      title: 'SBI Agricultural Loan Procedures',
      content: 'Fallback SBI loan procedures',
      lastUpdated: new Date().toISOString(),
      structured: {
        procedures: ['Online application', 'Document submission', 'Field verification', 'Approval'],
        documents: ['Application form', 'Land documents', 'Income proof', 'Identity proof'],
        interestRates: ['7-9% for crop loans', '8-10% for term loans']
      }
    };
  }

  private getFallbackNABARDData(): ScrapedFinanceData {
    return {
      source: 'NABARD Schemes (Cached)',
      title: 'Government Sponsored Schemes',
      content: 'Fallback NABARD scheme information',
      lastUpdated: new Date().toISOString(),
      structured: {
        schemes: ['Interest Subvention Scheme', 'Kisan Credit Card', 'PMFBY'],
        eligibility: ['Small and marginal farmers', 'Valid land ownership', 'Agricultural activities'],
        procedures: ['Apply through banks', 'Submit required documents', 'Verification process']
      }
    };
  }

  // Main method for comprehensive data
  async getComprehensiveLoanData(params: {
    loanType: string;
    bankName?: string;
    includeGovernmentSchemes?: boolean;
  }): Promise<{
    rbiData: ScrapedFinanceData;
    bankData?: ScrapedFinanceData;
    nabardData?: ScrapedFinanceData;
    summary: string;
  }> {
    const results: any = {};

    // Always get RBI data
    results.rbiData = await this.scrapeRBIGuidelines(params.loanType);

    // Get bank data if specified
    if (params.bankName?.toLowerCase() === 'sbi') {
      results.bankData = await this.scrapeSBIProcedures(params.loanType);
    }

    // Get NABARD data if requested
    if (params.includeGovernmentSchemes) {
      results.nabardData = await this.scrapeNABARDSchemes();
    }

    // Create summary
    results.summary = this.createDataSummary(results);

    return results;
  }

  private createDataSummary(data: any): string {
    let summary = `# 🚀 Real-time Agricultural Finance Data\n\n`;
    summary += `**Last Updated**: ${new Date().toISOString()}\n`;
    summary += `**Sources**: ${data.rbiData.source}`;
    
    if (data.bankData) summary += `, ${data.bankData.source}`;
    if (data.nabardData) summary += `, ${data.nabardData.source}`;
    
    summary += `\n\n## Key Information:\n`;
    summary += `- **Eligibility**: ${data.rbiData.structured.eligibility?.join(', ') || 'Standard eligibility criteria'}\n`;
    summary += `- **Documents**: ${data.rbiData.structured.documents?.join(', ') || 'Standard documents required'}\n`;
    summary += `- **Procedures**: ${data.rbiData.structured.procedures?.join(', ') || 'Standard loan procedures'}\n`;
    
    if (data.bankData?.structured.interestRates) {
      summary += `- **Interest Rates**: ${data.bankData.structured.interestRates.join(', ')}\n`;
    }
    
    if (data.nabardData?.structured.schemes) {
      summary += `- **Government Schemes**: ${data.nabardData.structured.schemes.join(', ')}\n`;
    }

    return summary;
  }
}

// Singleton instance
let scraper: SimpleFinanceScraper | null = null;

export function getFinanceScraper(): SimpleFinanceScraper {
  if (!scraper) {
    scraper = new SimpleFinanceScraper();
  }
  return scraper;
}

// Utility function for OpenAI agents
export async function getRealtimeFinanceData(params: {
  loanType: string;
  bankName?: string;
  includeGovernmentSchemes?: boolean;
}): Promise<string> {
  try {
    const scraper = getFinanceScraper();
    const data = await scraper.getComprehensiveLoanData(params);
    return data.summary;
  } catch (error) {
    console.error('❌ Error getting realtime finance data:', error);
    return `# Error: Unable to fetch real-time data\n\nUsing cached information. Please try again later.`;
  }
}
