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

    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'WEATHER_API_KEY is not configured' }, { status: 500 });
    }

    let url: string;
    if (city) {
      url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
    } else {
      url = `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(lat!)}&lon=${encodeURIComponent(lon!)}&appid=${apiKey}&units=metric`;
    }

    const resp = await fetch(url, { next: { revalidate: 300 } });
    if (!resp.ok) {
      const text = await resp.text();
      return NextResponse.json({ error: `OpenWeather error: ${text}` }, { status: 502 });
    }

    const data = await resp.json();

    const main = (data.weather?.[0]?.main as string | undefined) || 'Clear';
    const description = (data.weather?.[0]?.description as string | undefined) || '';

    // Map to simplified condition for images
    const simplified = (() => {
      const m = main.toLowerCase();
      if (m.includes('rain') || m.includes('drizzle') || m.includes('thunder')) return 'rainy';
      if (m.includes('cloud')) return 'cloudy';
      if (m.includes('snow')) return 'cloudy';
      return 'sunny';
    })();

    return NextResponse.json({
      raw: data,
      condition: simplified,
      main,
      description,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Unknown error' }, { status: 500 });
  }
}
