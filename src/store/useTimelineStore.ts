import { create } from 'zustand';
import { addDays } from 'date-fns';

interface TimelineState {
  startDate: Date;
  endDate: Date;
  selectedDate: Date;
  setStartDate: (date: Date) => void;
  setEndDate: (date: Date) => void;
  setSelectedDate: (date: Date) => void;
}

export const useTimelineStore = create<TimelineState>((set) => ({
  startDate: new Date(2024, 0, 1),
  endDate: new Date(2024, 11, 31),
  selectedDate: new Date(2024, 0, 1),
  setStartDate: (date) => set({ startDate: date }),
  setEndDate: (date) => set({ endDate: date }),
  setSelectedDate: (date) => set({ selectedDate: date }),
}));
