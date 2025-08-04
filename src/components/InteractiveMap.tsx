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
  const popup = useRef<mapboxgl.Popup | null>(null);
  const { addPolygon, removePolygon, polygons } = usePolygonStore();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    if (map.current || !mapContainer.current || !mapboxgl.accessToken) return;
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [77.209, 28.6139],
      zoom: 10,
      interactive: true,
      scrollZoom: false,
    });

    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: 'draw_polygon',
    });
    map.current.addControl(draw.current);

    const onMapLoad = () => {
      setIsMapLoaded(true);
    };

    map.current.on('load', onMapLoad);

    map.current.on('draw.create', (e) => {
      const { features } = e;
      if (features.length > 0) {
        const newPolygon = features[0];
        if (newPolygon.geometry.type === 'Polygon') {
          const coordinates = newPolygon.geometry.coordinates[0];
          if (coordinates.length < 4 || coordinates.length > 13) {
            alert('Polygons must have between 3 and 12 points.');
            if (draw.current) {
              draw.current.delete(newPolygon.id as string);
            }
            return;
          }
        }

        const area = calculateArea(newPolygon);
        addPolygon({ ...newPolygon, properties: { ...newPolygon.properties, area } });
        if (draw.current) {
          draw.current.deleteAll();
        }
      }
    });

    map.current.on('draw.delete', (e) => {
      const { features } = e;
      if (features.length > 0) {
        features.forEach((feature) => {
          removePolygon(feature.id as string);
        });
      }
    });

    map.current.on('mouseenter', 'polygons-fill', (e) => {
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
          <p><strong>Value:</strong> ${value || 'N/A'}</p>
          <p><strong>Area:</strong> ${area ? `${Number(area).toFixed(2)} km²` : 'N/A'}</p>
        </div>
      `;
  
      popup.current = new mapboxgl.Popup({ 
          closeButton: false,
          offset: 25,
          className: 'mapbox-popup-content'
        })
        .setLngLat(coordinates)
        .setHTML(description)
        .addTo(map.current);
    });
  
    map.current.on('mouseleave', 'polygons-fill', () => {
      if (map.current) {
        map.current.getCanvas().style.cursor = '';
      }
      if (popup.current) {
        popup.current.remove();
        popup.current = null;
      }
    });
    
    return () => {
      map.current?.off('load', onMapLoad);
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (!isMapLoaded || !map.current) return;

    const sourceId = 'polygons';
    let source = map.current.getSource(sourceId) as mapboxgl.GeoJSONSource;

    const featureCollection = {
      type: 'FeatureCollection',
      features: polygons,
    };

    if (source) {
      source.setData(featureCollection);
    } else {
      map.current.addSource(sourceId, {
        type: 'geojson',
        data: featureCollection,
      });
      map.current.addLayer({
        id: 'polygons-fill',
        type: 'fill',
        source: sourceId,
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
      map.current.addLayer({
        id: 'polygons-stroke',
        type: 'line',
        source: sourceId,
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
    }
  }, [polygons, isMapLoaded]);

  return <div ref={mapContainer} className="h-full w-full" />;
};

export default InteractiveMap;
