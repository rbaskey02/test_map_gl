'use client';

import { useState, useEffect } from 'react';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/store/useAppStore';
import { subDays, addHours, format, startOfDay } from 'date-fns';

const TOTAL_HOURS = 30 * 24; // 720 hours

export default function Timeline() {
  const { timelineRange, setTimelineRange } = useAppStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const today = startOfDay(new Date());
  const startDate = subDays(today, 15);

  const formatLabel = (value: number) => {
    const date = addHours(startDate, value);
    return format(date, "MMM d, HH:00");
  };

  if (!isMounted) {
    return (
        <div className="p-4 bg-background">
            <Card className="shadow-md">
                <CardContent className="pt-6">
                    <div className="h-10"></div>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="p-4 bg-background">
      <Card className="shadow-md">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-muted-foreground w-40 text-center">
              {formatLabel(timelineRange[0])}
            </span>
            <Slider
              value={timelineRange}
              onValueChange={(newRange) => setTimelineRange(newRange as [number, number])}
              min={0}
              max={TOTAL_HOURS - 1}
              step={1}
              className="flex-grow"
            />
            <span className="text-sm font-medium text-muted-foreground w-40 text-center">
              {formatLabel(timelineRange[1])}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
