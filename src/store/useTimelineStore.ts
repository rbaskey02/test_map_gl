
'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

type TimelineMode = 'point' | 'range';

interface TimelineState {
  timelineRange: [number, number];
  setTimelineRange: (range: [number, number]) => void;
  timelineMode: TimelineMode;
  setTimelineMode: (mode: TimelineMode) => void;
}

export const useTimelineStore = create<TimelineState>()(
  persist(
    (set) => ({
      timelineRange: [0, 24],
      setTimelineRange: (range) => set({ timelineRange: range }),
      timelineMode: 'range',
      setTimelineMode: (mode) => set({ timelineMode: mode }),
    }),
    {
      name: 'meteo-mapper-timeline-storage-v2', // Changed name to avoid conflicts
      storage: createJSONStorage(() => localStorage),
    }
  )
);
