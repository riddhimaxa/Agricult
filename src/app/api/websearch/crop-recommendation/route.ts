import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { getServerFarmData, getServerWeatherSoilRecord } from '../../../../lib/server-farming-data';
import { adminDb } from '../../../../lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Initialize OpenAI client on server side
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 15000
});

export async function POST(request: NextRequest) {
  try {
    const { userId, additionalContext, season, cropType, farmData, weatherData } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    console.log(`Processing crop recommendation search for user: ${userId}`);

    // Use pre-fetched data from client instead of server-side fetching
    let locationInfo = null;
    let currentConditions = null;
    
    if (farmData) {
      locationInfo = farmData;
      console.log('Using pre-fetched farm data:', locationInfo);
    } else {
      return NextResponse.json({ 
        error: 'Farm data not provided. Please complete your farm setup first.',
        details: 'No farm location data available for personalized recommendations'
      }, { status: 400 });
    }

    if (weatherData) {
      currentConditions = weatherData;
      console.log('Using pre-fetched weather data:', currentConditions);
    }

    // Use specific user location
    let userLocation = `${locationInfo.district}, ${locationInfo.state}, India`;
    let searchQuery = `best crops to grow in ${locationInfo.district}, ${locationInfo.state}, India`;
    
    if (locationInfo.village) {
      searchQuery += ` near ${locationInfo.village}`;
      userLocation = `${locationInfo.village}, ${locationInfo.district}, ${locationInfo.state}, India`;
    }
    
    // Add soil and irrigation context
    if (locationInfo.soilType) {
      searchQuery += ` for ${locationInfo.soilType} soil`;
    }
    
    if (locationInfo.irrigationType) {
      searchQuery += ` with ${locationInfo.irrigationType} irrigation`;
    }

    // Add current weather conditions if available
    if (currentConditions?.temperature && currentConditions?.humidity && currentConditions?.condition) {
      searchQuery += ` with current temperature ${currentConditions.temperature}°C, humidity ${currentConditions.humidity}%, and ${currentConditions.condition} weather`;
    }

    // Add air quality if available
    if (currentConditions?.airQuality && currentConditions?.aqi) {
      searchQuery += ` and air quality ${currentConditions.airQuality} (AQI: ${currentConditions.aqi})`;
    }
    
    if (season) {
      searchQuery += ` during ${season} season`;
    }
    
    if (cropType) {
      searchQuery += ` focusing on ${cropType}`;
    }
    
    if (additionalContext) {
      searchQuery += `. Additional requirements: ${additionalContext}`;
    }

    console.log(`Searching for: ${searchQuery}`);

    let responseText: string | null = null;
    let usedFallback = false;
    
    try {
      // Use OpenAI web search for crop recommendations with shorter timeout
      console.log('Starting web search for crop recommendations...');
      const response = await Promise.race([
        openai.responses.create({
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
        }),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Web search timeout')), 15000) // 15 second timeout
        )
      ]) as any;
      responseText = response.output_text;
      console.log('Web search completed successfully');
    } catch (err) {
      console.warn('Websearch timed out or failed, using quick fallback:', err);
      usedFallback = true;
      
      // Enhanced quick heuristic fallback based on soil, season, and location
      const seasonKey = (season || '').toLowerCase();
      const soilKey = (locationInfo.soilType || '').toLowerCase();
      const stateKey = (locationInfo.state || '').toLowerCase();
      
      // Season-based recommendations
      const seasonReco: Record<string, string[]> = {
        kharif: ['Bajra (Pearl millet)', 'Paddy (Rice)', 'Maize', 'Moong (Green gram)', 'Sesame', 'Cotton', 'Groundnut'],
        rabi: ['Wheat', 'Mustard', 'Chickpea (Gram)', 'Barley', 'Pea', 'Lentil', 'Potato'],
        zaid: ['Summer Moong', 'Vegetables (Okra, Cucumber, Gourds)', 'Fodder Maize', 'Watermelon']
      };
      
      // Soil-based recommendations
      const soilReco: Record<string, string[]> = {
        loamy: ['Wheat', 'Paddy', 'Sugarcane', 'Vegetables', 'Pulses'],
        clay: ['Paddy', 'Mustard', 'Gram', 'Wheat', 'Potato'],
        sandy: ['Bajra', 'Groundnut', 'Guar', 'Sesame', 'Moong']
      };
      
      // State-specific recommendations
      const stateReco: Record<string, string[]> = {
        rajasthan: ['Bajra', 'Wheat', 'Mustard', 'Gram', 'Moong', 'Guar'],
        punjab: ['Wheat', 'Paddy', 'Maize', 'Cotton', 'Sugarcane'],
        haryana: ['Wheat', 'Paddy', 'Mustard', 'Cotton', 'Sugarcane'],
        'uttar pradesh': ['Wheat', 'Paddy', 'Sugarcane', 'Potato', 'Pulses'],
        'madhya pradesh': ['Wheat', 'Soybean', 'Gram', 'Paddy', 'Cotton']
      };
      
      const picks = new Set<string>();
      
      // Add recommendations based on season
      (seasonReco[seasonKey] || []).forEach(c => picks.add(c));
      
      // Add recommendations based on soil type
      (soilReco[soilKey] || []).forEach(c => picks.add(c));
      
      // Add state-specific recommendations
      (stateReco[stateKey] || []).forEach(c => picks.add(c));
      
      // Add current weather considerations
      if (currentConditions?.temperature) {
        if (currentConditions.temperature > 35) {
          picks.add('Bajra'); // Heat tolerant
          picks.add('Moong'); // Short duration
        } else if (currentConditions.temperature < 20) {
          picks.add('Wheat'); // Cool weather crop
          picks.add('Mustard'); // Winter crop
        }
      }
      
      const quickList = Array.from(picks).slice(0, 10);
      
      responseText = `🌾 **Quick Crop Recommendations for ${userLocation}**\n\n` +
                    `**Recommended Crops:** ${quickList.length > 0 ? quickList.join(', ') : 'Wheat, Bajra, Gram, Mustard, Vegetables'}\n\n` +
                    `**Based on:**\n` +
                    `- Season: ${season || 'Current'}\n` +
                    `- Soil: ${locationInfo.soilType || 'General'}\n` +
                    `- Location: ${locationInfo.state}, ${locationInfo.district}\n` +
                    `- Weather: ${currentConditions?.temperature ? `${currentConditions.temperature}°C` : 'N/A'}\n\n` +
                    `*Note: This is a quick recommendation. For detailed analysis, please try again later.*`;
    }

    console.log(`Web search (or fallback) completed for user: ${userId}`);

    // Format the response with user-specific data
    const result = {
      location: locationInfo,
      currentConditions: currentConditions,
      searchResults: responseText,
      timestamp: new Date().toISOString(),
      userLocation: userLocation,
      usedFallback: usedFallback,
      note: usedFallback 
        ? `Quick recommendation for ${userLocation} (web search unavailable)`
        : `Personalized recommendation for ${userLocation}`
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error in crop recommendation search:', error);
    return NextResponse.json({ 
      error: 'Failed to perform crop recommendation search',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
