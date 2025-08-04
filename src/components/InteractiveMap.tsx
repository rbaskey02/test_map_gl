'use client';
import React, { useRef, useEffect, useState } from 'react';
import mapboxgl, { Map, Marker } from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import { usePolygonStore } from '@/store/usePolygonStore';
import { useTimelineStore } from '@/store/useTimelineStore';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN!;

const InteractiveMap = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const { addPolygon, polygons, updatePolygonData, getPolygonColor, removePolygon } = usePolygonStore();
  const { mode, selectedDate, selectedRange } = useTimelineStore();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (mapRef.current || !mapboxToken || mapboxToken === 'YOUR_MAPBOX_ACCESS_TOKEN') {
      return;
    }

    mapRef.current = new mapboxgl.Map({
      container: mapContainer.current!,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 11,
      interactive: true,
      dragPan: true,
      zoomEnable:false,
    });

    const draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: 'simple_select',
      styles: [
        // Default styles here
      ],
      userProperties: true,
    });
    drawRef.current = draw;

    mapRef.current.addControl(draw, 'top-left');

    const onMapLoad = () => {
      setIsMapLoaded(true);

      // Event listeners for polygon creation/deletion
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
          addPolygon(feature);
        }
      });
      mapRef.current!.on('draw.delete', (e) => {
        e.features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      });
      mapRef.current!.on('draw.update', (e) => {
         e.features.forEach((feature) => {
           // updatePolygon(feature);
         });
      });
    };

    mapRef.current.on('load', onMapLoad);
    
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Effect to draw and update polygons on the map
  useEffect(() => {
    if (!isMapLoaded || !mapRef.current) return;
    
    const map = mapRef.current;

    polygons.forEach(polygon => {
      const sourceId = `polygon-source-${polygon.id}`;
      const layerId = `polygon-layer-${polygon.id}`;
      const outlineLayerId = `polygon-outline-layer-${polygon.id}`;
      const labelLayerId = `polygon-label-layer-${polygon.id}`;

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
      }
      
      // Update color
      map.setPaintProperty(layerId, 'fill-color', getPolygonColor(polygon.id));

      // Update or add the label
      const labelSourceId = `label-source-${polygon.id}`;
      let labelText = `${polygon.dataSource || 'N/A'}`;
      if (polygon.dataStatus === 'loading') {
        labelText += '\nLoading...';
      } else if (polygon.dataStatus === 'error') {
        labelText += '\nError';
      } else if (polygon.dataStatus === 'success' && polygon.value !== undefined) {
        labelText += `\n${polygon.value.toFixed(2)}`;
      }
      
      const labelSource = map.getSource(labelSourceId) as mapboxgl.GeoJSONSource;
      if (labelSource) {
         if (map.getLayer(labelLayerId)) {
           map.setLayoutProperty(labelLayerId, 'text-field', labelText);
         }
      } else {
          // Add label
          map.addSource(labelSourceId, {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  geometry: {
                    type: 'Point',
                    coordinates: polygon.center,
                  },
                  properties: {},
                },
              ],
            },
          });
          map.addLayer({
            id: labelLayerId,
            type: 'symbol',
            source: labelSourceId,
            layout: {
              'text-field': labelText,
              'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
              'text-offset': [0, 0],
              'text-anchor': 'center',
              'text-allow-overlap': true,
              'text-ignore-placement': true
            },
            paint: {
              'text-color': '#ffffff'
            }
          });
      }
    });

  }, [polygons, isMapLoaded, getPolygonColor]);

  // Effect to update data based on timeline
  useEffect(() => {
    const date = mode === 'single' ? selectedDate : selectedRange[0];
    const range = mode === 'range' ? selectedRange : undefined;
    polygons.forEach(p => updatePolygonData(p.id, date, range));
  }, [selectedDate, selectedRange, mode, polygons, updatePolygonData]);


  return <div ref={mapContainer} className="absolute inset-0" />;
};

export default InteractiveMap;
