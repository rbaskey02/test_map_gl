'use client';
import { useEffect } from 'react';
import { usePolygonStore, PolygonState, DataStatus } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { format, eachDayOfInterval, isAfter } from 'date-fns';
import { debounce } from 'lodash';
import center from '@turf/center';

const applyColorRule = (value: number | undefined, rules: any[] = []): string => {
  if (value === undefined) return '#CCCCCC'; // Default gray for no data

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
  return '#808080'; // Default gray
};

const debouncedFetch = debounce(
  async (
    polygon: PolygonState,
    date: Date,
    range: [Date, Date] | undefined,
    mode: 'single' | 'range',
    dataSource: string,
    setPolygonData: (
      id: string | number,
      data: Partial<Pick<PolygonState, 'dataStatus' | 'value' | 'averageValue' | 'timeSeries'>>
    ) => void
  ) => {
    setPolygonData(polygon.id, { dataStatus: 'loading' });

    try {
      const polygonCenter = center(polygon.feature);
      const [longitude, latitude] = polygonCenter.geometry.coordinates;

      let value: number | undefined;
      let averageValue: number | undefined;
      let timeSeries: { time: string; value: number }[] | undefined;
      
      const today = new Date();

      if (mode === 'single') {
        if (isAfter(date, today)) {
          setPolygonData(polygon.id, { dataStatus: 'success', value: undefined }); // Future date
          return;
        }
        const formattedDate = format(date, 'yyyy-MM-dd');
        const data = await fetchWeatherData(latitude, longitude, [dataSource], formattedDate, formattedDate);
        if (data?.hourly) {
          const dateStr = format(date, "yyyy-MM-dd'T'HH:00");
          const index = data.hourly.time.findIndex(t => t === dateStr);
          if (index !== -1) {
            value = data.hourly[dataSource][index];
          }
        }
      } else if (range) {
        const intervalDays = eachDayOfInterval({ start: range[0], end: range[1] }).filter(d => !isAfter(d, today));
        
        if(intervalDays.length > 0) {
            const startDate = format(intervalDays[0], 'yyyy-MM-dd');
            const endDate = format(intervalDays[intervalDays.length - 1], 'yyyy-MM-dd');

            const data = await fetchWeatherData(latitude, longitude, [dataSource], startDate, endDate);
            
            if (data?.hourly) {
                timeSeries = data.hourly.time.map((t, i) => ({
                    time: t,
                    value: data.hourly[dataSource][i],
                }));
                const sum = timeSeries.reduce((acc, curr) => acc + curr.value, 0);
                averageValue = sum / timeSeries.length;
                value = averageValue;
            }
        } else {
             value = undefined;
        }
      }

      setPolygonData(polygon.id, {
        dataStatus: 'success',
        value,
        averageValue,
        timeSeries,
      });

    } catch (error) {
      console.error('Failed to fetch weather data for polygon', polygon.id, error);
      setPolygonData(polygon.id, { dataStatus: 'error' });
    }
  },
  500
);

export const useInitializeWeatherData = () => {
  const { polygons, setPolygonData, getPolygonColor } = usePolygonStore(state => ({
    polygons: state.polygons,
    setPolygonData: (id, data) => {
       usePolygonStore.setState(immer => {
          const p = immer.polygons.find(p => p.id === id);
          if(p) {
            Object.assign(p, data);
          }
       });
    },
    getPolygonColor: state.getPolygonColor
  }));
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  
  useEffect(() => {
    polygons.forEach((polygon) => {
      if (polygon.dataSource) {
        debouncedFetch(
          polygon,
          selectedDate,
          selectedRange,
          mode,
          polygon.dataSource,
          (id, data) => usePolygonStore.setState(immer => {
              const p = immer.polygons.find(p => p.id === id);
              if(p) {
                Object.assign(p, data);
              }
          })
        );
      }
    });
  }, [polygons, selectedDate, selectedRange, mode, setPolygonData]);

  // This hook doesn't render anything itself
  return null;
};
