'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { useAppStore } from '@/store/useAppStore';
import type { PolygonState } from '@/store/useAppStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { feature } from '@turf/helpers';

export default function MeteoMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);
  const { polygons, addPolygon, removePolygon, setActivePolygonId, activePolygonId } = useAppStore();
  const [isMounted, setIsMounted] = useState(false);
  const [newPolygon, setNewPolygon] = useState<any>(null);
  const [dataSource, setDataSource] = useState('temperature_2m');

  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  useEffect(() => {
    setIsMounted(true);
    if (token) {
      mapboxgl.accessToken = token;
    }
  }, [token]);

  useEffect(() => {
    if (!isMounted || map.current || !mapContainer.current || !token) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [77.216721, 28.644800], // Delhi
      zoom: 11,
      interactive: true,
      dragPan: true,
      zoomControl: false,
    }).addControl(new mapboxgl.NavigationControl(), 'top-right');

    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, trash: true },
      userProperties: true,
    });
    map.current.addControl(draw.current, 'top-left');

    map.current.on('draw.create', (e) => {
      const polygonFeature = e.features[0];
      if (polygonFeature.geometry.type === 'Polygon' && polygonFeature.geometry.coordinates[0].length > 3 && polygonFeature.geometry.coordinates[0].length <= 13) {
        setNewPolygon(polygonFeature);
      } else {
        toast({ title: "Invalid Polygon", description: "Polygons must have between 3 and 12 points.", variant: "destructive" });
        draw.current?.delete(polygonFeature.id as string);
      }
    });

    map.current.on('draw.delete', (e) => {
      e.features.forEach((feat) => removePolygon(feat.id as string));
    });

    map.current.on('click', (e) => {
        const features = map.current?.queryRenderedFeatures(e.point, { layers: Object.keys(polygons).map(id => `${id}-layer`) });
        if(features && features.length > 0) {
            const featureId = features[0].properties?.id;
            setActivePolygonId(featureId);
        } else {
            setActivePolygonId(null);
        }
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [isMounted, polygons, removePolygon, setActivePolygonId, token]);

  useEffect(() => {
    if (!map.current || !isMounted) return;

    const mapInstance = map.current;
    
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
    mapInstance.getStyle().layers.forEach(layer => {
        if(layer.id.endsWith('-layer')) {
            const polygonId = layer.id.replace('-layer', '');
            if(!renderedPolygonIds.includes(polygonId)) {
                mapInstance.removeLayer(layer.id);
                mapInstance.removeSource(layer.id.replace('-layer', '-source'));
            }
        }
    })

  }, [polygons, isMounted, activePolygonId]);

  const handleSavePolygon = () => {
    if (!newPolygon) return;
    const polygon: PolygonState = {
      id: newPolygon.id,
      geojson: feature(newPolygon.geometry, {id: newPolygon.id}),
      dataSource,
      rules: [],
      rawHourlyData: null,
      currentAverage: null,
      color: '#808080',
    };
    addPolygon(polygon);
    setNewPolygon(null);
  };

  if (!token) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-200">
        <p className="text-red-500 font-semibold">Please add your Mapbox token to .env.local as NEXT_PUBLIC_MAPBOX_TOKEN</p>
      </div>
    );
  }

  return (
    <>
      <div ref={mapContainer} className="w-full h-full" />
      <Dialog open={!!newPolygon} onOpenChange={(open) => !open && setNewPolygon(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Polygon Created</DialogTitle>
            <DialogDescription>
              Select a data source for your new polygon.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="data-source" className="text-right">
                Data Source
              </Label>
              <Select value={dataSource} onValueChange={setDataSource}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select a data source" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="temperature_2m">Temperature (2m)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              draw.current?.delete(newPolygon.id as string);
              setNewPolygon(null);
            }} variant="outline">Cancel</Button>
            <Button onClick={handleSavePolygon}>Save Polygon</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
