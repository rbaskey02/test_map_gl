import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Feature, Polygon } from 'geojson';
import { fetchWeatherData } from '@/utils/apiUtils';
import { format } from 'date-fns';
import { LngLatLike } from 'mapbox-gl';
import center from '@turf/center';
import { debounce } from 'lodash';

export type DataStatus = 'idle' | 'loading' | 'success' | 'error';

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
  averageValue?: number;
  timeSeries?: { time: string; value: number }[];
  center: LngLatLike;
}

interface PolygonStore {
  polygons: PolygonState[];
  selectedPolygonId: string | null;
  colorRules: Record<string, ColorRule[]>;
  addPolygon: (feature: Feature<Polygon>) => void;
  removePolygon: (id: string | number) => void;
  setSelectedPolygonId: (id: string | null) => void;
  setPolygonDataSource: (id: string | number, dataSource: string) => void;
  updatePolygonData: (id: string | number, date: Date, range?: [Date, Date]) => void;
  getPolygonColor: (id: string | number) => string;
  addColorRule: (dataSource: string, rule: ColorRule) => void;
  removeColorRule: (dataSource: string, ruleIndex: number) => void;
  updateColorRule: (dataSource: string, ruleIndex: number, rule: ColorRule) => void;
}

const debouncedFetch = debounce(async (id: string | number, getState, setState, date: Date, range?: [Date, Date]) => {
    const polygon = getState().polygons.find(p => p.id === id);
    if (!polygon || !polygon.dataSource) return;

    setState((state: PolygonStore) => {
        const p = state.polygons.find(p => p.id === id);
        if (p) p.dataStatus = 'loading';
    });

    try {
        const polygonCenter = center(polygon.feature);
        const [longitude, latitude] = polygonCenter.geometry.coordinates;

        const startDate = range ? format(range[0], 'yyyy-MM-dd') : format(date, 'yyyy-MM-dd');
        const endDate = range ? format(range[1], 'yyyy-MM-dd') : format(date, 'yyyy-MM-dd');
       
        const data = await fetchWeatherData(
            latitude,
            longitude,
            [polygon.dataSource],
            startDate,
            endDate
        );
        
        setState((state: PolygonStore) => {
            const p = state.polygons.find(p => p.id === id);
            if (p && data?.hourly) {
                p.dataStatus = 'success';
                const timeSeries = data.hourly.time.map((t, i) => ({
                    time: t,
                    value: data.hourly[p.dataSource][i]
                }));
                p.timeSeries = timeSeries;
                if (range) {
                    const sum = timeSeries.reduce((acc, curr) => acc + curr.value, 0);
                    p.averageValue = sum / timeSeries.length;
                    p.value = p.averageValue;
                } else {
                    const dateStr = format(date, "yyyy-MM-dd'T'HH:00");
                    p.value = timeSeries.find(t => t.time === dateStr)?.value;
                }
            }
        });

    } catch (error) {
        console.error("Failed to fetch weather data:", error);
        setState((state: PolygonStore) => {
            const p = state.polygons.find(p => p.id === id);
            if (p) p.dataStatus = 'error';
        });
    }
}, 500);

const applyColorRule = (value: number | undefined, rules: ColorRule[] = []): string => {
    if (value === undefined) return '#808080'; // Default gray
    
    const sortedRules = [...rules].sort((a, b) => {
        if (a.condition === '>') return b.value - a.value; // descending for >
        if (a.condition === '<') return a.value - b.value; // ascending for <
        return 0;
    });

    for (const rule of sortedRules) {
        if (rule.condition === '>' && value > rule.value) return rule.color;
        if (rule.condition === '<' && value < rule.value) return rule.color;
        if (rule.condition === '=' && value === rule.value) return rule.color;
    }
    return '#808080'; // Default gray
};


export const usePolygonStore = create<PolygonStore>()(
  devtools(
    immer((set, get) => ({
      polygons: [],
      selectedPolygonId: null,
      colorRules: {
        'temperature_2m': [
            { condition: '<', value: 0, color: '#0000FF' }, // Blue for cold
            { condition: '>', value: 25, color: '#FF0000' } // Red for hot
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
      setSelectedPolygonId: (id) => {
        set({ selectedPolygonId: id });
      },
      setPolygonDataSource: (id, dataSource) => {
        set((state) => {
          const polygon = state.polygons.find((p) => p.id === id);
          if (polygon) {
            polygon.dataSource = dataSource;
            polygon.dataStatus = 'idle';
            polygon.value = undefined;
            polygon.averageValue = undefined;
            polygon.timeSeries = undefined;
          }
        });
      },
      updatePolygonData: (id, date, range) => {
        debouncedFetch(id, get, set, date, range);
      },
      getPolygonColor: (id) => {
        const polygon = get().polygons.find(p => p.id === id);
        if (!polygon) return '#808080';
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
