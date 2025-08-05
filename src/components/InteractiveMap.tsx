'use client';
import React, { useRef, useEffect, useState } from 'react';
import mapboxgl, { Map, Marker } from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { usePolygonStore } from '@/store/usePolygonStore';

const InteractiveMap = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const { addPolygon, polygons, getPolygonColor, removePolygon, updatePolygon, setSelectedPolygonId } = usePolygonStore();
  
  const [mapLoaded, setMapLoaded] = useState(false);
  const [tokenError, setTokenError] = useState(false);

  useEffect(() => {
    if (mapRef.current || !mapContainer.current) return; // Initialize map only once

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!mapboxToken || mapboxToken === 'YOUR_MAPBOX_ACCESS_TOKEN' || mapboxToken.trim() === '') {
      console.error("Mapbox token not found or is a placeholder. Please set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in your .env.local file.");
      setTokenError(true);
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    mapRef.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 11,
      dragPan: true,
    });

    const draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: 'simple_select',
      userProperties: true,
    });
    drawRef.current = draw;
    
    mapRef.current.addControl(draw, 'top-left');

    const handleMapLoad = () => {
      setMapLoaded(true);

      mapRef.current?.on('draw.create', (e) => {
        const feature = e.features[0];
        if (feature.geometry.type === 'Polygon') {
           if (feature.geometry.coordinates[0].length < 4) { 
             alert("A polygon must have at least 3 points.");
             (drawRef.current as any).delete(feature.id as string);
             return;
          }
          if (feature.geometry.coordinates[0].length > 13) { 
             alert("A polygon cannot have more than 12 points.");
             (drawRef.current as any).delete(feature.id as string);
             return;
          }
          addPolygon(feature as any);
          // Don't re-add to draw, it's already there.
          // Select the new feature.
          const featureIds = e.features.map(f => f.id);
          setTimeout(() => {
              if (drawRef.current) {
                (drawRef.current as any).changeMode('simple_select', { featureIds });
              }
          }, 0);
          setSelectedPolygonId(feature.id as string);
        }
      });
      
      mapRef.current?.on('draw.delete', (e) => {
        e.features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      });

      mapRef.current?.on('draw.update', (e) => {
         e.features.forEach((feature) => {
           updatePolygon(feature as any);
         });
      });
      
      mapRef.current?.on('draw.selectionchange', (e) => {
        if (e.features.length > 0) {
            setSelectedPolygonId(e.features[0].id as string);
        } else {
            setSelectedPolygonId(null);
        }
      });
    };
    
    mapRef.current.on('load', handleMapLoad);

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    
    const map = mapRef.current;
    
    polygons.forEach(polygon => {
      const sourceId = `polygon-source-${polygon.id}`;
      const layerId = `polygon-layer-${polygon.id}`;
      const outlineLayerId = `polygon-outline-layer-${polygon.id}`;
      const labelLayerId = `polygon-label-layer-${polygon.id}`;
      const labelSourceId = `label-source-${polygon.id}`;

      const source = map.getSource(sourceId) as mapboxgl.GeoJSONSource;
      
      if (source) {
        source.setData(polygon.feature);
      } else {
        map.addSource(sourceId, {
          type: 'geojson',
          data: polygon.feature,
        });
      }

      if (!map.getLayer(layerId)) {
        map.addLayer({
          id: layerId,
          type: 'fill',
          source: sourceId,
          paint: {},
        });
      }
      
      if (!map.getLayer(outlineLayerId)) {
        map.addLayer({
          id: outlineLayerId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 2,
          },
        });
      }
      
      map.setPaintProperty(layerId, 'fill-color', getPolygonColor(polygon.id));
      map.setPaintProperty(layerId, 'fill-opacity', 0.6);

      const labelSource = map.getSource(labelSourceId) as mapboxgl.GeoJSONSource;
      const labelData = {
          type: 'Feature',
          geometry: { type: 'Point' as const, coordinates: polygon.center },
          properties: {},
      };
      if (labelSource) {
          labelSource.setData(labelData);
      } else {
          map.addSource(labelSourceId, { type: 'geojson', data: labelData });
      }

      if (!map.getLayer(labelLayerId)) {
        map.addLayer({
            id: labelLayerId,
            type: 'symbol',
            source: labelSourceId,
            layout: {
              'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
              'text-offset': [0, 0],
              'text-anchor': 'center',
              'text-allow-overlap': true,
              'text-ignore-placement': true,
              'text-size': 12,
            },
            paint: {
              'text-color': '#ffffff',
              'text-halo-color': '#000000',
              'text-halo-width': 1,
            }
          });
      }
      
      let labelText = `${polygon.dataSource?.replace(/_/g, ' ') || 'N/A'}`;
      if (polygon.dataStatus === 'loading') {
        labelText += '\nLoading...';
      } else if (polygon.dataStatus === 'error') {
        labelText += '\nError';
      } else if (polygon.dataStatus === 'success' && polygon.value !== undefined) {
        labelText += `\n${polygon.value.toFixed(2)}`;
      } else if (polygon.dataStatus === 'future') {
        labelText += `\nFuture Data`;
      }
      
      map.setLayoutProperty(labelLayerId, 'text-field', labelText);
    });

    // Cleanup for removed polygons
    const currentMapSourceIds = map.getStyle().sources ? Object.keys(map.getStyle().sources) : [];
    const polygonIdsInStore = new Set(polygons.map(p => `polygon-source-${p.id}`));
    const labelIdsInStore = new Set(polygons.map(p => `label-source-${p.id}`));
    
    currentMapSourceIds.forEach(sourceId => {
        if (sourceId.startsWith('polygon-source-') && !polygonIdsInStore.has(sourceId)) {
            const id = sourceId.replace('polygon-source-', '');
            const layerId = `polygon-layer-${id}`;
            const outlineId = `polygon-outline-layer-${id}`;
            if (map.getLayer(outlineId)) map.removeLayer(outlineId);
            if (map.getLayer(layerId)) map.removeLayer(layerId);
            if (map.getSource(sourceId)) map.removeSource(sourceId);
        }
        if (sourceId.startsWith('label-source-') && !labelIdsInStore.has(sourceId)) {
            const id = sourceId.replace('label-source-', '');
            const labelLayerId = `polygon-label-layer-${id}`;
            if (map.getLayer(labelLayerId)) map.removeLayer(labelLayerId);
            if (map.getSource(sourceId)) map.removeSource(sourceId);
        }
    });

  }, [polygons, mapLoaded, getPolygonColor, removePolygon, updatePolygon, addPolygon, setSelectedPolygonId]);

  if (tokenError) {
    return (
        <div className="flex items-center justify-center h-full bg-destructive/10 text-destructive-foreground p-8 text-center">
            <div className='max-w-md'>
                <h3 className='font-bold text-lg mb-2'>Map Configuration Error</h3>
                <p>Map could not be loaded. The Mapbox Access Token is missing or invalid.</p>
                <p className='mt-4 text-sm'>Please create a <code className='bg-destructive/20 px-1 py-0.5 rounded'>.env.local</code> file in the root of your project and add your token:<br/><br/><code className='bg-destructive/20 px-1 py-0.5 rounded'>NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=YOUR_TOKEN_HERE</code></p>
                <p className="mt-2 text-xs">After adding the token, you may need to restart the development server.</p>
            </div>
        </div>
    );
  }

  return <div ref={mapContainer} className="absolute inset-0" />;
};

export default InteractiveMap;
