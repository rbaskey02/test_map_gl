
'use client';

import { useEffect, useState } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { fetchWeatherData } from '@/utils/apiUtils';
import { getColorFromRules } from '@/utils/colorUtils';
import { updateDataAverages } from '@/ai/flows/intelligent-data-refresh';
import { subDays, addDays, startOfDay } from 'date-fns';
import { centroid } from '@turf/turf';

import InteractiveMap from './InteractiveMap';
import TimelineSlider from './TimelineSlider';
import Sidebar from './Sidebar';

export default function Dashboard() {
  const { polygons, updatePolygonData, updatePolygonColor } = usePolygonStore();
  const { timelineRange, timelineMode } = useTimelineStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const today = startOfDay(new Date());
    const startDate = subDays(today, 15);

    const [startHour, endHour] = timelineMode === 'point' ? [timelineRange[0], timelineRange[0]] : timelineRange;

    const fetchAndUpdateData = async (polygonState: ReturnType<typeof usePolygonStore.getState>['polygons'][string]) => {
      const center = centroid(polygonState.geojson);
      const [longitude, latitude] = center.geometry.coordinates;

      const rangeStartDate = addDays(startDate, Math.floor(startHour / 24));
      let rangeEndDate = addDays(startDate, Math.floor(endHour / 24));
      
      if (rangeEndDate > new Date()) {
        rangeEndDate = new Date();
      }

      const newData = await fetchWeatherData(latitude, longitude, rangeStartDate, rangeEndDate, polygonState.dataSource);
      
      const totalHoursInRange = (endHour - startHour) + 1;
      const startIndex = startHour % 24 + Math.floor(startHour / 24) * 24 - Math.floor(startHour / 24) * 24;
      
      const relevantData = newData.slice(startIndex, startIndex + totalHoursInRange);
      const filteredNewData = relevantData.filter((value): value is number => value !== null && !isNaN(value));

      if (filteredNewData.length === 0) {
        updatePolygonData(polygonState.id, {
          rawHourlyData: [],
          currentAverage: null,
          color: '#808080'
        });
        return;
      }
      
      const handleDataUpdate = (data: number[]) => {
        const average = data.reduce((a, b) => a + b, 0) / data.length;
        const newColor = getColorFromRules(average, polygonState.rules);
        
        updatePolygonData(polygonState.id, {
          rawHourlyData: data,
          currentAverage: average,
          color: newColor,
        });
      };
      
      try {
        const aiResponse = await updateDataAverages({
          polygonId: polygonState.id,
          currentData: polygonState.rawHourlyData || [],
          newData: filteredNewData,
          threshold: 1.0, // Significance threshold of 1 degree change
        });
  
        if (aiResponse.significantChanges) {
          handleDataUpdate(aiResponse.updatedData);
        } else {
           const currentAverage = polygonState.currentAverage;
           if(currentAverage === null) {
              handleDataUpdate(filteredNewData);
              return;
           }
           const newColor = getColorFromRules(currentAverage, polygonState.rules);
           if(polygonState.color !== newColor) {
              updatePolygonColor(polygonState.id, newColor);
           }
        }
      } catch (error) {
        console.error("AI service failed, using fallback:", error);
        handleDataUpdate(filteredNewData);
      }
    };

    Object.values(polygons).forEach(fetchAndUpdateData);
  }, [isMounted, polygons, timelineRange, timelineMode, updatePolygonData, updatePolygonColor]);
  
  return (
    <div className="relative h-screen w-screen flex flex-col bg-background">
      <header className="flex-shrink-0 bg-card border-b border-border p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">MeteoMapper</h1>
      </header>
      <div className="flex-shrink-0">
        <TimelineSlider />
      </div>
      <main className="flex-grow relative">
        <InteractiveMap />
        <Sidebar />
      </main>
    </div>
  );
}
