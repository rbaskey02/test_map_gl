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
  const [lng, setLng] = useState(-74.006);
  const [lat, setLat] = useState(40.7128);
  const [zoom, setZoom] = useState(10);
  const { addPolygon, polygons } = usePolygonStore();

  useEffect(() => {
    if (map.current || !mapContainer.current) return;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [lng, lat],
      zoom: zoom,
    });

    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
    });
    map.current.addControl(draw.current);

    map.current.on('draw.create', (e) => {
      const { features } = e;
      if (features.length > 0) {
        const newPolygon = features[0];
        const area = calculateArea(newPolygon);
        addPolygon({ ...newPolygon, properties: { ...newPolygon.properties, area } });
        if (draw.current) {
          draw.current.deleteAll();
        }
      }
    });

    return () => {
      map.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;

    const sourceId = 'polygons';
    const source = map.current.getSource(sourceId) as mapboxgl.GeoJSONSource;

    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: polygons,
      });
    } else {
      map.current.on('load', () => {
        map.current?.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: polygons,
          },
        });
        map.current?.addLayer({
          id: 'polygons-fill',
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': '#088',
            'fill-opacity': 0.5,
          },
        });
        map.current?.addLayer({
          id: 'polygons-stroke',
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': '#088',
            'line-width': 2,
          },
        });
      });
    }
  }, [polygons]);

  return <div ref={mapContainer} className="h-full w-full" />;
};

export default InteractiveMap;
