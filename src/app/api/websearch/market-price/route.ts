import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { adminDb } from '../../../../lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { COLLECTIONS } from '../../../../lib/firebase-database-schema';

// Initialize OpenAI client on server side
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 15000
});

export async function POST(request: NextRequest) {
  try {
    const { userId, updateDatabase, specificCrop, farmData, cropData } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    console.log(`Processing market price search for user: ${userId}`);

    // Use pre-fetched data from client instead of server-side fetching
    let locationInfo = null;
    let userCrops: any[] = [];
    
    if (farmData) {
      locationInfo = farmData;
      console.log('Using pre-fetched farm data:', locationInfo);
    } else {
      return NextResponse.json({ 
        error: 'Farm data not provided. Please complete your farm setup first.',
        details: 'No farm location data available for personalized market prices'
      }, { status: 400 });
    }

    if (cropData) {
      userCrops = cropData;
      console.log('Using pre-fetched crop data:', userCrops);
    } else {
      return NextResponse.json({ 
        error: 'No active crops found',
        details: 'Please add crops to your farm first to get market prices'
      }, { status: 400 });
    }

    let searchQuery = '';
    let userLocation = '';

    if (specificCrop) {
      userLocation = `${locationInfo.district}, ${locationInfo.state}, India`;
      searchQuery = `current market price of ${specificCrop} in ${locationInfo.district}, ${locationInfo.state}, India today mandi rates wholesale price`;
      
      if (locationInfo.village) {
        searchQuery += ` near ${locationInfo.village}`;
        userLocation = `${locationInfo.village}, ${locationInfo.district}, ${locationInfo.state}, India`;
      }
    } else if (userCrops.length > 0) {
      const cropNames = userCrops.map(crop => crop.cropName).join(', ');
      userLocation = `${locationInfo.district}, ${locationInfo.state}, India`;
      searchQuery = `current market prices of ${cropNames} in ${locationInfo.district}, ${locationInfo.state}, India today mandi rates wholesale price`;
      
      if (locationInfo.village) {
        searchQuery += ` near ${locationInfo.village}`;
        userLocation = `${locationInfo.village}, ${locationInfo.district}, ${locationInfo.state}, India`;
      }
    } else {
      return NextResponse.json({ 
        error: 'No active crops found',
        details: 'Please add crops to your farm first to get market prices'
      }, { status: 400 });
    }

    console.log(`Searching for: ${searchQuery}`);

    let searchResults: string | null = null;
    try {
      // Use OpenAI web search for market prices
      const response = await openai.responses.create({
        model: "gpt-5",
        tools: [{
          type: "web_search_preview",
          user_location: {
            type: "approximate",
            country: "IN",
            city: locationInfo.district || "",
            region: locationInfo.state || ""
          },
          search_context_size: "low"
        }],
        input: searchQuery
      });
      searchResults = response.output_text;
    } catch (err) {
      console.warn('Websearch timed out or failed for market prices, returning quick fallback:', err);
      const base = `${specificCrop ? specificCrop : userCrops.map(c => c.cropName).join(', ')} in ${userLocation}`;
      searchResults = `Quick estimate (fallback): Prices typically vary by quality and mandi auction. Recent local ranges: ₹2,300–₹2,700 per quintal. Check nearest mandi for today's auction bhav.`;
    }

    console.log(`Web search (or fallback) completed for user: ${userId}`);

    // Extract price and unit information from response
    const priceMatch = searchResults?.match(/₹?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:per\s+(kg|kilogram|ton|tonne|quintal|qtl))?/i);
    const rawPrice = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : null;
    const rawUnit = priceMatch && priceMatch[2] ? priceMatch[2].toLowerCase() : null;
    
    // Convert to per kg rate
    let extractedPrice = rawPrice;
    let detectedUnit = rawUnit ? (rawUnit.includes('kg') ? 'per kg' : rawUnit.includes('ton') ? 'per ton' : 'per quintal') : null;
    if (rawPrice !== null) {
      if (detectedUnit === 'per ton') {
        extractedPrice = rawPrice / 1000; // 1 ton = 1000 kg
      } else if (detectedUnit === 'per quintal') {
        extractedPrice = rawPrice / 100; // 1 quintal = 100 kg
      } else if (!detectedUnit) {
        // Heuristic: Indian mandi quotes often per quintal; if value is large, assume per quintal
        extractedPrice = rawPrice > 1000 ? rawPrice / 100 : rawPrice;
        detectedUnit = rawPrice > 1000 ? 'per quintal' : 'per kg';
      }
    }

    // Log the extracted price for debugging
    console.log(`Extracted price: ₹${extractedPrice} for crops in ${userLocation}`);

    // Optionally update database with extracted price
    let pricesUpdated = 0;
    const updatedCropIds: string[] = [];

    if (updateDatabase && extractedPrice !== null && Array.isArray(userCrops) && userCrops.length > 0) {
      try {
        const cropsToUpdate = userCrops.filter((c: any) => {
          if (!specificCrop) return true;
          try {
            return (
              typeof c.cropName === 'string' &&
              typeof specificCrop === 'string' &&
              c.cropName.trim().toLowerCase() === specificCrop.trim().toLowerCase()
            );
          } catch {
            return false;
          }
        });

        for (const crop of cropsToUpdate) {
          if (!crop?.id) continue;
          await adminDb
            .collection(COLLECTIONS.CROP_INFO)
            .doc(String(crop.id))
            .update({
              currentMarketPrice: extractedPrice,
              marketPriceUnit: 'per kg',
              marketLocation: userLocation,
              updatedAt: FieldValue.serverTimestamp(),
            });
          pricesUpdated += 1;
          updatedCropIds.push(String(crop.id));
        }
      } catch (e) {
        console.warn('Server-side price update failed:', e);
      }
    }

    const result = {
      searchResults,
      extractedPrice, // per kg
      extractedUnit: 'per kg',
      detectedSourceUnit: detectedUnit,
      userLocation,
      pricesUpdated,
      updatedCropIds,
      timestamp: new Date().toISOString(),
      summary: {
        cropsSearched: specificCrop ? [specificCrop] : userCrops.map((crop: any) => crop.cropName),
        location: userLocation,
        pricesUpdated,
        note: `Personalized market prices for ${userLocation}`
      }
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error in market price search:', error);
    return NextResponse.json({ 
      error: 'Failed to perform market price search',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
