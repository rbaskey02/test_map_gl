import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import type { PolygonState } from '@/store/usePolygonStore';
import type { RefObject } from 'react';

type DrawEvent = { features: (mapboxgl.MapboxGeoJSONFeature & { id: string })[] };
type ClickEvent = mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] };

interface MapInitializationOptions {
  onDrawCreate: (e: DrawEvent) => void;
  onDrawDelete: (e: DrawEvent) => void;
  onClick: (e: ClickEvent) => void;
}

export function initializeMap(
  mapContainer: RefObject<HTMLDivElement>,
  token: string,
  options: MapInitializationOptions
): Promise<{ mapInstance: mapboxgl.Map; drawInstance: MapboxDraw }> {
  return new Promise((resolve, reject) => {
    if (!token) {
      return reject(new Error('Mapbox token is not configured.'));
    }
    mapboxgl.accessToken = token;

    if (!mapContainer.current) {
        return reject(new Error('Map container is not available.'));
    }

    const mapInstance = new mapboxgl.Map({
      container: mapContainer.current!,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [77.216721, 28.644800], // Delhi
      zoom: 11,
      dragPan: true,
      scrollZoom: false,
      boxZoom: false,
      doubleClickZoom: false,
      touchZoomRotate: false,
    });

    const drawInstance = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, trash: true },
      userProperties: true,
    });
    mapInstance.addControl(drawInstance, 'top-left');

    mapInstance.on('load', () => {
        mapInstance.on('draw.create', options.onDrawCreate);
        mapInstance.on('draw.delete', options.onDrawDelete);
        mapInstance.on('click', options.onClick);
        resolve({ mapInstance, drawInstance });
    });
    
    mapInstance.on('error', (e) => {
        console.error('Mapbox error:', e.error);
        reject(e.error);
    });
  });
}

export function updateMapPolygons(
  mapInstance: mapboxgl.Map,
  polygons: Record<string, PolygonState>,
  activePolygonId: string | null
) {
  if (!mapInstance.isStyleLoaded()) {
    return;
  }
    
  Object.values(polygons).forEach((p: PolygonState) => {
    const sourceId = `${p.id}-source`;
    const layerId = `${p.id}-layer`;
    const source = mapInstance.getSource(sourceId) as mapboxgl.GeoJSONSource;

    if (source) {
      source.setData(p.geojson);
      mapInstance.setPaintProperty(layerId, 'fill-color', p.color);
      mapInstance.setPaintProperty(layerId, 'fill-outline-color', activePolygonId === p.id ? '#FF9800' : '#000000');
      mapInstance.setPaintProperty(layerId, 'fill-opacity', 0.6);
    } else {
      mapInstance.addSource(sourceId, {
        type: 'geojson',
        data: p.geojson,
      });
      mapInstance.addLayer({
        id: layerId,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': p.color,
          'fill-opacity': 0.6,
          'fill-outline-color': '#000000',
        },
      });
    }
  });

  const renderedPolygonIds = Object.keys(polygons);
  const layersToRemove = mapInstance.getStyle().layers.filter(layer => 
    layer.id.endsWith('-layer') && !renderedPolygonIds.includes(layer.id.replace('-layer', ''))
  );

  layersToRemove.forEach(layer => {
    mapInstance.removeLayer(layer.id);
    mapInstance.removeSource(layer.id.replace('-layer', '-source'));
  });
}
