import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Feature, Polygon } from 'geojson';
import { LngLatLike } from 'mapbox-gl';
import center from '@turf/center';

export type DataStatus = 'idle' | 'loading' | 'success' | 'error' | 'future';

export interface ColorRule {
    condition: '>' | '<' | '=';
    value: number;
    color: string;
}

export interface PolygonState {
  id: string | number;
  feature: Feature<Polygon>;
  dataSource: string;
  dataStatus: DataStatus;
  value?: number;
  center: LngLatLike;
}

interface PolygonStore {
  polygons: PolygonState[];
  selectedPolygonId: string | null;
  colorRules: Record<string, ColorRule[]>;
  addPolygon: (feature: Feature<Polygon>) => void;
  removePolygon: (id: string | number) => void;
  updatePolygon: (polygon: Partial<PolygonState> & { id: string | number }) => void;
  setSelectedPolygonId: (id: string | null) => void;
  setPolygonDataSource: (id: string | number, dataSource: string) => void;
  getPolygonColor: (id: string | number) => string;
  addColorRule: (dataSource: string, rule: ColorRule) => void;
  removeColorRule: (dataSource: string, ruleIndex: number) => void;
  updateColorRule: (dataSource: string, ruleIndex: number, rule: ColorRule) => void;
}

const applyColorRule = (value: number | undefined, rules: ColorRule[] = []): string => {
    if (value === undefined) return '#808080';

    let matchedColor = '#808080'; // Default gray

    const greaterThanRules = rules.filter(r => r.condition === '>').sort((a, b) => b.value - a.value);
    const lessThanRules = rules.filter(r => r.condition === '<').sort((a, b) => a.value - b.value);
    const equalToRules = rules.filter(r => r.condition === '=');

    for (const rule of equalToRules) {
        if (value === rule.value) {
            return rule.color;
        }
    }

    for (const rule of greaterThanRules) {
        if (value > rule.value) {
            return rule.color;
        }
    }
    
    for (const rule of lessThanRules) {
        if (value < rule.value) {
            return rule.color;
        }
    }

    return matchedColor;
};


export const usePolygonStore = create<PolygonStore>()(
  devtools(
    immer((set, get) => ({
      polygons: [],
      selectedPolygonId: null,
      colorRules: {
        'temperature_2m': [
            { condition: '>', value: 30, color: '#FF6347' }, // Tomato Red for hot
            { condition: '>', value: 20, color: '#FFD700' }, // Gold for warm
            { condition: '<', value: 0, color: '#00BFFF' }, // Deep Sky Blue for freezing
            { condition: '<', value: 10, color: '#ADD8E6' }, // Light Blue for cool
        ]
      },
      addPolygon: (feature) => {
        const polygonCenter = center(feature);
        const newPolygon: PolygonState = {
          id: feature.id!,
          feature,
          dataSource: 'temperature_2m',
          dataStatus: 'idle',
          center: polygonCenter.geometry.coordinates as LngLatLike,
        };
        set((state) => {
          state.polygons.push(newPolygon);
          state.selectedPolygonId = feature.id as string;
        });
      },
      removePolygon: (id) => {
        set((state) => {
          state.polygons = state.polygons.filter((p) => p.id !== id);
          if (state.selectedPolygonId === id) {
            state.selectedPolygonId = null;
          }
        });
      },
      updatePolygon: (polygonUpdate) => {
        set(state => {
            const polygonIndex = state.polygons.findIndex(p => p.id === polygonUpdate.id);
            if (polygonIndex !== -1) {
                if (polygonUpdate.feature) { // When feature is updated, recalculate center
                    const newCenter = center(polygonUpdate.feature as Feature<Polygon>);
                    polygonUpdate.center = newCenter.geometry.coordinates as LngLatLike;
                }
                Object.assign(state.polygons[polygonIndex], polygonUpdate);
            }
        });
      },
      setSelectedPolygonId: (id) => {
        set({ selectedPolygonId: id });
      },
      setPolygonDataSource: (id, dataSource) => {
        set((state) => {
          const polygon = state.polygons.find((p) => p.id === id);
          if (polygon) {
            polygon.dataSource = dataSource;
            polygon.dataStatus = 'idle'; // Reset status to trigger refetch
            polygon.value = undefined;
          }
        });
      },
      getPolygonColor: (id) => {
        const polygon = get().polygons.find(p => p.id === id);
        if (!polygon) return '#808080'; // Default gray
        if (polygon.dataStatus === 'future') return '#9E9E9E'; // Lighter gray for future
        if (polygon.dataStatus === 'loading') return '#607D8B'; // Blue gray for loading
        if (polygon.dataStatus === 'error') return '#D32F2F'; // Red for error
        if (polygon.dataStatus !== 'success' || polygon.value === undefined) return '#808080';
        
        const rules = get().colorRules[polygon.dataSource] || [];
        return applyColorRule(polygon.value, rules);
      },
      addColorRule: (dataSource, rule) => {
        set(state => {
            if (!state.colorRules[dataSource]) {
                state.colorRules[dataSource] = [];
            }
            state.colorRules[dataSource].push(rule);
        })
      },
      removeColorRule: (dataSource, ruleIndex) => {
        set(state => {
            if (state.colorRules[dataSource]) {
                state.colorRules[dataSource].splice(ruleIndex, 1);
            }
        })
      },
      updateColorRule: (dataSource, ruleIndex, rule) => {
        set(state => {
            if(state.colorRules[dataSource]?.[ruleIndex]) {
                state.colorRules[dataSource][ruleIndex] = rule;
            }
        })
      }
    }))
  )
);
