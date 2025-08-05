'use client';

import { useEffect, useState } from 'react';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';
import { fetchTemperatureData } from '@/utils/apiUtils';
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
      
      if (rangeEndDate > today) {
        rangeEndDate = today;
      }

      const newData = await fetchTemperatureData(latitude, longitude, rangeStartDate, rangeEndDate, polygonState.dataSource);
      
      if (newData.length === 0) {
        updatePolygonColor(polygonState.id, '#808080');
        return;
      }
      
      const startIndex = startHour % 24;
      const endIndex = (endHour % 24) + (Math.floor(endHour/24) - Math.floor(startHour/24)) * 24;
      const relevantData = newData.slice(startIndex, endIndex + 1);
      const filteredNewData = relevantData.filter((value): value is number => value !== null);

      if (filteredNewData.length === 0) {
        // No data for the selected range, maybe set to a default/gray color
        updatePolygonColor(polygonState.id, '#808080');
        return;
      }

      try {
        const aiResponse = await updateDataAverages({
          polygonId: polygonState.id,
          currentData: polygonState.rawHourlyData || [],
          newData: filteredNewData,
          threshold: 1.0, // Significance threshold of 1 degree change
        });
  
        if (aiResponse.significantChanges) {
          const average = aiResponse.updatedData.reduce((a, b) => a + b, 0) / aiResponse.updatedData.length;
          const newColor = getColorFromRules(average, polygonState.rules);
          
          updatePolygonData(polygonState.id, {
            rawHourlyData: aiResponse.updatedData,
            currentAverage: average,
            color: newColor,
          });
        } else {
           const currentAverage = polygonState.currentAverage;
           const newColor = getColorFromRules(currentAverage, polygonState.rules);
           if(polygonState.color !== newColor) {
              updatePolygonColor(polygonState.id, newColor);
           }
        }
      } catch (error) {
        console.error("AI service failed, using fallback:", error);
        // Fallback logic if AI service fails
        const average = filteredNewData.reduce((a, b) => a + b, 0) / filteredNewData.length;
        const newColor = getColorFromRules(average, polygonState.rules);
        updatePolygonData(polygonState.id, {
          rawHourlyData: filteredNewData,
          currentAverage: average,
          color: newColor,
        });
      }
    };

    Object.values(polygons).forEach(fetchAndUpdateData);
  }, [isMounted, polygons, timelineRange, timelineMode, updatePolygonData, updatePolygonColor]);
  
  return (
    <div className="relative h-screen w-screen flex flex-col bg-background">
      <header className="flex-shrink-0">
        <TimelineSlider />
      </header>
      <main className="flex-grow relative">
        <InteractiveMap />
        <Sidebar />
      </main>
    </div>
  );
}
