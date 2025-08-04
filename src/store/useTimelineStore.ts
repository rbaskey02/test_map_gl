import { create } from 'zustand';
import { subDays, addDays } from 'date-fns';

type SelectionMode = 'single' | 'range';

interface TimelineState {
  startDate: Date;
  endDate: Date;
  selectedDate: Date;
  selectedRange: [Date, Date];
  mode: SelectionMode;
  setMode: (mode: SelectionMode) => void;
  setSelectedDate: (date: Date) => void;
  setSelectedRange: (range: [Date, Date]) => void;
}

const now = new Date();
const startDate = subDays(now, 15);
const endDate = addDays(now, 15);

export const useTimelineStore = create<TimelineState>((set) => ({
  startDate: startDate,
  endDate: endDate,
  selectedDate: now,
  selectedRange: [now, addDays(now, 1)],
  mode: 'single',
  setMode: (mode) => set({ mode }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setSelectedRange: (range) => set({ selectedRange: range }),
}));
