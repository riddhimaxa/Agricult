import { trackedTool as tool } from "../../../lib/tracked-tool";
import { z } from "zod";

export const getWeatherForecast = tool({
  name: "getWeatherForecast",
  description: "Get comprehensive weather data for agricultural planning and decision making",
  parameters: z.object({
    location: z.string().min(1).describe("City name or location for weather data"),
    includeExtended: z.boolean().nullable().describe("Include 5-day forecast data (default: false for current weather only)")
  }),
  execute: async ({ location, includeExtended }) => {
    const apiKey = process.env.NEXT_PUBLIC_WEATHER_API_KEY || 'e25f74d0c5592107d0fc7f6427039093';
    
    if (!apiKey) {
      return `Error: WEATHER_API_KEY environment variable is not set. Please check your .env file.`;
    }

    // Handle nullable parameter
    const shouldIncludeExtended = includeExtended === true;

    try {
      // Get current weather with metric units
      const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&appid=${apiKey}&units=metric`;
      const currentResponse = await fetch(currentUrl);
      
      if (!currentResponse.ok) {
        throw new Error(`Failed to fetch weather: ${currentResponse.statusText}`);
      }
      
      const currentData = await currentResponse.json();
      
      // Format comprehensive current weather data
      const weather = {
        location: `${currentData.name}, ${currentData.sys.country}`,
        coordinates: `${currentData.coord.lat}°N, ${currentData.coord.lon}°E`,
        conditions: {
          main: currentData.weather[0].main,
          description: currentData.weather[0].description,
          icon: currentData.weather[0].icon
        },
        temperature: {
          current: `${currentData.main.temp.toFixed(1)}°C`,
          feelsLike: `${currentData.main.feels_like.toFixed(1)}°C`,
          min: `${currentData.main.temp_min.toFixed(1)}°C`,
          max: `${currentData.main.temp_max.toFixed(1)}°C`
        },
        atmospheric: {
          pressure: `${currentData.main.pressure} hPa`,
          humidity: `${currentData.main.humidity}%`,
          seaLevelPressure: currentData.main.sea_level ? `${currentData.main.sea_level} hPa` : 'N/A',
          groundLevelPressure: currentData.main.grnd_level ? `${currentData.main.grnd_level} hPa` : 'N/A'
        },
        wind: {
          speed: `${currentData.wind.speed} m/s`,
          direction: `${currentData.wind.deg}°`,
          gust: currentData.wind.gust ? `${currentData.wind.gust} m/s` : 'No gusts'
        },
        visibility: `${(currentData.visibility / 1000).toFixed(1)} km`,
        cloudiness: `${currentData.clouds.all}%`,
        sunrise: new Date(currentData.sys.sunrise * 1000).toLocaleTimeString(),
        sunset: new Date(currentData.sys.sunset * 1000).toLocaleTimeString(),
        dataTime: new Date(currentData.dt * 1000).toLocaleString()
      };

      // Agricultural insights based on current conditions
      const insights = generateAgriculturalInsights(currentData);

      let result = `🌤️ **Weather Report for ${weather.location}**\n`;
      result += `📍 Location: ${weather.coordinates}\n`;
      result += `🕐 Data Time: ${weather.dataTime}\n\n`;
      
      result += `**Current Conditions:**\n`;
      result += `• Weather: ${weather.conditions.main} (${weather.conditions.description})\n`;
      result += `• Temperature: ${weather.temperature.current} (feels like ${weather.temperature.feelsLike})\n`;
      result += `• Daily Range: ${weather.temperature.min} to ${weather.temperature.max}\n`;
      result += `• Humidity: ${weather.atmospheric.humidity}\n`;
      result += `• Pressure: ${weather.atmospheric.pressure}\n`;
      result += `• Wind: ${weather.wind.speed} from ${weather.wind.direction}° (${weather.wind.gust})\n`;
      result += `• Visibility: ${weather.visibility}\n`;
      result += `• Cloud Cover: ${weather.cloudiness}\n`;
      result += `• Sunrise: ${weather.sunrise} | Sunset: ${weather.sunset}\n\n`;
      
      result += `**Agricultural Insights:**\n${insights}\n`;

      // Add 5-day forecast if requested
      if (shouldIncludeExtended) {
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(location)}&appid=${apiKey}&units=metric`;
        const forecastResponse = await fetch(forecastUrl);
        
        if (forecastResponse.ok) {
          const forecastData = await forecastResponse.json();
          const forecast = processForecastData(forecastData);
          result += `\n**5-Day Forecast:**\n${forecast}`;
        }
      }

      return result;

    } catch (error) {
      return `Error fetching weather for ${location}: ${error}`;
    }
  }
});

function generateAgriculturalInsights(data: any): string {
  const insights = [];
  const temp = data.main.temp;
  const humidity = data.main.humidity;
  const windSpeed = data.wind.speed;
  const conditions = data.weather[0].main.toLowerCase();

  // Temperature insights
  if (temp < 5) {
    insights.push("❄️ **Frost Risk**: Protect sensitive crops with covers or mulching");
  } else if (temp > 35) {
    insights.push("🔥 **Heat Stress**: Ensure adequate irrigation and shade for livestock");
  } else if (temp >= 15 && temp <= 25) {
    insights.push("✅ **Optimal Growing**: Ideal temperature range for most crops");
  }

  // Humidity insights
  if (humidity > 80) {
    insights.push("💧 **High Humidity**: Monitor for fungal diseases, ensure good ventilation");
  } else if (humidity < 30) {
    insights.push("🏜️ **Low Humidity**: Increase irrigation frequency, consider misting");
  }

  // Wind insights
  if (windSpeed > 10) {
    insights.push("💨 **Strong Winds**: Secure equipment, protect young plants");
  } else if (windSpeed < 1) {
    insights.push("🌬️ **Calm Conditions**: Good for spraying pesticides/fertilizers");
  }

  // Weather condition insights
  if (conditions.includes('rain')) {
    insights.push("🌧️ **Rainfall**: Delay field operations, check drainage systems");
  } else if (conditions.includes('clear')) {
    insights.push("☀️ **Clear Skies**: Excellent for field work and harvesting");
  }

  return insights.length > 0 ? insights.join("\n• ") : "• No specific agricultural warnings at this time";
}

function processForecastData(data: any): string {
  const dailyData: Record<string, any> = {};
  
  // Group forecast data by day
  data.list.forEach((item: any) => {
    const date = item.dt_txt.split(' ')[0];
    if (!dailyData[date]) {
      dailyData[date] = {
        temps: [],
        conditions: [],
        humidity: [],
        wind: []
      };
    }
    dailyData[date].temps.push(item.main.temp);
    dailyData[date].conditions.push(item.weather[0].main);
    dailyData[date].humidity.push(item.main.humidity);
    dailyData[date].wind.push(item.wind.speed);
  });

  let forecast = "";
  Object.entries(dailyData).slice(0, 5).forEach(([date, dayData]: [string, any]) => {
    const minTemp = Math.min(...dayData.temps).toFixed(1);
    const maxTemp = Math.max(...dayData.temps).toFixed(1);
    const avgHumidity = (dayData.humidity.reduce((a: number, b: number) => a + b, 0) / dayData.humidity.length).toFixed(0);
    const maxWind = Math.max(...dayData.wind).toFixed(1);
    const dominantCondition = dayData.conditions[0]; // Simplified - could be improved
    
    forecast += `• **${date}**: ${minTemp}°C - ${maxTemp}°C, ${dominantCondition}, ${avgHumidity}% humidity, max wind ${maxWind} m/s\n`;
  });

  return forecast;
}
