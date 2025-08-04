import { useEffect } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { useDataSettingsStore, ColorRule } from '@/store/useDataSettingsStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { Feature, Polygon } from 'geojson';
import * as turf from '@turf/turf';
import { format } from 'date-fns';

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
      // For '>' and '>=' we want the tightest lower bound, which is the largest value
      if (['>', '>='].includes(rule.operator)) {
        if (rule.value > bestMatchValue) {
          bestMatchValue = rule.value;
          matchedColor = rule.color;
        }
      } else {
        // For '<' and '<=' we take the first match as rules are sorted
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
  const { dataSource, rules } = useDataSettingsStore();

  useEffect(() => {
    const processData = async () => {
      if (polygons.length === 0) return;

      for (const polygon of polygons) {
        try {
          const centroid = turf.centroid(polygon as Feature<Polygon>);
          const [longitude, latitude] = centroid.geometry.coordinates;

          const startDate = format(selectedRange[0], 'yyyy-MM-dd');
          const endDate = format(selectedRange[1], 'yyyy-MM-dd');
          
          const data = await fetchWeatherData(
            latitude,
            longitude,
            polygon.properties.dataSource,
            startDate,
            endDate
          );

          if (!data.hourly || !data.hourly[polygon.properties.dataSource]) {
              console.warn(`Data source ${polygon.properties.dataSource} not found in API response for polygon ${polygon.id}`);
              continue;
          }

          let value: number | null = null;
          const { time, [polygon.properties.dataSource]: values } = data.hourly;

          if (mode === 'single') {
            const selectedTimestamp = selectedDate.toISOString().slice(0, 16); 
            const closestIndex = time.findIndex((t: string) => t.startsWith(selectedTimestamp.slice(0,13)));

            if (closestIndex !== -1) {
              value = values[closestIndex];
            }
          } else {
            const startIndex = time.findIndex((t: string) => new Date(t) >= selectedRange[0]);
            const endIndex = time.findIndex((t: string) => new Date(t) > selectedRange[1]);
            const relevantValues = values.slice(startIndex, endIndex === -1 ? undefined : endIndex);
            
            if (relevantValues.length > 0) {
              const sum = relevantValues.reduce((acc: number, val: number) => acc + val, 0);
              value = sum / relevantValues.length;
            }
          }
          
          if (value !== null) {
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
  }, [polygons, mode, selectedDate, selectedRange, dataSource, rules, updatePolygonProperties]);
};
