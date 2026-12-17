import { WeatherData, AirQualityData, SoilData } from './firebase-database-schema';
import { updateWeatherSoilData, getWeatherSoilRecord } from './farming-data';

export interface WeatherAirQualityUpdate {
  userId: string;
  location?: {
    lat: number;
    lon: number;
    city?: string;
  };
}

export const fetchAndUpdateWeatherAirQuality = async (updateData: WeatherAirQualityUpdate) => {
  try {
    console.log('Fetching and updating weather and air quality for user:', updateData.userId);
    
    const { userId, location } = updateData;
    
    if (!location) {
      throw new Error('Location is required. User must complete farm setup first.');
    }
    
    const targetLocation = location;
    
    // Fetch weather data
    const weatherData = await fetchWeatherData(targetLocation);
    
    // Fetch air quality data
    const airQualityData = await fetchAirQualityData(targetLocation);
    
    // Update the database
    await updateWeatherSoilData(userId, weatherData, airQualityData);
    
    console.log('Weather and air quality data updated successfully for user:', userId);
    
    return {
      weather: weatherData,
      airQuality: airQualityData
    };
    
  } catch (error) {
    console.error('Error fetching and updating weather and air quality:', error);
    throw error;
  }
};

const fetchWeatherData = async (location: { lat: number; lon: number; city?: string }): Promise<WeatherData> => {
  try {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error('WEATHER_API_KEY environment variable is not set');
    }
    
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${location.lat}&lon=${location.lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    const weatherData: WeatherData = {
      temperature: data.main.temp,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      windDirection: getWindDirection(data.wind.deg),
      pressure: data.main.pressure,
      visibility: data.visibility / 1000, // Convert to km
      rainfall: data.rain?.['1h'] || 0,
      condition: data.weather[0].main,
      description: data.weather[0].description,
      location: {
        name: data.name,
        country: data.sys.country,
        lat: data.coord.lat,
        lon: data.coord.lon
      },
      timestamp: new Date(),
      date: new Date().toISOString().split('T')[0]
    };
    
    return weatherData;
  } catch (error) {
    console.error('Error fetching weather data:', error);
    throw error;
  }
};

const fetchAirQualityData = async (location: { lat: number; lon: number; city?: string }): Promise<AirQualityData> => {
  try {
    const apiKey = process.env.AMBEE_API_KEY || '1c2eae4e6f04312d3d86a3f6ee36cee499e6f86c3f102bf54fe67c83f607ed9c';
    
    // Try by coordinates first, then by city
    let url: string;
    if (location.city) {
      url = `https://api.ambeedata.com/latest/by-city?city=${encodeURIComponent(location.city)}`;
    } else {
      url = `https://api.ambeedata.com/latest/by-lat-lng?lat=${location.lat}&lng=${location.lon}`;
    }
    
    const response = await fetch(url, {
      headers: {
        'x-api-key': apiKey,
        'Content-type': 'application/json',
        'Accept-Language': 'en'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Air quality API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    const station = data.stations?.[0];
    
    if (!station) {
      throw new Error('No air quality data available for this location');
    }
    
    const airQualityData: AirQualityData = {
      aqi: station.AQI,
      category: station.aqiInfo?.category || 'Unknown',
      pollutant: station.aqiInfo?.pollutant || 'Unknown',
      concentration: station.aqiInfo?.concentration || 0,
      co: station.CO,
      no2: station.NO2,
      ozone: station.OZONE,
      pm10: station.PM10,
      pm25: station.PM25,
      so2: station.SO2,
      location: {
        city: station.city,
        state: station.state,
        country: station.countryCode,
        lat: station.lat,
        lng: station.lng,
        placeName: station.placeName,
        postalCode: station.postalCode
      },
      timestamp: new Date(),
      date: new Date().toISOString().split('T')[0],
      updatedAt: station.updatedAt
    };
    
    return airQualityData;
  } catch (error) {
    console.error('Error fetching air quality data:', error);
    throw error;
  }
};

const getWindDirection = (degrees: number): string => {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
};
