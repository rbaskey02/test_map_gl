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
  
  const greaterThanRules = rules
    .filter(rule => rule.operator === '>=' || rule.operator === '>')
    .sort((a, b) => b.value - a.value);

  for (const rule of greaterThanRules) {
    if (rule.operator === '>=' && value >= rule.value) {
      return rule.color;
    }
    if (rule.operator === '>' && value > rule.value) {
      return rule.color;
    }
  }

  const lessThanRules = rules
    .filter(rule => rule.operator === '<=' || rule.operator === '<')
    .sort((a, b) => a.value - b.value);

  for (const rule of lessThanRules) {
    if (rule.operator === '<=' && value <= rule.value) {
      return rule.color;
    }
    if (rule.operator === '<' && value < rule.value) {
      return rule.color;
    }
  }

  return matchedColor;
};


export const useInitializeWeatherData = () => {
  const { polygons, updatePolygonProperties } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  const { rules, dataSource } = useDataSettingsStore();

  useEffect(() => {
    const processData = async () => {
      if (polygons.length === 0) return;

      for (const polygon of polygons) {
        // Ensure the polygon's data source is up-to-date with the global one
        if (polygon.properties.dataSource !== dataSource) {
          updatePolygonProperties(polygon.id as string, { dataSource });
        }
        
        try {
          const centroid = turf.centroid(polygon as Feature<Polygon>);
          const [longitude, latitude] = centroid.geometry.coordinates;
          const variable = dataSource;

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
            let allValues: number[] = [];

            const startStr = format(rangeStart, 'yyyy-MM-dd');
            const endStr = format(rangeEnd, 'yyyy-MM-dd');

            const data = await fetchWeatherData(latitude, longitude, variable, startStr, endStr);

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
  }, [polygons, mode, selectedDate, selectedRange, rules, dataSource, updatePolygonProperties]);
};
