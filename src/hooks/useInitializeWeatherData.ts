'use client';
import { useEffect } from 'react';
import { usePolygonStore, PolygonState, ColorRule } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { format, isAfter, startOfHour, differenceInHours, addHours } from 'date-fns';
import { debounce } from 'lodash';
import center from '@turf/center';

const applyColorRule = (value: number | undefined, rules: ColorRule[] = []): string => {
  if (value === undefined) return '#808080'; // Default gray for no data or future data

  const sortedRules = [...rules].sort((a, b) => {
    // For '>', sort descending to check highest values first
    if (a.condition === '>') return b.value - a.value;
    // For '<', sort ascending to check lowest values first
    if (a.condition === '<') return a.value - b.value;
    return 0;
  });

  for (const rule of sortedRules) {
    if (rule.condition === '>' && value > rule.value) return rule.color;
    if (rule.condition === '<' && value < rule.value) return rule.color;
    if (rule.condition === '=' && value === rule.value) return rule.color;
  }
  return '#808080'; // Default gray if no rules match
};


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
    if (isAfter(date, now) && mode === 'single') {
        setPolygonData(polygon.id, { dataStatus: 'future', value: undefined });
        return;
    }

    setPolygonData(polygon.id, { dataStatus: 'loading' });

    try {
      const polygonCenter = center(polygon.feature);
      const [longitude, latitude] = polygonCenter.geometry.coordinates;

      let value: number | undefined;
      
      const startDate = format(range ? range[0] : date, 'yyyy-MM-dd');
      const endDate = format(range ? range[1] : date, 'yyyy-MM-dd');
      
      const data = await fetchWeatherData(latitude, longitude, [dataSource], startDate, endDate);
      
      if (data?.hourly) {
        if (mode === 'range' && range) {
          const hoursInRange = differenceInHours(range[1], range[0]);
          let total = 0;
          let count = 0;
          for (let i = 0; i <= hoursInRange; i++) {
            const currentHour = startOfHour(addHours(range[0], i));
             if (isAfter(currentHour, now)) continue;

            const hourStr = format(currentHour, "yyyy-MM-dd'T'HH:00");
            const index = data.hourly.time.indexOf(hourStr);
            if(index !== -1) {
                total += data.hourly[dataSource][index];
                count++;
            }
          }
          value = count > 0 ? total / count : undefined;

        } else {
            const dateStr = format(date, "yyyy-MM-dd'T'HH:00");
            const index = data.hourly.time.indexOf(dateStr);
            if (index !== -1) {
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
  const { polygons, setPolygonData, updatePolygon } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  
  useEffect(() => {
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
