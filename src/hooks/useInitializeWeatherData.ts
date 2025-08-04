
import { useEffect, useRef } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { useDataSettingsStore, ColorRule } from '@/store/useDataSettingsStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { Feature, Polygon } from 'geojson';
import * as turf from '@turf/turf';
import { format, eachDayOfInterval, startOfDay, isValid, isSameDay, isAfter, endOfDay, isBefore, startOfHour, min, max } from 'date-fns';
import { produce } from 'immer';

const applyColorRule = (value: number, rules: ColorRule[]): string => {
  const defaultColor = '#3F51B5';

  const greaterThanRules = rules.filter(r => r.operator === '>' || r.operator === '>=');
  const lessThanRules = rules.filter(r => r.operator === '<' || r.operator === '<=');

  // Sort descending, so we match the highest applicable value first
  greaterThanRules.sort((a, b) => b.value - a.value);
  for (const rule of greaterThanRules) {
    if (rule.operator === '>=' && value >= rule.value) {
      return rule.color;
    }
    if (rule.operator === '>' && value > rule.value) {
      return rule.color;
    }
  }

  // Sort ascending, so we match the lowest applicable value first
  lessThanRules.sort((a, b) => a.value - b.value);
  for (const rule of lessThanRules) {
    if (rule.operator === '<=' && value <= rule.value) {
      return rule.color;
    }
    if (rule.operator === '<' && value < rule.value) {
      return rule.color;
    }
  }
  
  return defaultColor;
};


export const useInitializeWeatherData = () => {
  const { polygons, setPolygons } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  const { rules, dataSource } = useDataSettingsStore();
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    debounceTimeout.current = setTimeout(() => {
      const processData = async () => {
        if (polygons.length === 0) return;

        const newPolygons = await Promise.all(
          polygons.map(async (polygon) => {
            try {
              const centroid = turf.centroid(polygon as Feature<Polygon>);
              const [longitude, latitude] = centroid.geometry.coordinates;
              const variable = dataSource;
              const now = new Date();

              let value: number | null = null;
              
              if (mode === 'single') {
                if (isAfter(selectedDate, now)) {
                   return produce(polygon, draft => {
                    draft.properties.dataSource = dataSource;
                    draft.properties.value = 'Future';
                    draft.properties.color = '#808080';
                  });
                }
                
                const fetchDate = format(selectedDate, 'yyyy-MM-dd');
                const data = await fetchWeatherData(latitude, longitude, variable, fetchDate, fetchDate);

                if (!data.hourly || !data.hourly[variable]) {
                  console.warn(`Data source ${variable} not found in API response for polygon ${polygon.id}`);
                  return produce(polygon, draft => {
                    draft.properties.dataSource = dataSource;
                    draft.properties.value = 'N/A';
                    draft.properties.color = '#808080';
                  });
                }
                
                const { time, [variable]: values } = data.hourly;
                const selectedTimestamp = selectedDate.toISOString().slice(0, 13); // YYYY-MM-DDTHH
                const closestIndex = time.findIndex((t: string) => t.startsWith(selectedTimestamp));

                if (closestIndex !== -1) {
                  value = values[closestIndex];
                }
              } else {
                let [rangeStart, rangeEnd] = selectedRange;

                // Clamp range to not be in the future
                rangeStart = min([rangeStart, now]);
                rangeEnd = min([rangeEnd, now]);
                
                 if (!isValid(rangeStart) || !isValid(rangeEnd) || isBefore(rangeEnd, rangeStart)) {
                  return produce(polygon, draft => {
                    draft.properties.dataSource = dataSource;
                    draft.properties.value = 'Future';
                    draft.properties.color = '#808080';
                  }); 
                }

                let allValues: number[] = [];
                
                const interval = {
                    start: startOfDay(rangeStart),
                    end: endOfDay(rangeEnd)
                }

                const intervalDays = eachDayOfInterval(interval);
                
                for(const day of intervalDays) {
                    if (isAfter(day, now)) continue;
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const data = await fetchWeatherData(latitude, longitude, variable, dateStr, dateStr);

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
                }

                if (allValues.length > 0) {
                  const sum = allValues.reduce((acc, val) => acc + val, 0);
                  value = sum / allValues.length;
                }
              }
              
              return produce(polygon, draft => {
                draft.properties.dataSource = dataSource;
                if (value !== null && !isNaN(value)) {
                  draft.properties.color = applyColorRule(value, rules);
                  draft.properties.value = value.toFixed(2);
                } else {
                  let isFuture = false;
                  if (mode === 'single') {
                    isFuture = isAfter(selectedDate, now);
                  } else {
                    const [rangeStart] = selectedRange;
                    isFuture = isAfter(rangeStart, now);
                  }

                   if (isFuture) {
                     draft.properties.value = 'Future';
                  } else {
                     draft.properties.value = 'N/A';
                  }
                  draft.properties.color = '#808080'; // Default grey
                }
              });

            } catch (error) {
              console.error(`Failed to process data for polygon ${polygon.id}:`, error);
              return produce(polygon, draft => {
                draft.properties.dataSource = dataSource;
                draft.properties.value = 'Error';
                draft.properties.color = '#F44336';
              });
            }
          })
        );
        
        setPolygons(newPolygons);
      };

      processData();
    }, 500);

    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [polygons.length, mode, selectedDate, selectedRange, rules, dataSource, setPolygons]);
};
