import { useEffect } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { useDataSettingsStore, ColorRule } from '@/store/useDataSettingsStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { Feature, Polygon } from 'geojson';
import * as turf from '@turf/turf';
import { format, differenceInDays, addDays } from 'date-fns';

const applyColorRule = (value: number, rules: ColorRule[]): string => {
  let matchedColor = '#3F51B5'; // Default color
  let bestMatchValue = -Infinity;

  const sortedRules = [...rules].sort((a, b) => a.value - b.value);

  for (const rule of sortedRules) {
    let isMatch = false;
    switch (rule.operator) {
      case '<':
        if (value < rule.value) isMatch = true;
        break;
      case '<=':
        if (value <= rule.value) isMatch = true;
        break;
      case '>':
        if (value > rule.value) isMatch = true;
        break;
      case '>=':
        if (value >= rule.value) isMatch = true;
        break;
    }
    if (isMatch) {
      if (['>', '>='].includes(rule.operator)) {
        if (rule.value > bestMatchValue) {
          bestMatchValue = rule.value;
          matchedColor = rule.color;
        }
      } else {
         matchedColor = rule.color;
         return matchedColor;
      }
    }
  }

  return matchedColor;
};


export const useInitializeWeatherData = () => {
  const { polygons, updatePolygonProperties } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  const { rules } = useDataSettingsStore();

  useEffect(() => {
    const processData = async () => {
      if (polygons.length === 0) return;

      for (const polygon of polygons) {
        try {
          const centroid = turf.centroid(polygon as Feature<Polygon>);
          const [longitude, latitude] = centroid.geometry.coordinates;
          const variable = polygon.properties.dataSource;

          let value: number | null = null;

          if (mode === 'single') {
            const fetchDate = format(selectedDate, 'yyyy-MM-dd');
            const data = await fetchWeatherData(latitude, longitude, variable, fetchDate, fetchDate);

            if (!data.hourly || !data.hourly[variable]) {
              console.warn(`Data source ${variable} not found in API response for polygon ${polygon.id}`);
              continue;
            }
            
            const { time, [variable]: values } = data.hourly;
            const selectedTimestamp = selectedDate.toISOString().slice(0, 13);
            const closestIndex = time.findIndex((t: string) => t.startsWith(selectedTimestamp));

            if (closestIndex !== -1) {
              value = values[closestIndex];
            }
          } else {
            const [rangeStart, rangeEnd] = selectedRange;
            const totalDays = differenceInDays(rangeEnd, rangeStart) + 1;
            let allValues: number[] = [];

            for (let i = 0; i < totalDays; i++) {
                const currentDate = addDays(rangeStart, i);
                const fetchDate = format(currentDate, 'yyyy-MM-dd');

                try {
                    const data = await fetchWeatherData(latitude, longitude, variable, fetchDate, fetchDate);
                    if (data.hourly && data.hourly[variable]) {
                       const { time, [variable]: hourlyValues } = data.hourly;
                       const relevantValues = time.reduce((acc: number[], t: string, index: number) => {
                           const eventDate = new Date(t);
                           if (eventDate >= rangeStart && eventDate <= rangeEnd) {
                               acc.push(hourlyValues[index]);
                           }
                           return acc;
                       }, []);
                       allValues.push(...relevantValues);
                    }
                } catch (error) {
                    console.error(`Failed to fetch data for ${fetchDate}`, error);
                }
            }

            if (allValues.length > 0) {
              const sum = allValues.reduce((acc, val) => acc + val, 0);
              value = sum / allValues.length;
            }
          }
          
          if (value !== null && !isNaN(value)) {
            const color = applyColorRule(value, rules);
            updatePolygonProperties(polygon.id as string, { 
              color,
              value: value.toFixed(2),
             });
          } else {
            updatePolygonProperties(polygon.id as string, { 
              color: '#808080', // Default grey for no data
              value: 'N/A'
             });
          }
        } catch (error) {
          console.error(`Failed to process data for polygon ${polygon.id}:`, error);
           updatePolygonProperties(polygon.id as string, { 
              color: '#808080',
              value: 'Error'
             });
        }
      }
    };

    processData();
  }, [polygons, mode, selectedDate, selectedRange, rules, updatePolygonProperties]);
};
