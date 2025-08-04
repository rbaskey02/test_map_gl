'use client';
import { useEffect } from 'react';
import { usePolygonStore, PolygonState } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { format, isAfter, startOfHour, differenceInHours, addHours, isBefore, isEqual, eachDayOfInterval } from 'date-fns';
import { debounce } from 'lodash';
import center from '@turf/center';

const debouncedFetch = debounce(
  async (
    polygon: PolygonState,
    date: Date,
    range: [Date, Date] | undefined,
    mode: 'single' | 'range',
    dataSource: string,
    setPolygonData: (id: string | number, data: Partial<PolygonState>) => void
  ) => {
    
    const now = new Date();
    
    if (mode === 'single' && isAfter(startOfHour(date), now)) {
        setPolygonData(polygon.id, { dataStatus: 'future', value: undefined });
        return;
    }

    setPolygonData(polygon.id, { dataStatus: 'loading' });

    try {
      const polygonCenter = center(polygon.feature);
      const [longitude, latitude] = polygonCenter.geometry.coordinates;

      let value: number | undefined;
      
      if (mode === 'range' && range) {
        const days = eachDayOfInterval({ start: range[0], end: range[1] });
        const validDays = days.filter(d => isBefore(d, now) || isEqual(d, now));
        
        let total = 0;
        let count = 0;
        
        // Fetch data for all valid days in parallel
        const dayDataPromises = validDays.map(day => 
          fetchWeatherData(latitude, longitude, [dataSource], format(day, 'yyyy-MM-dd'), format(day, 'yyyy-MM-dd'))
        );
        const results = await Promise.all(dayDataPromises);

        // Process results
        results.forEach((data, i) => {
          if (data?.hourly) {
            const day = validDays[i];
            const startHour = (isEqual(day, range[0])) ? range[0].getHours() : 0;
            const endHour = (isEqual(day, range[1])) ? range[1].getHours() : 23;
            
            for (let h = startHour; h <= endHour; h++) {
                const currentHour = addHours(startOfHour(day), h);
                if (isAfter(currentHour, now)) continue;
                
                const hourStr = format(currentHour, "yyyy-MM-dd'T'HH:00");
                const index = data.hourly.time.indexOf(hourStr);
                if(index !== -1 && data.hourly[dataSource][index] !== null) {
                    total += data.hourly[dataSource][index];
                    count++;
                }
            }
          }
        });
        
        value = count > 0 ? total / count : undefined;

      } else {
        const startDate = format(date, 'yyyy-MM-dd');
        const data = await fetchWeatherData(latitude, longitude, [dataSource], startDate, startDate);
        if (data?.hourly) {
            const dateStr = format(date, "yyyy-MM-dd'T'HH:00");
            const index = data.hourly.time.indexOf(dateStr);
            if (index !== -1 && data.hourly[dataSource][index] !== null) {
                value = data.hourly[dataSource][index];
            }
        }
      }
      
      setPolygonData(polygon.id, {
        dataStatus: 'success',
        value: value,
      });

    } catch (error) {
      console.error('Failed to fetch weather data for polygon', polygon.id, error);
      setPolygonData(polygon.id, { dataStatus: 'error' });
    }
  },
  500
);

export const useInitializeWeatherData = () => {
  const { polygons, updatePolygon } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  
  useEffect(() => {
    const polygonsToUpdate = polygons.filter(p => {
        if (!p.dataSource) return false;
        
        const dateToProcess = mode === 'single' ? selectedDate : selectedRange[0];
        
        // This is a simple check. More complex logic might be needed to avoid unnecessary fetches
        // if only the date changes but the data for that polygon at that date is already fresh.
        return p.dataStatus === 'idle' || p.dataStatus === 'error'; 
    });

    polygons.forEach((polygon) => {
       if (polygon.dataSource) {
        const dateToFetch = mode === 'single' ? selectedDate : selectedRange[0];
        debouncedFetch(
          polygon,
          dateToFetch,
          mode === 'range' ? selectedRange : undefined,
          mode,
          polygon.dataSource,
          (id, data) => updatePolygon({ id, ...data } as any)
        );
      }
    });

  }, [polygons, selectedDate, selectedRange, mode, updatePolygon]);

  return null;
};
