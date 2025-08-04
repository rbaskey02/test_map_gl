import { create } from 'zustand';
import { produce } from 'immer';
import type { Feature, Polygon } from 'geojson';
import { useDataSettingsStore } from './useDataSettingsStore';

export interface PolygonFeature extends Feature<Polygon> {
  id: string;
  properties: {
    area: number;
    dataSource: string;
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

export const usePolygonStore = create<PolygonState>((set, get) => ({
  polygons: [],
  addPolygon: (polygon) => {
    const { dataSource } = useDataSettingsStore.getState();
    const newPolygon: PolygonFeature = {
      ...(polygon as Omit<Feature<Polygon>, 'id' | 'properties'>),
      id: polygon.id as string,
      properties: {
        ...polygon.properties,
        area: polygon.properties?.area || 0,
        dataSource: dataSource,
      },
    };
    set(
      produce((state: PolygonState) => {
        state.polygons.push(newPolygon);
      })
    )
  },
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
