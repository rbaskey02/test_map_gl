'use client';
import React, { useRef, useEffect, useState } from 'react';
import mapboxgl, { Map, Marker } from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import { usePolygonStore } from '@/store/usePolygonStore';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN!;

const InteractiveMap = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const { addPolygon, polygons, getPolygonColor, removePolygon, updatePolygon } = usePolygonStore();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (mapRef.current || !mapboxToken || mapboxToken === 'YOUR_MAPBOX_ACCESS_TOKEN' || !mapContainer.current) {
      return;
    }

    mapRef.current = new mapboxgl.Map({
      container: mapContainer.current!,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 11,
      interactive: true,
      dragPan: true,
      zoomEnable: false,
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

    const onMapLoad = () => {
      setIsMapLoaded(true);

      mapRef.current!.on('draw.create', (e) => {
        const feature = e.features[0];
        if (feature.geometry.type === 'Polygon') {
          if (feature.geometry.coordinates[0].length < 4) {
             alert("A polygon must have at least 3 points.");
             draw.delete(feature.id as string);
             return;
          }
          if (feature.geometry.coordinates[0].length > 13) {
             alert("A polygon cannot have more than 12 points.");
             draw.delete(feature.id as string);
             return;
          }
          addPolygon(feature as any);
        }
      });
      mapRef.current!.on('draw.delete', (e) => {
        e.features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      });
      mapRef.current!.on('draw.update', (e) => {
         e.features.forEach((feature) => {
           updatePolygon(feature as any);
         });
      });
    };

    mapRef.current.on('load', onMapLoad);
    
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      setIsMapLoaded(false);
    };
  }, []);

  useEffect(() => {
    if (!isMapLoaded || !mapRef.current) return;
    
    const map = mapRef.current;

    // A set to keep track of polygon IDs that are currently on the map
    const onMapPolygonIds = new Set<string | number>();

    polygons.forEach(polygon => {
      onMapPolygonIds.add(polygon.id);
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

        map.addLayer({
          id: layerId,
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': getPolygonColor(polygon.id),
            'fill-opacity': 0.6,
          },
        });

        map.addLayer({
          id: outlineLayerId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': '#FFF',
            'line-width': 2,
          },
        });
        
        map.addSource(labelSourceId, {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: polygon.center }, properties: {} }],
            },
          });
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
              'text-field': '' // Will be set below
            },
            paint: {
              'text-color': '#ffffff'
            }
          });
      }
      
      map.setPaintProperty(layerId, 'fill-color', getPolygonColor(polygon.id));

      let labelText = `${polygon.dataSource || 'N/A'}`;
      if (polygon.dataStatus === 'loading') {
        labelText += '\nLoading...';
      } else if (polygon.dataStatus === 'error') {
        labelText += '\nError';
      } else if (polygon.dataStatus === 'success' && polygon.value !== undefined) {
        labelText += `\n${polygon.value.toFixed(2)}`;
      } else if (polygon.dataStatus === 'future') {
        labelText += `\nFuture`;
      }
      
      if (map.getLayer(labelLayerId)) {
        map.setLayoutProperty(labelLayerId, 'text-field', labelText);
      }
       if (map.getSource(labelSourceId) as mapboxgl.GeoJSONSource) {
        (map.getSource(labelSourceId) as mapboxgl.GeoJSONSource).setData({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: polygon.center }, properties: {} }],
        });
      }

    });
    
    // Cleanup old polygons from the map that are no longer in the store
    // This is a bit complex as we need to iterate over map sources/layers
    // A simpler approach for now is to just rely on the store being the source of truth

  }, [polygons, isMapLoaded, getPolygonColor]);


  return <div ref={mapContainer} className="absolute inset-0" />;
};

export default InteractiveMap;
