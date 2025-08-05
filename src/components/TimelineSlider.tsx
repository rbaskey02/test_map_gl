
'use client';

import { useState, useEffect, useRef } from 'react';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { useTimelineStore } from '@/store/useTimelineStore';
import { formatLabel } from '@/utils/dateUtils';
import { Switch } from './ui/switch';
import { Label } from './ui/label';

export default function TimelineSlider() {
  const { timelineRange, setTimelineRange, timelineMode, setTimelineMode } = useTimelineStore();
  const [isMounted, setIsMounted] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [sliderWidth, setSliderWidth] = useState(0);
  
  const TOTAL_HOURS = 30 * 24;

  useEffect(() => {
    setIsMounted(true);
    const handleResize = () => {
      if (sliderRef.current) {
        setSliderWidth(sliderRef.current.offsetWidth);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSliderChange = (newRange: number[]) => {
    if (timelineMode === 'point') {
        setTimelineRange([newRange[0], newRange[0]]);
    } else {
        setTimelineRange(newRange as [number, number]);
    }
  }

  const sliderValue = timelineMode === 'point' ? [timelineRange[0]] : timelineRange;
  
  const getLabelPosition = (value: number) => {
    if (!sliderWidth) return { left: '0%' };
    const percentage = (value / (TOTAL_HOURS - 1)) * 100;
    return { left: `calc(${percentage}% - ${percentage / 100 * 20}px)` }; // Adjust for label width
  }

  if (!isMounted) {
    return (
        <div className="p-4 bg-background">
            <Card className="shadow-md">
                <CardContent className="pt-6">
                    <div className="h-16"></div>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="p-4 bg-background">
      <Card className="shadow-md">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center gap-4 mb-2">
            <Label htmlFor="timeline-mode">Point</Label>
            <Switch
              id="timeline-mode"
              checked={timelineMode === 'range'}
              onCheckedChange={(checked) => setTimelineMode(checked ? 'range' : 'point')}
            />
            <Label htmlFor="timeline-mode">Range</Label>
          </div>
          
          <div className="relative h-12" ref={sliderRef}>
             <div 
                className="absolute -top-1 text-xs text-muted-foreground"
                style={getLabelPosition(timelineRange[0])}
              >
                {formatLabel(timelineRange[0])}
              </div>
            {timelineMode === 'range' && (
              <div 
                className="absolute -top-1 text-xs text-muted-foreground"
                style={getLabelPosition(timelineRange[1])}
              >
                {formatLabel(timelineRange[1])}
              </div>
            )}
            <div className="pt-4">
                <Slider
                    value={sliderValue}
                    onValueChange={handleSliderChange}
                    min={0}
                    max={TOTAL_HOURS - 1}
                    step={1}
                    className="flex-grow"
                />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
