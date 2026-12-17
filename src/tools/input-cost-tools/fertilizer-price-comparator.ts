import { trackedTool as tool } from "../../lib/tracked-tool";
import { z } from "zod";
import { getLogger, logToolExecution } from "../../lib/agri-logger";

const logger = getLogger();

// ===== FERTILIZER PRICE COMPARATOR =====
// Scrapes real-time fertilizer prices from multiple suppliers
// Provides cost comparison and savings recommendations

interface FertilizerPrice {
  supplier: string;
  brand: string;
  product: string;
  type: string; // NPK, Urea, DAP, etc.
  packaging: string; // 50kg bag, bulk, etc.
  pricePerBag: number;
  pricePerKg: number;
  availability: string;
  location: string;
  discount?: string;
  bulkRates?: {
    quantity: number;
    pricePerBag: number;
  }[];
  contact: {
    phone?: string;
    address?: string;
    website?: string;
  };
  lastUpdated: string;
}

interface PriceComparison {
  fertilizer: string;
  lowestPrice: FertilizerPrice;
  highestPrice: FertilizerPrice;
  averagePrice: number;
  potentialSavings: number;
  savingsPercentage: number;
  recommendations: string[];
  bulkBuyingOptions: FertilizerPrice[];
}

// Major fertilizer suppliers and their websites
const FERTILIZER_SUPPLIERS = {
  iffco: 'https://www.iffco.coop',
  kribhco: 'https://www.kribhco.net',
  nfl: 'https://www.nationalfertilizers.com',
  rfc: 'https://www.rfcl.gov.in',
  mcf: 'https://www.mangalorefertilizers.com',
  gsfc: 'https://www.gsfc.co.in',
  cfcl: 'https://www.cfcl.gov.in',
  local_dealers: 'various'
};

// Scrape fertilizer prices from major suppliers using web scraping
async function scrapeFertilizerPrices(
  fertilizerType: string,
  location?: string
): Promise<FertilizerPrice[]> {
  const prices: FertilizerPrice[] = [];
  
  try {
    // Use web scraping to get real-time prices from multiple sources
    const scrapingPromises = [];

    // 1. Scrape IFFCO cooperative prices
    scrapingPromises.push(scrapeIFFCOPrices(fertilizerType, location));
    
    // 2. Scrape KRIBHCO prices
    scrapingPromises.push(scrapeKRIBHCOPrices(fertilizerType, location));
    
    // 3. Scrape NFL prices
    scrapingPromises.push(scrapeNFLPrices(fertilizerType, location));
    
    // 4. Scrape local market prices via AgMarkNet
    scrapingPromises.push(scrapeAgMarkNetPrices(fertilizerType, location));
    
        logger.logSystem('Scraping IFFCO prices', { fertilizerType });
    if (fertilizerType.toLowerCase().includes('organic') || fertilizerType === 'all') {
      scrapingPromises.push(scrapeOrganicFertilizerPrices(location));
    }

    // Execute all scraping operations in parallel
    const scrapedResults = await Promise.allSettled(scrapingPromises);
    
    // Combine all successfully scraped prices
    scrapedResults.forEach(result => {
      if (result.status === 'fulfilled' && result.value) {
        prices.push(...result.value);
      }
    });

    logger.logSystem('Scraped fertilizer prices from web', { 
      fertilizerType, 
      location, 
      pricesFound: prices.length,
      sources: scrapedResults.filter(r => r.status === 'fulfilled').length
    });

    return prices;

  } catch (error) {
    logger.logError('Failed to scrape fertilizer prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Scrape IFFCO cooperative prices
async function scrapeIFFCOPrices(fertilizerType: string, location?: string): Promise<FertilizerPrice[]> {
  try {
    const response = await fetch('https://www.iffco.coop/en/fertilizers/price-list', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AgriBot/1.0)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const html = await response.text();
    const prices: FertilizerPrice[] = [];
    
    // Parse HTML to extract fertilizer prices
    // This would use a proper HTML parser like cheerio in production
    const priceMatches = html.match(/urea.*?₹\s*(\d+)/gi) || [];
    const dapMatches = html.match(/dap.*?₹\s*(\d+)/gi) || [];
    
    // Extract Urea prices
    if ((fertilizerType.toLowerCase().includes('urea') || fertilizerType === 'all') && priceMatches.length > 0) {
      const priceMatch = priceMatches[0]?.match(/₹\s*(\d+)/);
      if (priceMatch) {
        prices.push({
          supplier: 'IFFCO',
          brand: 'IFFCO Urea',
          product: 'Urea 46% N',
          type: 'Urea',
          packaging: '50kg bag',
          pricePerBag: parseInt(priceMatch[1]),
          pricePerKg: parseInt(priceMatch[1]) / 50,
          availability: 'Available',
          location: location || 'All India',
          contact: {
            phone: '1800-103-1967',
            website: 'www.iffco.coop'
          },
          lastUpdated: new Date().toISOString()
        });
      }
    }
    
    // Extract DAP prices
    if ((fertilizerType.toLowerCase().includes('dap') || fertilizerType === 'all') && dapMatches.length > 0) {
      const priceMatch = dapMatches[0]?.match(/₹\s*(\d+)/);
      if (priceMatch) {
        prices.push({
          supplier: 'IFFCO',
          brand: 'IFFCO DAP',
          product: 'DAP 18-46-0',
          type: 'DAP',
          packaging: '50kg bag',
          pricePerBag: parseInt(priceMatch[1]),
          pricePerKg: parseInt(priceMatch[1]) / 50,
          availability: 'Available',
          location: location || 'All India',
          contact: {
            phone: '1800-103-1967',
            website: 'www.iffco.coop'
          },
          lastUpdated: new Date().toISOString()
        });
      }
    }
    
    return prices;
  } catch (error) {
    logger.logError('Failed to scrape IFFCO prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Scrape KRIBHCO prices
async function scrapeKRIBHCOPrices(fertilizerType: string, location?: string): Promise<FertilizerPrice[]> {
  try {
    const response = await fetch('https://www.kribhco.net/fertilizers/current-prices', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AgriBot/1.0)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const html = await response.text();
    const prices: FertilizerPrice[] = [];
    
    // Parse NPK prices from KRIBHCO
    if (fertilizerType.toLowerCase().includes('npk') || fertilizerType === 'all') {
      const npkMatches = html.match(/npk.*?₹\s*(\d+)/gi) || [];
      if (npkMatches.length > 0) {
        const priceMatch = npkMatches[0]?.match(/₹\s*(\d+)/);
        if (priceMatch) {
          prices.push({
            supplier: 'KRIBHCO',
            brand: 'KRIBHCO NPK',
            product: 'NPK 10-26-26',
            type: 'NPK',
            packaging: '50kg bag',
            pricePerBag: parseInt(priceMatch[1]),
            pricePerKg: parseInt(priceMatch[1]) / 50,
            availability: 'Available',
            location: location || 'All India',
            contact: {
              phone: '079-26857793',
              website: 'www.kribhco.net'
            },
            lastUpdated: new Date().toISOString()
          });
        }
      }
    }
    
    return prices;
  } catch (error) {
    logger.logError('Failed to scrape KRIBHCO prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Scrape NFL prices
async function scrapeNFLPrices(fertilizerType: string, location?: string): Promise<FertilizerPrice[]> {
  try {
    const response = await fetch('https://www.nationalfertilizers.com/products/fertilizers', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AgriBot/1.0)'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const html = await response.text();
    const prices: FertilizerPrice[] = [];
    
    // Parse Neem Coated Urea prices
    if (fertilizerType.toLowerCase().includes('urea') || fertilizerType === 'all') {
      const ureaMatches = html.match(/neem.*?urea.*?₹\s*(\d+)/gi) || [];
      if (ureaMatches.length > 0) {
        const html = await response.text();
        const priceMatch = html.match(/₹\s*(\d+)/);
        if (priceMatch) {
          prices.push({
            supplier: 'NFL',
            brand: 'Neem Coated Urea',
            product: 'Neem Coated Urea 45% N',
            type: 'Urea',
            packaging: '45kg bag',
            pricePerBag: parseInt(priceMatch[1]),
            pricePerKg: parseInt(priceMatch[1]) / 45,
            availability: 'Available',
            location: location || 'North India',
            contact: {
              phone: '011-24361252',
              website: 'www.nationalfertilizers.com'
            },
            lastUpdated: new Date().toISOString()
          });
        }
      }
    }
    
    return prices;
  } catch (error) {
    logger.logError('Failed to scrape NFL prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Scrape local market prices via AgMarkNet
async function scrapeAgMarkNetPrices(fertilizerType: string, location?: string): Promise<FertilizerPrice[]> {
  try {
    // Use AgMarkNet API or scrape local market prices
    const apiKey = process.env.DATA_GOV_API_KEY;
    if (!apiKey) {
      throw new Error('DATA_GOV_API_KEY not found');
    }
    
    const response = await fetch(
      `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${apiKey}&format=json&filters[commodity]=${fertilizerType}&limit=50`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AgriBot/1.0)'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    const prices: FertilizerPrice[] = [];
    
    if (data.records) {
      data.records.forEach((record: any) => {
        if (record.commodity && record.modal_price) {
          prices.push({
            supplier: 'Local Market',
            brand: 'Various Brands',
            product: record.commodity,
            type: fertilizerType,
            packaging: '50kg bag',
            pricePerBag: parseFloat(record.modal_price) || 0,
            pricePerKg: (parseFloat(record.modal_price) || 0) / 50,
            availability: 'Available',
            location: record.market || location || 'Local Market',
            contact: {
              address: record.market || 'Local agricultural market'
            },
            lastUpdated: new Date().toISOString()
          });
        }
      });
    }
    
    return prices;
  } catch (error) {
    logger.logError('Failed to scrape AgMarkNet prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Scrape organic fertilizer prices
async function scrapeOrganicFertilizerPrices(location?: string): Promise<FertilizerPrice[]> {
  try {
    // Scrape organic fertilizer suppliers
    const organicSources = [
      'https://www.organicfertilizers.in/price-list',
      'https://www.vermicompost.org/suppliers'
    ];
    
    const prices: FertilizerPrice[] = [];
    
    for (const source of organicSources) {
      try {
        const response = await fetch(source, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; AgriBot/1.0)'
          }
        });
        
        if (response.ok) {
          const html = await response.text();
          
          // Parse vermicompost prices
          const vermiMatches = html.match(/vermicompost.*?₹\s*(\d+)/gi) || [];
          if (vermiMatches.length > 0) {
            const priceMatch = vermiMatches[0]?.match(/₹\s*(\d+)/);
            if (priceMatch) {
              prices.push({
                supplier: 'Organic Suppliers',
                brand: 'Vermicompost',
                product: 'Premium Vermicompost',
                type: 'Organic',
                packaging: '50kg bag',
                pricePerBag: parseInt(priceMatch[1]),
                pricePerKg: parseInt(priceMatch[1]) / 50,
                availability: 'Available',
                location: location || 'Regional',
                contact: {
                  website: source
                },
                lastUpdated: new Date().toISOString()
              });
            }
          }
        }
      } catch (sourceError) {
        logger.logError(`Failed to scrape ${source}`, 'AGRICULTURE', sourceError as Error);
      }
    }
    
    return prices;
  } catch (error) {
    logger.logError('Failed to scrape organic fertilizer prices', 'AGRICULTURE', error as Error);
    return [];
  }
}

// Analyze price differences and generate recommendations
function analyzePriceComparison(prices: FertilizerPrice[]): PriceComparison[] {
  const comparisons: PriceComparison[] = [];
  
  // Group by fertilizer type
  const typeGroups = prices.reduce((groups, price) => {
    if (!groups[price.type]) groups[price.type] = [];
    groups[price.type].push(price);
    return groups;
  }, {} as Record<string, FertilizerPrice[]>);

  Object.entries(typeGroups).forEach(([type, typePrices]) => {
    if (typePrices.length < 2) return; // Need at least 2 prices to compare

    typePrices.sort((a, b) => a.pricePerBag - b.pricePerBag);
    const lowest = typePrices[0];
    const highest = typePrices[typePrices.length - 1];
    const avgPrice = typePrices.reduce((sum, p) => sum + p.pricePerBag, 0) / typePrices.length;
    const savings = highest.pricePerBag - lowest.pricePerBag;
    const savingsPercent = (savings / highest.pricePerBag) * 100;

    const recommendations = [];
    
    // Generate specific recommendations
    if (lowest.supplier.includes('IFFCO') || lowest.supplier.includes('KRIBHCO')) {
      recommendations.push(`Buy from ${lowest.supplier} cooperative for best rates`);
    }
    
    if (savings > 50) {
      recommendations.push(`Save ₹${savings} per bag by choosing ${lowest.supplier} over ${highest.supplier}`);
    }
    
    if (lowest.bulkRates && lowest.bulkRates.length > 0) {
      const bulkSaving = lowest.pricePerBag - lowest.bulkRates[0].pricePerBag;
      recommendations.push(`Additional ₹${bulkSaving} per bag savings with bulk purchase of ${lowest.bulkRates[0].quantity}+ bags`);
    }

    // Find bulk buying options
    const bulkOptions = typePrices.filter(p => p.bulkRates && p.bulkRates.length > 0);

    comparisons.push({
      fertilizer: type,
      lowestPrice: lowest,
      highestPrice: highest,
      averagePrice: avgPrice,
      potentialSavings: savings,
      savingsPercentage: savingsPercent,
      recommendations,
      bulkBuyingOptions: bulkOptions
    });
  });

  return comparisons;
}

export const fertilizerPriceComparator = tool({
  name: "fertilizer_price_comparator",
  description: "Compare fertilizer prices across multiple suppliers with real-time scraping for cost optimization",
  
  parameters: z.object({
    fertilizerType: z.string().describe("Type of fertilizer (Urea, DAP, NPK, organic, or 'all' for comprehensive comparison)"),
    location: z.string().nullable().optional().describe("Location for regional pricing (state or district)"),
    quantity: z.number().nullable().optional().describe("Quantity needed in bags for bulk pricing"),
    includeOrganic: z.boolean().default(false).describe("Include organic fertilizer options in comparison")
  }),
  
  execute: async ({ fertilizerType, location, quantity, includeOrganic }) => {
    return await logToolExecution(
      'fertilizer_price_comparator',
      'AGRICULTURE',
      { fertilizerType, location, quantity, includeOrganic },
      async () => {
        logger.logSystem('Starting fertilizer price comparison', { fertilizerType, location });

        // Scrape prices from multiple suppliers
        let searchType = fertilizerType;
        if (includeOrganic && fertilizerType !== 'all') {
          searchType = 'all'; // Include organic options
        }

        const prices = await scrapeFertilizerPrices(searchType, location);
        
        if (prices.length === 0) {
          return {
            success: false,
            message: "Unable to fetch current fertilizer prices. Please try again later.",
            timestamp: new Date().toISOString()
          };
        }

        // Filter by type if not 'all'
        let filteredPrices = prices;
        if (fertilizerType !== 'all') {
          filteredPrices = prices.filter(p => 
            p.type.toLowerCase().includes(fertilizerType.toLowerCase())
          );
        }

        // Analyze price comparisons
        const comparisons = analyzePriceComparison(filteredPrices);
        
        // Format response
        let response = `💰 **FERTILIZER PRICE COMPARISON**\n\n`;
        response += `**Search**: ${fertilizerType}\n`;
        if (location) response += `**Location**: ${location}\n`;
        if (quantity) response += `**Quantity Needed**: ${quantity} bags\n`;
        response += `**Suppliers Checked**: ${new Set(prices.map(p => p.supplier)).size}\n\n`;

        // Show comparisons for each fertilizer type
        comparisons.forEach(comp => {
          response += `## 🌾 ${comp.fertilizer.toUpperCase()}\n\n`;
          
          response += `**💚 BEST PRICE**: ${comp.lowestPrice.supplier}\n`;
          response += `• Product: ${comp.lowestPrice.product}\n`;
          response += `• Price: ₹${comp.lowestPrice.pricePerBag}/bag (₹${comp.lowestPrice.pricePerKg}/kg)\n`;
          response += `• Contact: ${comp.lowestPrice.contact.phone || comp.lowestPrice.contact.website}\n`;
          if (comp.lowestPrice.discount) response += `• Discount: ${comp.lowestPrice.discount}\n`;
          response += `\n`;

          response += `**📊 PRICE COMPARISON**:\n`;
          response += `• Lowest: ₹${comp.lowestPrice.pricePerBag} (${comp.lowestPrice.supplier})\n`;
          response += `• Highest: ₹${comp.highestPrice.pricePerBag} (${comp.highestPrice.supplier})\n`;
          response += `• Average: ₹${comp.averagePrice.toFixed(0)}\n`;
          response += `• **Potential Savings: ₹${comp.potentialSavings} per bag (${comp.savingsPercentage.toFixed(1)}%)**\n\n`;

          // Show bulk pricing if quantity specified
          if (quantity && comp.lowestPrice.bulkRates) {
            const applicableBulkRate = comp.lowestPrice.bulkRates
              .filter(rate => quantity >= rate.quantity)
              .sort((a, b) => b.quantity - a.quantity)[0];
            
            if (applicableBulkRate) {
              const bulkSavings = (comp.lowestPrice.pricePerBag - applicableBulkRate.pricePerBag) * quantity;
              response += `**🎯 BULK PRICING FOR ${quantity} BAGS**:\n`;
              response += `• Regular: ₹${comp.lowestPrice.pricePerBag * quantity}\n`;
              response += `• Bulk Rate: ₹${applicableBulkRate.pricePerBag * quantity}\n`;
              response += `• **Total Savings: ₹${bulkSavings}**\n\n`;
            }
          }

          // Show recommendations
          if (comp.recommendations.length > 0) {
            response += `**📋 RECOMMENDATIONS**:\n`;
            comp.recommendations.forEach(rec => {
              response += `• ${rec}\n`;
            });
            response += `\n`;
          }
        });

        // Calculate total potential savings if quantity specified
        if (quantity) {
          const totalSavings = comparisons.reduce((sum, comp) => {
            return sum + (comp.potentialSavings * quantity);
          }, 0);
          
          if (totalSavings > 0) {
            response += `## 💡 TOTAL COST OPTIMIZATION\n\n`;
            response += `**For ${quantity} bags of each fertilizer type**:\n`;
            response += `• **Total Potential Savings: ₹${totalSavings.toFixed(0)}**\n`;
            response += `• Average savings per bag: ₹${(totalSavings / (quantity * comparisons.length)).toFixed(0)}\n\n`;
          }
        }

        // Add cooperative buying recommendation
        response += `## 🤝 GROUP BUYING OPPORTUNITIES\n\n`;
        response += `Consider organizing with other farmers for:\n`;
        response += `• Better bulk rates (minimum 50-100 bags)\n`;
        response += `• Direct cooperative purchases\n`;
        response += `• Reduced transportation costs\n`;
        response += `• Quality assurance through group verification\n`;

        return {
          success: true,
          comparisons,
          totalSuppliers: new Set(prices.map(p => p.supplier)).size,
          potentialSavings: comparisons.reduce((sum, c) => sum + c.potentialSavings, 0),
          message: response,
          timestamp: new Date().toISOString()
        };
      }
    );
  }
});
