import { create } from 'zustand';
import { subDays, addDays, startOfHour } from 'date-fns';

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

const now = startOfHour(new Date());
const startDate = subDays(now, 15);
const endDate = addDays(now, 15);

export const useTimelineStore = create<TimelineState>((set) => ({
  startDate: startDate,
  endDate: endDate,
  selectedDate: now,
  selectedRange: [now, addDays(now, 1)], // Default to a 1 day range
  mode: 'single',
  setMode: (mode) => set({ mode }),
  setSelectedDate: (date) => {
    const newDate = startOfHour(date);
    if (newDate > endDate) {
        set({ selectedDate: endDate });
    } else if (newDate < startDate) {
        set({ selectedDate: startDate });
    } else {
        set({ selectedDate: newDate });
    }
  },
  setSelectedRange: (range) => {
    const newRange: [Date, Date] = [startOfHour(range[0]), startOfHour(range[1])];
    set({ selectedRange: newRange });
  },
}));
