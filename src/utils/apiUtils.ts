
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
        // If parsing JSON fails, the body might not be JSON or could be empty.
        // We will rely on the status text in this case.
        errorBody = null;
      }
      
      // Use the reason from the API response if available, otherwise use the HTTP status text.
      const reason = (errorBody && typeof errorBody === 'object' && 'reason' in errorBody) 
        ? (errorBody as {reason: string}).reason 
        : response.statusText;

      console.error(`API Error: ${reason}`, {
        status: response.status,
        url: url,
        responseBody: errorBody,
      });

      throw new Error(`Network response was not ok: ${reason || `status ${response.status}`}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch weather data:', error);
    throw error;
  }
};
