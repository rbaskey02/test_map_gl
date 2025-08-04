'use client';

import React, { useRef, useEffect, useState } from 'react';
import mapboxgl from '@/lib/mapbox';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { usePolygonStore } from '@/store/usePolygonStore';
import { calculateArea } from '@/utils/geometryUtils';

const InteractiveMap = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);
  const { addPolygon, removePolygon, polygons } = usePolygonStore();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    if (!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
      console.error("Mapbox access token is not set.");
      return;
    }
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 10,
      scrollZoom: false,
    });

    const currentMap = map.current;

    const onMapLoad = () => {
      draw.current = new MapboxDraw({
        displayControlsDefault: false,
        controls: {
          polygon: true,
          trash: true,
        },
        defaultMode: 'draw_polygon',
      });
      currentMap.addControl(draw.current);

      currentMap.addSource('polygons', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
      });

      currentMap.addLayer({
        id: 'polygons-fill',
        type: 'fill',
        source: 'polygons',
        paint: {
          'fill-color': [
            'case',
            ['has', 'color'],
            ['get', 'color'],
            '#3F51B5'
          ],
          'fill-opacity': 0.5,
        },
      });

      currentMap.addLayer({
        id: 'polygons-stroke',
        type: 'line',
        source: 'polygons',
        paint: {
          'line-color': [
            'case',
            ['has', 'color'],
            ['get', 'color'],
            '#3F51B5'
          ],
          'line-width': 2,
        },
      });

      currentMap.on('draw.create', (e) => {
        const feature = e.features[0];
        if (feature.geometry.type === 'Polygon') {
          const coordinates = feature.geometry.coordinates[0];
          if (coordinates.length < 4 || coordinates.length > 12) {
            alert('Polygons must have between 3 and 12 points.');
            if (draw.current) {
              draw.current.delete(feature.id as string);
            }
            return;
          }
        }
        const area = calculateArea(feature as any);
        addPolygon({ ...feature, properties: { ...feature.properties, area } } as any);
        if (draw.current) {
          draw.current.deleteAll();
        }
      });
      
      currentMap.on('draw.delete', (e) => {
        e.features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      });
      
      let popup: mapboxgl.Popup | null = null;
      currentMap.on('mouseenter', 'polygons-fill', (e) => {
        if (!e.features || e.features.length === 0) return;
        currentMap.getCanvas().style.cursor = 'pointer';

        const feature = e.features[0];
        const coordinates = e.lngLat;
        const { properties } = feature;
        const { dataSource, value, area } = properties || {};
        const description = `
          <div class="text-foreground">
            <strong class="font-semibold">Polygon ${String(feature.id).slice(0, 5)}</strong>
            <p class="text-xs text-muted-foreground">${dataSource || 'No data source'}</p>
            <hr class="my-1 border-border" />
            <p><strong>Value:</strong> ${value !== undefined ? value : 'N/A'}</p>
            <p><strong>Area:</strong> ${area ? `${Number(area).toFixed(2)} km²` : 'N/A'}</p>
          </div>
        `;

        popup = new mapboxgl.Popup({
          closeButton: false,
          offset: 25,
        })
          .setLngLat(coordinates)
          .setHTML(description)
          .addTo(currentMap);
      });

      currentMap.on('mouseleave', 'polygons-fill', () => {
        currentMap.getCanvas().style.cursor = '';
        if (popup) {
          popup.remove();
          popup = null;
        }
      });
      
      setIsMapLoaded(true);
    };

    currentMap.on('load', onMapLoad);

    // Cleanup function
    return () => {
      currentMap.off('load', onMapLoad);
      currentMap.remove();
      map.current = null;
      draw.current = null;
      setIsMapLoaded(false);
    };
  }, []);

  useEffect(() => {
    if (!isMapLoaded || !map.current) return;

    const source = map.current.getSource('polygons') as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: polygons,
      });
    }
  }, [polygons, isMapLoaded]);

  return <div ref={mapContainer} className="h-full w-full" />;
};

export default InteractiveMap;
