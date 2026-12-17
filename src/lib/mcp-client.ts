import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'child_process';

// ===== MCP CLIENT FOR AGRICULTURAL FINANCE SCRAPING =====
// Integrates web scraper MCP server with OpenAI SDK agents

export interface ScrapedFinanceData {
  url: string;
  title: string;
  content: string;
  lastUpdated: string;
  source: string;
  structured: {
    loanType?: string;
    schemeType?: string;
    bankName?: string;
    guidelines?: string[];
    eligibility?: string[];
    documents?: string[];
    procedures?: string[];
    schemes?: string[];
    benefits?: string[];
    application?: string[];
    interestRates?: string[];
    processingTime?: string[];
  };
}

class AgriFinanceMCPClient {
  private client: Client;
  private transport: StdioClientTransport | null = null;
  private isConnected = false;

  constructor() {
    this.client = new Client(
      {
        name: 'agri-finance-client',
        version: '1.0.0',
      },
      {
        capabilities: {},
      }
    );
  }

  async connect(): Promise<void> {
    if (this.isConnected) return;

    try {
      // Spawn the MCP server process
      const serverProcess = spawn('node', [
        './src/mcp-servers/agri-finance-scraper.js'
      ], {
        stdio: ['pipe', 'pipe', 'pipe'],
        cwd: process.cwd()
      });

      // Create transport using the spawned process
      this.transport = new StdioClientTransport({
        command: 'node',
        args: ['./src/mcp-servers/agri-finance-scraper.js']
      });

      // Connect to the server
      await this.client.connect(this.transport);
      this.isConnected = true;

      console.log('✅ Connected to Agricultural Finance MCP Server');
    } catch (error) {
      console.error('❌ Failed to connect to MCP server:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (!this.isConnected || !this.transport) return;

    try {
      await this.client.close();
      this.transport = null;
      this.isConnected = false;
      console.log('✅ Disconnected from MCP server');
    } catch (error) {
      console.error('❌ Error disconnecting from MCP server:', error);
    }
  }

  async scrapeRBIGuidelines(loanType: string): Promise<ScrapedFinanceData[]> {
    await this.ensureConnected();

    try {
      const result = await this.client.callTool({
        name: 'scrape_rbi_guidelines',
        arguments: { loanType }
      });

      return result.content as ScrapedFinanceData[];
    } catch (error) {
      console.error('❌ Error scraping RBI guidelines:', error);
      throw error;
    }
  }

  async scrapeNABARDSchemes(schemeType: string): Promise<ScrapedFinanceData[]> {
    await this.ensureConnected();

    try {
      const result = await this.client.callTool({
        name: 'scrape_nabard_schemes',
        arguments: { schemeType }
      });

      return result.content as ScrapedFinanceData[];
    } catch (error) {
      console.error('❌ Error scraping NABARD schemes:', error);
      throw error;
    }
  }

  async scrapeBankProcedures(bankName: string, loanType: string): Promise<ScrapedFinanceData[]> {
    await this.ensureConnected();

    try {
      const result = await this.client.callTool({
        name: 'scrape_bank_procedures',
        arguments: { bankName, loanType }
      });

      return result.content as ScrapedFinanceData[];
    } catch (error) {
      console.error('❌ Error scraping bank procedures:', error);
      throw error;
    }
  }

  async scrapeGovernmentPortals(portal: string): Promise<ScrapedFinanceData[]> {
    await this.ensureConnected();

    try {
      const result = await this.client.callTool({
        name: 'scrape_government_portals',
        arguments: { portal }
      });

      return result.content as ScrapedFinanceData[];
    } catch (error) {
      console.error('❌ Error scraping government portals:', error);
      throw error;
    }
  }

  private async ensureConnected(): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }
  }

  // Utility method to get comprehensive loan guidance
  async getComprehensiveLoanGuidance(params: {
    loanType: string;
    bankName?: string;
    includeGovernmentSchemes?: boolean;
  }): Promise<{
    rbiGuidelines: ScrapedFinanceData[];
    nabardSchemes?: ScrapedFinanceData[];
    bankProcedures?: ScrapedFinanceData[];
    governmentPortals?: ScrapedFinanceData[];
    summary: {
      totalSources: number;
      lastUpdated: string;
      coverageAreas: string[];
    };
  }> {
    const results: any = {
      summary: {
        totalSources: 0,
        lastUpdated: new Date().toISOString(),
        coverageAreas: []
      }
    };

    try {
      // Always get RBI guidelines
      results.rbiGuidelines = await this.scrapeRBIGuidelines(params.loanType);
      results.summary.totalSources++;
      results.summary.coverageAreas.push('RBI Guidelines');

      // Get NABARD schemes if requested
      if (params.includeGovernmentSchemes) {
        results.nabardSchemes = await this.scrapeNABARDSchemes('refinance');
        results.summary.totalSources++;
        results.summary.coverageAreas.push('NABARD Schemes');

        // Also get government portals
        results.governmentPortals = await this.scrapeGovernmentPortals('pm-kisan');
        results.summary.totalSources++;
        results.summary.coverageAreas.push('Government Portals');
      }

      // Get bank-specific procedures if bank specified
      if (params.bankName) {
        results.bankProcedures = await this.scrapeBankProcedures(params.bankName, params.loanType);
        results.summary.totalSources++;
        results.summary.coverageAreas.push(`${params.bankName.toUpperCase()} Procedures`);
      }

      return results;
    } catch (error) {
      console.error('❌ Error getting comprehensive loan guidance:', error);
      throw error;
    }
  }
}

// Singleton instance
let mcpClient: AgriFinanceMCPClient | null = null;

export function getMCPClient(): AgriFinanceMCPClient {
  if (!mcpClient) {
    mcpClient = new AgriFinanceMCPClient();
  }
  return mcpClient;
}

// Utility function for OpenAI agents to use
export async function getRealtimeFinanceData(params: {
  loanType: string;
  bankName?: string;
  includeGovernmentSchemes?: boolean;
}): Promise<string> {
  try {
    const client = getMCPClient();
    const data = await client.getComprehensiveLoanGuidance(params);

    // Format for OpenAI agents
    let formattedData = `# Real-time Agricultural Finance Data\n\n`;
    formattedData += `**Sources**: ${data.summary.coverageAreas.join(', ')}\n`;
    formattedData += `**Last Updated**: ${data.summary.lastUpdated}\n\n`;

    // RBI Guidelines
    if (data.rbiGuidelines?.length > 0) {
      formattedData += `## RBI Guidelines\n`;
      data.rbiGuidelines.forEach(item => {
        formattedData += `**Source**: ${item.source}\n`;
        formattedData += `**Eligibility**: ${item.structured.eligibility?.join(', ') || 'Not specified'}\n`;
        formattedData += `**Documents**: ${item.structured.documents?.join(', ') || 'Not specified'}\n`;
        formattedData += `**Procedures**: ${item.structured.procedures?.join(', ') || 'Not specified'}\n\n`;
      });
    }

    // Bank Procedures
    if (data.bankProcedures && data.bankProcedures.length > 0) {
      formattedData += `## Bank Procedures (${params.bankName?.toUpperCase()})\n`;
      data.bankProcedures.forEach(item => {
        formattedData += `**Interest Rates**: ${item.structured.interestRates?.join(', ') || 'Contact bank'}\n`;
        formattedData += `**Processing Time**: ${item.structured.processingTime?.join(', ') || 'Contact bank'}\n`;
        formattedData += `**Documents**: ${item.structured.documents?.join(', ') || 'Standard documents'}\n\n`;
      });
    }

    // NABARD Schemes
    if (data.nabardSchemes && data.nabardSchemes.length > 0) {
      formattedData += `## NABARD Schemes\n`;
      data.nabardSchemes.forEach(item => {
        formattedData += `**Available Schemes**: ${item.structured.schemes?.join(', ') || 'Multiple schemes available'}\n`;
        formattedData += `**Benefits**: ${item.structured.benefits?.join(', ') || 'Subsidized rates'}\n\n`;
      });
    }

    return formattedData;
  } catch (error) {
    console.error('❌ Error getting realtime finance data:', error);
    return `# Error: Unable to fetch real-time data\n\nUsing cached information. Please try again later.`;
  }
}
