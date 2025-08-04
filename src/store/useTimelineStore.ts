import { create } from 'zustand';
import { subDays, startOfToday } from 'date-fns';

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

const now = startOfToday();
const startDate = subDays(now, 30);
const endDate = now;

export const useTimelineStore = create<TimelineState>((set) => ({
  startDate: startDate,
  endDate: endDate,
  selectedDate: now,
  selectedRange: [subDays(now, 1), now],
  mode: 'single',
  setMode: (mode) => set({ mode }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setSelectedRange: (range) => set({ selectedRange: range }),
}));
