'use client';

import { useState, useEffect } from 'react';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { useTimelineStore } from '@/store/useTimelineStore';
import { formatLabel } from '@/utils/dateUtils';
import { Switch } from './ui/switch';
import { Label } from './ui/label';

export default function TimelineSlider() {
  const { timelineRange, setTimelineRange, timelineMode, setTimelineMode } = useTimelineStore();
  const [isMounted, setIsMounted] = useState(false);
  const TOTAL_HOURS = 30 * 24;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSliderChange = (newRange: number[]) => {
    if (timelineMode === 'point') {
        setTimelineRange([newRange[0], newRange[0]]);
    } else {
        setTimelineRange(newRange as [number, number]);
    }
  }

  const sliderValue = timelineMode === 'point' ? [timelineRange[0]] : timelineRange;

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
          <div className="flex items-center justify-center gap-4 mb-4">
            <Label htmlFor="timeline-mode">Point</Label>
            <Switch
              id="timeline-mode"
              checked={timelineMode === 'range'}
              onCheckedChange={(checked) => setTimelineMode(checked ? 'range' : 'point')}
            />
            <Label htmlFor="timeline-mode">Range</Label>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-muted-foreground w-40 text-center">
              {formatLabel(timelineRange[0])}
            </span>
            <Slider
              value={sliderValue}
              onValueChange={handleSliderChange}
              min={0}
              max={TOTAL_HOURS - 1}
              step={1}
              className="flex-grow"
            />
            <span className="text-sm font-medium text-muted-foreground w-40 text-center">
               {timelineMode === 'range' ? formatLabel(timelineRange[1]) : '...'}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
