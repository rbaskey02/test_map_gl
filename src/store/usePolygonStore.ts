import { create } from 'zustand';
import { produce } from 'immer';
import type { Feature, Polygon } from 'geojson';

export interface PolygonFeature extends Feature<Polygon> {
  id: string;
  properties: {
    area: number;
    [key: string]: any;
  };
}

interface PolygonState {
  polygons: PolygonFeature[];
  addPolygon: (polygon: Feature<Polygon>) => void;
  removePolygon: (id: string) => void;
  updatePolygonProperties: (id: string, properties: Record<string, any>) => void;
  setPolygons: (polygons: PolygonFeature[]) => void;
}

export const usePolygonStore = create<PolygonState>((set) => ({
  polygons: [],
  addPolygon: (polygon) =>
    set(
      produce((state: PolygonState) => {
        state.polygons.push({
          ...(polygon as PolygonFeature),
        });
      })
    ),
  removePolygon: (id) =>
    set(
      produce((state: PolygonState) => {
        state.polygons = state.polygons.filter((p) => p.id !== id);
      })
    ),
  updatePolygonProperties: (id, properties) =>
    set(
      produce((state: PolygonState) => {
        const polygon = state.polygons.find((p) => p.id === id);
        if (polygon) {
          polygon.properties = { ...polygon.properties, ...properties };
        }
      })
    ),
  setPolygons: (polygons) => set({ polygons }),
}));
