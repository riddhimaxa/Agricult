import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const city = searchParams.get('city');
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!city && (!lat || !lon)) {
      return NextResponse.json({ error: 'city or lat/lon coordinates are required' }, { status: 400 });
    }

    const apiKey = process.env.AMBEE_API_KEY || '1c2eae4e6f04312d3d86a3f6ee36cee499e6f86c3f102bf54fe67c83f607ed9c';
    
    let url: string;
    if (city) {
      url = `https://api.ambeedata.com/latest/by-city?city=${encodeURIComponent(city)}`;
    } else {
      url = `https://api.ambeedata.com/latest/by-lat-lng?lat=${encodeURIComponent(lat!)}&lng=${encodeURIComponent(lon!)}`;
    }

    const response = await fetch(url, {
      headers: {
        'x-api-key': apiKey,
        'Content-type': 'application/json',
        'Accept-Language': 'en'
      },
      next: { revalidate: 300 } // Cache for 5 minutes
    });

    if (!response.ok) {
      const text = await response.text();
      return NextResponse.json({ error: `Ambee API error: ${text}` }, { status: 502 });
    }

    const data = await response.json();

    // Extract the first station data
    const station = data.stations?.[0];
    if (!station) {
      return NextResponse.json({ error: 'No air quality data available for this location' }, { status: 404 });
    }

    // Format the response for consistency
    const formattedData = {
      raw: data,
      aqi: station.AQI,
      category: station.aqiInfo?.category || 'Unknown',
      pollutant: station.aqiInfo?.pollutant || 'Unknown',
      concentration: station.aqiInfo?.concentration || 0,
      pollutants: {
        co: station.CO,
        no2: station.NO2,
        ozone: station.OZONE,
        pm10: station.PM10,
        pm25: station.PM25,
        so2: station.SO2
      },
      location: {
        city: station.city,
        state: station.state,
        country: station.countryCode,
        lat: station.lat,
        lng: station.lng,
        placeName: station.placeName,
        postalCode: station.postalCode
      },
      updatedAt: station.updatedAt
    };

    return NextResponse.json(formattedData);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Unknown error' }, { status: 500 });
  }
}
