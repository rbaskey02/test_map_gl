'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { fetchTemperatureData } from '@/lib/meteo';
import { getColorFromRules } from '@/lib/color';
import { updateDataAverages } from '@/ai/flows/intelligent-data-refresh';
import { subDays, addDays, startOfDay } from 'date-fns';
import { centroid } from '@turf/turf';

import MeteoMap from './MeteoMap';
import Timeline from './Timeline';
import AppSidebar from './AppSidebar';

export default function Dashboard() {
  const { polygons, timelineRange, updatePolygonData, updatePolygonColor } = useAppStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const today = startOfDay(new Date());
    const startDate = subDays(today, 15);

    const [startHour, endHour] = timelineRange;

    const fetchAndUpdateData = async (polygonState: ReturnType<typeof useAppStore.getState>['polygons'][string]) => {
      const center = centroid(polygonState.geojson);
      const [longitude, latitude] = center.geometry.coordinates;

      const rangeStartDate = addDays(startDate, Math.floor(startHour / 24));
      const rangeEndDate = addDays(startDate, Math.floor(endHour / 24));

      const newData = await fetchTemperatureData(latitude, longitude, rangeStartDate, rangeEndDate, polygonState.dataSource);
      
      if (newData.length === 0) {
        updatePolygonColor(polygonState.id, '#808080');
        return;
      }
      
      const relevantData = newData.slice(startHour % 24, (endHour % 24) + (Math.floor(endHour/24) - Math.floor(startHour/24)) * 24 + 1);

      const aiResponse = await updateDataAverages({
        polygonId: polygonState.id,
        currentData: polygonState.rawHourlyData || [],
        newData: relevantData,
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
    };

    Object.values(polygons).forEach(fetchAndUpdateData);
  }, [isMounted, polygons, timelineRange, updatePolygonData, updatePolygonColor]);
  
  return (
    <div className="relative h-screen w-screen flex flex-col bg-background">
      <header className="flex-shrink-0">
        <Timeline />
      </header>
      <main className="flex-grow relative">
        <MeteoMap />
        <AppSidebar />
      </main>
    </div>
  );
}
