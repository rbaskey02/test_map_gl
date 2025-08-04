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
    if (map.current || !mapContainer.current) return; // Initialize map only once

    if (!mapboxgl.accessToken) {
      console.error("Mapbox access token is not set.");
      return;
    }

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 10,
      scrollZoom: false, // Disables scroll zoom as requested
    });

    const onMapLoad = () => {
      // Add drawing controls
      draw.current = new MapboxDraw({
        displayControlsDefault: false,
        controls: {
          polygon: true,
          trash: true,
        },
        defaultMode: 'draw_polygon',
      });
      map.current!.addControl(draw.current);

      // Add polygon data source and layers
      map.current!.addSource('polygons', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: polygons,
        },
      });

      map.current!.addLayer({
        id: 'polygons-fill',
        type: 'fill',
        source: 'polygons',
        paint: {
          'fill-color': [
            'case',
            ['has', 'color'],
            ['get', 'color'],
            '#3F51B5' // default color
          ],
          'fill-opacity': 0.5,
        },
      });

      map.current!.addLayer({
        id: 'polygons-stroke',
        type: 'line',
        source: 'polygons',
        paint: {
          'line-color': [
            'case',
            ['has', 'color'],
            ['get', 'color'],
            '#3F51B5' // default color
          ],
          'line-width': 2,
        },
      });
      
      setIsMapLoaded(true);

      // Event listeners for drawing and interaction
      map.current!.on('draw.create', (e) => {
        const feature = e.features[0];
        if (feature.geometry.type === 'Polygon') {
          const coordinates = feature.geometry.coordinates[0];
          if (coordinates.length < 4 || coordinates.length > 13) {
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

      map.current!.on('draw.delete', (e) => {
        e.features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      });

      let popup: mapboxgl.Popup | null = null;
      map.current!.on('mouseenter', 'polygons-fill', (e) => {
        if (!map.current || !e.features || e.features.length === 0) return;
        map.current.getCanvas().style.cursor = 'pointer';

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
          .addTo(map.current!);
      });

      map.current!.on('mouseleave', 'polygons-fill', () => {
        if (map.current) {
          map.current.getCanvas().style.cursor = '';
        }
        if (popup) {
          popup.remove();
          popup = null;
        }
      });
    };

    map.current.on('load', onMapLoad);

    return () => {
      map.current?.off('load', onMapLoad);
      map.current?.remove();
      map.current = null;
    };
  }, []); // Empty dependency array ensures this runs only once

  // Effect to update map data when polygons change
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
