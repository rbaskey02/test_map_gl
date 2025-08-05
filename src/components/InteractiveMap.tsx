'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import { usePolygonStore, type PolygonState } from '@/store/usePolygonStore';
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
import { initializeMap, updateMapPolygons } from '@/lib/mapbox';

export default function InteractiveMap() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const draw = useRef<MapboxDraw | null>(null);
  const { polygons, addPolygon, removePolygon, setActivePolygonId, activePolygonId } = usePolygonStore();
  const [isMounted, setIsMounted] = useState(false);
  const [newPolygon, setNewPolygon] = useState<any>(null);
  const [dataSource, setDataSource] = useState('temperature_2m');

  const token = "pk.eyJ1Ijoib2t0b3B1c2MiLCJhIjoiY21keGUyNjU0MXhwYjJsc2FrcGZsd290eCJ9.mEjrHNxJYljQLhjVslo_iw";

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || map.current || !mapContainer.current || !token) return;

    let isCancelled = false;

    const initMap = async () => {
      try {
        const { mapInstance, drawInstance } = await initializeMap(mapContainer, token, {
          onDrawCreate: (e) => {
            const polygonFeature = e.features[0];
            if (polygonFeature.geometry.type === 'Polygon' && polygonFeature.geometry.coordinates[0].length > 3 && polygonFeature.geometry.coordinates[0].length <= 13) {
              setNewPolygon(polygonFeature);
            } else {
              toast({ title: "Invalid Polygon", description: "Polygons must have between 3 and 12 points.", variant: "destructive" });
              draw.current?.delete(polygonFeature.id as string);
            }
          },
          onDrawDelete: (e) => {
            e.features.forEach((feat) => removePolygon(feat.id as string));
          },
          onClick: (e) => {
            const features = map.current?.queryRenderedFeatures(e.point);
            const polygonFeature = features?.find(f => f.layer.id.endsWith('-layer'));

            if(polygonFeature && polygonFeature.properties?.id) {
                setActivePolygonId(polygonFeature.properties.id);
            } else {
                setActivePolygonId(null);
            }
          }
        });

        if (isCancelled) {
          mapInstance.remove();
          return;
        }

        map.current = mapInstance;
        draw.current = drawInstance;
      } catch (error) {
        console.error("Failed to initialize map:", error);
      }
    };
    
    initMap();

    return () => {
      isCancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, [isMounted, token, removePolygon, setActivePolygonId]);

  useEffect(() => {
    if (!map.current || !isMounted || !map.current.isStyleLoaded()) return;
    updateMapPolygons(map.current, polygons, activePolygonId);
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
        <p className="text-red-500 font-semibold">Error: NEXT_PUBLIC_MAPBOX_TOKEN is not configured. Please add it to your .env.local file.</p>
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
                  <SelectItem value="relative_humidity_2m">Relative Humidity (2m)</SelectItem>
                  <SelectItem value="precipitation">Precipitation</SelectItem>
                  <SelectItem value="cloud_cover">Cloud Cover</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              if (newPolygon) {
                draw.current?.delete(newPolygon.id as string);
              }
              setNewPolygon(null);
            }} variant="outline">Cancel</Button>
            <Button onClick={handleSavePolygon}>Save Polygon</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
