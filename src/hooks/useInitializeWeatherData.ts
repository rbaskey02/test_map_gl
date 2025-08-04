import { useEffect, useRef } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { useDataSettingsStore, ColorRule } from '@/store/useDataSettingsStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { Feature, Polygon } from 'geojson';
import * as turf from '@turf/turf';
import { format, differenceInDays, addDays, eachDayOfInterval, startOfDay, isFuture } from 'date-fns';
import { produce } from 'immer';

const applyColorRule = (value: number, rules: ColorRule[]): string => {
  let matchedColor = '#3F51B5'; // Default color

  const sortedRules = [...rules].sort((a, b) => {
    // A simple sort should be sufficient if we find the best match later
    return b.value - a.value;
  });

  let bestMatch: { rule: ColorRule; matched: boolean } | null = null;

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
      // Find the tightest bound for the match
      if (!bestMatch || Math.abs(rule.value - value) < Math.abs(bestMatch.rule.value - value)) {
        bestMatch = { rule, matched: true };
      }
    }
  }

  // A specific override for ">" and ">=" to pick the highest value rule that matches
  const greaterThanRules = rules.filter(r => (r.operator === '>=' || r.operator === '>') && (value >= r.value));
  if(greaterThanRules.length > 0){
    const bestGreaterThanRule = greaterThanRules.reduce((best, current) => current.value > best.value ? current : best);
     if (bestMatch && bestGreaterThanRule.value > bestMatch.rule.value) {
        return bestGreaterThanRule.color;
     }
     if (bestMatch?.rule.operator.startsWith('<')) {
        // if we have a better match with > and <, we need to compare them
     } else {
      return bestGreaterThanRule.color;
     }
  }
  

  return bestMatch ? bestMatch.rule.color : matchedColor;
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
                let allValues: number[] = [];

                const intervalDays = eachDayOfInterval({
                    start: startOfDay(rangeStart),
                    end: startOfDay(rangeEnd)
                });
                
                for(const day of intervalDays) {
                    if (isFuture(day)) continue; // Skip future dates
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
              
              const newPolygon = produce(polygon, draft => {
                draft.properties.dataSource = dataSource;
                if (value !== null && !isNaN(value)) {
                  draft.properties.color = applyColorRule(value, rules);
                  draft.properties.value = value.toFixed(2);
                } else {
                  draft.properties.color = '#808080'; // Default grey for no data
                  draft.properties.value = 'N/A';
                }
              });
              return newPolygon;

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
    }, 500); // 500ms debounce delay

    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
  }, [polygons, mode, selectedDate, selectedRange, rules, dataSource, setPolygons]);
};
