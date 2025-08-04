
import { useEffect, useRef } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { useDataSettingsStore, ColorRule } from '@/store/useDataSettingsStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { Feature, Polygon } from 'geojson';
import * as turf from '@turf/turf';
import { format, eachDayOfInterval, startOfDay, isFuture, isValid } from 'date-fns';
import { produce } from 'immer';

const applyColorRule = (value: number, rules: ColorRule[]): string => {
  let matchedColor = '#3F51B5'; // Default color

  const sortedRules = [...rules].sort((a, b) => {
    if (a.operator.startsWith('>') && b.operator.startsWith('>')) {
      return b.value - a.value;
    }
    if (a.operator.startsWith('<') && b.operator.startsWith('<')) {
      return a.value - b.value;
    }
    return 0;
  });

  let bestMatch: ColorRule | null = null;

  for (const rule of sortedRules) {
    let matched = false;
    switch (rule.operator) {
      case '>=':
        if (value >= rule.value) matched = true;
        break;
      case '>':
        if (value > rule.value) matched = true;
        break;
      case '<=':
        if (value <= rule.value) matched = true;
        break;
      case '<':
        if (value < rule.value) matched = true;
        break;
    }
    if (matched) {
      if (rule.operator.startsWith('>')) {
         bestMatch = rule;
         break; // Since they are sorted descending, first match is best
      }
       if (rule.operator.startsWith('<')) {
         bestMatch = rule;
         break; // Since they are sorted ascending, first match is best
      }
    }
  }
  
  const greaterThanRules = rules.filter(r => (r.operator === '>=' || r.operator === '>') && (value >= r.value));
  if (greaterThanRules.length > 0) {
    const bestGreaterThanRule = greaterThanRules.reduce((best, current) => current.value > best.value ? current : best);
    return bestGreaterThanRule.color;
  }

  return bestMatch ? bestMatch.color : matchedColor;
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

              let value: number | null = null;

              if (mode === 'single') {
                 if (isFuture(selectedDate)) {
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
                const selectedTimestamp = selectedDate.toISOString().slice(0, 13);
                const closestIndex = time.findIndex((t: string) => t.startsWith(selectedTimestamp));

                if (closestIndex !== -1) {
                  value = values[closestIndex];
                }
              } else {
                const [rangeStart, rangeEnd] = selectedRange;
                 if (!isValid(rangeStart) || !isValid(rangeEnd)) {
                  return polygon; 
                }

                let allValues: number[] = [];

                const validInterval = {
                    start: startOfDay(rangeStart),
                    end: startOfDay(rangeEnd)
                }

                if (!isFuture(validInterval.start)) {
                    const intervalDays = eachDayOfInterval(validInterval).filter(d => !isFuture(d));
                    
                    for(const day of intervalDays) {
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
                } else if (isFuture(mode === 'single' ? selectedDate : selectedRange[0])) {
                  draft.properties.value = 'Future';
                  draft.properties.color = '#808080';
                }
                else {
                  draft.properties.color = '#808080'; // Default grey for no data
                  draft.properties.value = 'N/A';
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
  }, [polygons, mode, selectedDate, selectedRange, rules, dataSource, setPolygons]);
};
