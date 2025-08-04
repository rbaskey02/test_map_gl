import { create } from 'zustand';
import { produce } from 'immer';

export type ColorRule = {
  id: string;
  operator: '<' | '<=' | '>' | '>=';
  value: number;
  color: string;
};

interface DataSettingsState {
  dataSource: string;
  rules: ColorRule[];
  setDataSource: (source: string) => void;
  addRule: (rule: Omit<ColorRule, 'id'>) => void;
  removeRule: (id: string) => void;
  updateRule: (id: string, rule: Omit<ColorRule, 'id'>) => void;
}

export const useDataSettingsStore = create<DataSettingsState>((set) => ({
  dataSource: 'temperature_2m',
  rules: [
    { id: '1', operator: '<', value: 0, color: '#3F51B5' },
    { id: '2', operator: '>=', value: 0, color: '#FF9800' },
    { id: '3', operator: '>=', value: 25, color: '#F44336' },
  ],
  setDataSource: (source) => set({ dataSource: source }),
  addRule: (rule) =>
    set(
      produce((state: DataSettingsState) => {
        state.rules.push({ ...rule, id: new Date().toISOString() });
      })
    ),
  removeRule: (id) =>
    set(
      produce((state: DataSettingsState) => {
        state.rules = state.rules.filter((r) => r.id !== id);
      })
    ),
  updateRule: (id, updatedRule) =>
    set(
      produce((state: DataSettingsState) => {
        const ruleIndex = state.rules.findIndex((r) => r.id === id);
        if (ruleIndex !== -1) {
          state.rules[ruleIndex] = { ...state.rules[ruleIndex], ...updatedRule };
        }
      })
    ),
}));
