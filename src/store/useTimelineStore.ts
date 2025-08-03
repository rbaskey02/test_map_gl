'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface TimelineState {
  timelineRange: [number, number];
  setTimelineRange: (range: [number, number]) => void;
}

export const useTimelineStore = create<TimelineState>()(
  persist(
    (set) => ({
      timelineRange: [0, 24],
      setTimelineRange: (range) => set({ timelineRange: range }),
    }),
    {
      name: 'meteo-mapper-timeline-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
