#!/usr/bin/env node

// ===== REAL WEB SCRAPING MCP SERVER =====
// Uses Puppeteer + Cheerio for actual web content fetching
// Replaces the non-functional OpenAI "web_search" tool

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import { getLogger } from '../lib/agri-logger.js';

const logger = getLogger();

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  content?: string;
}

class WebScraperServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: "web-scraper",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
    this.setupErrorHandling();
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      logger.logError('MCP Web Scraper Server', 'GENERAL', error);
      console.error("[MCP Error]", error);
    };

    process.on("SIGINT", async () => {
      logger.logSystem('MCP Web Scraper Server shutting down');
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: "search_web",
            description: "Search the web for agricultural finance information using real web scraping",
            inputSchema: {
              type: "object",
              properties: {
                query: {
                  type: "string",
                  description: "Search query for web content"
                },
                maxResults: {
                  type: "number",
                  description: "Maximum number of results to return (default: 5)",
                  default: 5
                },
                includeContent: {
                  type: "boolean",
                  description: "Whether to fetch full page content (default: false)",
                  default: false
                }
              },
              required: ["query"]
            }
          },
          {
            name: "scrape_url",
            description: "Scrape content from a specific URL",
            inputSchema: {
              type: "object",
              properties: {
                url: {
                  type: "string",
                  description: "URL to scrape"
                },
                selector: {
                  type: "string",
                  description: "CSS selector to extract specific content (optional)"
                }
              },
              required: ["url"]
            }
          },
          {
            name: "scrape_government_schemes",
            description: "Scrape latest government agricultural finance schemes from official portals",
            inputSchema: {
              type: "object",
              properties: {
                schemeType: {
                  type: "string",
                  description: "Type of scheme (loan, subsidy, insurance, etc.)"
                },
                state: {
                  type: "string",
                  description: "State name for state-specific schemes (optional)"
                }
              },
              required: ["schemeType"]
            }
          }
        ]
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const startTime = Date.now();
      const toolLogId = logger.logToolCall(
        request.params.name,
        'FINANCE',
        request.params.arguments,
        startTime
      );

      try {
        switch (request.params.name) {
          case "search_web":
            const searchResult = await this.searchWeb(
              request.params.arguments?.query as string,
              request.params.arguments?.maxResults as number || 5,
              request.params.arguments?.includeContent as boolean || false
            );
            
            logger.logToolResult(
              toolLogId,
              'search_web',
              'FINANCE',
              searchResult,
              startTime,
              true
            );
            
            return { content: [{ type: "text", text: JSON.stringify(searchResult, null, 2) }] };

          case "scrape_url":
            const scrapeResult = await this.scrapeUrl(
              request.params.arguments?.url as string,
              request.params.arguments?.selector as string
            );
            
            logger.logToolResult(
              toolLogId,
              'scrape_url',
              'FINANCE',
              scrapeResult,
              startTime,
              true
            );
            
            return { content: [{ type: "text", text: JSON.stringify(scrapeResult, null, 2) }] };

          case "scrape_government_schemes":
            const schemesResult = await this.scrapeGovernmentSchemes(
              request.params.arguments?.schemeType as string,
              request.params.arguments?.state as string
            );
            
            logger.logToolResult(
              toolLogId,
              'scrape_government_schemes',
              'FINANCE',
              schemesResult,
              startTime,
              true
            );
            
            return { content: [{ type: "text", text: JSON.stringify(schemesResult, null, 2) }] };

          default:
            throw new Error(`Unknown tool: ${request.params.name}`);
        }
      } catch (error) {
        logger.logToolResult(
          toolLogId,
          request.params.name,
          'FINANCE',
          null,
          startTime,
          false,
          error instanceof Error ? error.message : 'Unknown error'
        );
        
        throw error;
      }
    });
  }

  private async searchWeb(query: string, maxResults: number, includeContent: boolean): Promise<WebSearchResult[]> {
    logger.logWebSearch(query, 'FINANCE', { maxResults, includeContent });
    
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    try {
      const page = await browser.newPage();
      
      // Search on DuckDuckGo (no API key required)
      const searchUrl = `https://duckduckgo.com/html/?q=${encodeURIComponent(query + ' site:rbi.org.in OR site:nabard.org OR site:sbi.co.in OR site:gov.in')}`;
      
      await page.goto(searchUrl, { waitUntil: 'networkidle2' });
      
      const results = await page.evaluate(() => {
        const searchResults: WebSearchResult[] = [];
        const resultElements = document.querySelectorAll('.result');
        
        resultElements.forEach((element, index) => {
          if (index >= 5) return; // Limit results
          
          const titleElement = element.querySelector('.result__title a');
          const snippetElement = element.querySelector('.result__snippet');
          
          if (titleElement && snippetElement) {
            searchResults.push({
              title: titleElement.textContent?.trim() || '',
              url: titleElement.getAttribute('href') || '',
              snippet: snippetElement.textContent?.trim() || ''
            });
          }
        });
        
        return searchResults;
      });

      // Optionally fetch full content for each result
      if (includeContent) {
        for (const result of results.slice(0, 3)) { // Limit to 3 for performance
          try {
            const contentPage = await browser.newPage();
            await contentPage.goto(result.url, { waitUntil: 'networkidle2', timeout: 10000 });
            
            const content = await contentPage.evaluate(() => {
              // Remove scripts, styles, and navigation
              const elementsToRemove = document.querySelectorAll('script, style, nav, header, footer, .nav, .menu');
              elementsToRemove.forEach(el => el.remove());
              
              // Get main content
              const mainContent = document.querySelector('main, .content, .main-content, article, .article');
              return mainContent?.textContent?.trim() || document.body.textContent?.trim() || '';
            });
            
            result.content = content.substring(0, 2000); // Limit content length
            await contentPage.close();
          } catch (error) {
            console.warn(`Failed to fetch content for ${result.url}:`, error);
          }
        }
      }

      return results;
    } finally {
      await browser.close();
    }
  }

  private async scrapeUrl(url: string, selector?: string): Promise<any> {
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    try {
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: 'networkidle2' });
      
      const content = await page.content();
      const $ = cheerio.load(content);
      
      if (selector) {
        const selectedContent = $(selector).text().trim();
        return { url, content: selectedContent };
      } else {
        // Remove unwanted elements
        $('script, style, nav, header, footer').remove();
        const mainContent = $('main, .content, .main-content, article').text().trim() || $('body').text().trim();
        return { url, content: mainContent.substring(0, 5000) };
      }
    } finally {
      await browser.close();
    }
  }

  private async scrapeGovernmentSchemes(schemeType: string, state?: string): Promise<any> {
    const urls = [
      'https://www.nabard.org/content1.aspx?id=2&catid=23&mid=530', // NABARD schemes
      'https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx', // RBI announcements
      'https://pmkisan.gov.in/', // PM-KISAN
      'https://www.india.gov.in/topics/agriculture' // Government agriculture portal
    ];

    const results = [];
    
    for (const url of urls) {
      try {
        const scraped = await this.scrapeUrl(url);
        results.push({
          source: url,
          content: scraped.content,
          relevantTo: schemeType,
          state: state || 'All India'
        });
      } catch (error) {
        console.warn(`Failed to scrape ${url}:`, error);
      }
    }

    return {
      schemeType,
      state: state || 'All India',
      sources: results,
      scrapedAt: new Date().toISOString()
    };
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    logger.logSystem('MCP Web Scraper Server started');
    console.error("MCP Web Scraper Server running on stdio");
  }
}

const server = new WebScraperServer();
server.run().catch(console.error);
