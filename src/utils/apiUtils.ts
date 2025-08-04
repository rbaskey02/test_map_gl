import { OPEN_METEO_API_URL } from '@/config';

export async function fetchWeatherData(
  latitude: number,
  longitude: number,
  hourly: string[],
  start_date: string,
  end_date: string
) {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    hourly: hourly.join(','),
    start_date,
    end_date,
  });

  const url = `${OPEN_METEO_API_URL}?${params.toString()}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      let errorBody;
      try {
        errorBody = await response.json();
      } catch (e) {
        errorBody = await response.text();
      }
      
      const reason = (typeof errorBody === 'object' && errorBody.reason) 
        ? errorBody.reason 
        : (typeof errorBody === 'string' ? errorBody : response.statusText);

      console.error(`API Error: ${reason}`, {
        status: response.status,
        url: url,
        responseBody: errorBody,
      });

      throw new Error(`Network response was not ok: ${reason}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Fetch operation failed:', error);
    throw error;
  }
}
