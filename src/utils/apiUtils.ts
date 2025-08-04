
export const fetchWeatherData = async (
  latitude: number,
  longitude: number,
  variable: string,
  startDate: string,
  endDate: string
) => {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    hourly: variable,
    start_date: startDate,
    end_date: endDate,
  });

  const url = `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      let errorBody;
      try {
        errorBody = await response.json();
      } catch (e) {
        errorBody = await response.text();
      }
      console.error('API Error:', errorBody);
      const reason = (typeof errorBody === 'object' && errorBody.reason) ? errorBody.reason : response.statusText;
      throw new Error(`Network response was not ok: ${reason}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch weather data:', error);
    throw error;
  }
};
