import { getFarmData } from './farming-data';

export const maintainDashboardForUser = async (userId: string) => {
  try {
    console.log('🖼️ Maintaining dashboard for user:', userId);
    
    // Get user's farm data
    const farm = await getFarmData(userId);
    if (!farm?.location) {
      console.log('❌ No farm location found, skipping dashboard maintenance');
      return;
    }

    // Build city name for weather API call
    const cityName = `${farm.location.district},${farm.location.state},IN`;
    console.log('📍 Using city for weather:', cityName);

    // Get current weather for dashboard image
    const resp = await fetch(`/api/current-weather?city=${encodeURIComponent(cityName)}`);
    if (!resp.ok) {
      console.log('❌ Failed to get weather data for dashboard');
      return;
    }

    const weatherData = await resp.json();
    const condition = weatherData.condition || 'sunny';
    console.log('🌤️ Weather condition for dashboard:', condition);

    // For now, just log the condition - image generation can be implemented later
    console.log('📸 Dashboard image condition determined:', condition);
    console.log('✅ Dashboard maintenance completed');
  } catch (error) {
    console.error('Error maintaining dashboard:', error);
  }
};
