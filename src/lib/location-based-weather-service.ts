import { WeatherData, AirQualityData, FarmData } from './firebase-database-schema';
import { getFarmData } from './farming-data';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export interface LocationBasedWeatherUpdate {
  userId: string;
}

export const fetchLocationBasedWeatherAndAirQuality = async (userId: string) => {
  try {
    console.log('Fetching location-based weather and air quality for user:', userId);
    
    // Step 1: Get user's farm data
    const farmData = await getFarmData(userId);
    if (!farmData?.location) {
      throw new Error('No farm data found. User must complete farm setup first.');
    }
    
    const farmLocation = farmData.location;
    console.log('Farm location found:', farmLocation);
    
    // Step 2: Use farm location to fetch weather and air quality data
    const locationForAPI = {
      city: farmLocation.village || farmLocation.district || farmLocation.state,
      state: farmLocation.state,
      district: farmLocation.district
    };
    
    console.log('Using location for API calls:', locationForAPI);
    
    const weatherData = await fetchWeatherData(locationForAPI);
    const airQualityData = await fetchAirQualityData(locationForAPI);
    
    // Step 3: Update weather-soil collection
    await updateWeatherSoilRecord(userId, weatherData, airQualityData);
    
    console.log('Location-based weather and air quality data updated successfully for user:', userId);
    
    return {
      weather: weatherData,
      airQuality: airQualityData,
      location: locationForAPI,
      source: 'farm'
    };
    
  } catch (error) {
    console.error('Error fetching location and updating weather/air quality:', error);
    throw error;
  }
};

const fetchWeatherData = async (location: { city?: string; state: string; district: string }): Promise<WeatherData> => {
  try {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error('WEATHER_API_KEY environment variable is not set');
    }
    
    // Build city name for API call
    const cityName = `${location.district},${location.state},IN`;
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&appid=${apiKey}&units=metric`;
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

const fetchAirQualityData = async (location: { city?: string; state: string; district: string }): Promise<AirQualityData> => {
  try {
    const apiKey = process.env.AMBEE_API_KEY || '1c2eae4e6f04312d3d86a3f6ee36cee499e6f86c3f102bf54fe67c83f607ed9c';
    
    // Use district name for API call
    const url = `https://api.ambeedata.com/latest/by-city?city=${encodeURIComponent(location.district)}`;
    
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

const updateWeatherSoilRecord = async (userId: string, weatherData: WeatherData, airQualityData: AirQualityData) => {
  try {
    console.log('Updating weather-soil record for user:', userId);
    
    const weatherSoilDocRef = doc(db, 'weather-soil', userId);
    const weatherSoilDoc = await getDoc(weatherSoilDocRef);
    
    if (weatherSoilDoc.exists()) {
      // Update existing record
      const existingData = weatherSoilDoc.data();
      const updatedWeatherHistory = [...(existingData.weatherHistory || []), weatherData].slice(-7);
      const updatedAirQualityHistory = [...(existingData.airQualityHistory || []), airQualityData].slice(-7);
      
      await updateDoc(weatherSoilDocRef, {
        currentWeather: weatherData,
        currentAirQuality: airQualityData,
        weatherHistory: updatedWeatherHistory,
        airQualityHistory: updatedAirQualityHistory,
        lastUpdated: serverTimestamp()
      });
    } else {
      // Create new record
      await updateDoc(weatherSoilDocRef, {
        uid: userId,
        currentWeather: weatherData,
        currentAirQuality: airQualityData,
        weatherHistory: [weatherData],
        airQualityHistory: [airQualityData],
        lastUpdated: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    }
    
    console.log('Weather-soil record updated successfully');
  } catch (error) {
    console.error('Error updating weather-soil record:', error);
    throw error;
  }
};

const getWindDirection = (degrees: number): string => {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
};
