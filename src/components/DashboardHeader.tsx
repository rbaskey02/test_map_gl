'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Pause, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useTimelineStore } from '@/store/useTimelineStore';
import Slider from 'rc-slider';
import { format, differenceInHours, addHours, startOfHour } from 'date-fns';

export default function DashboardHeader() {
  const [isPlaying, setIsPlaying] = useState(false);
  const {
    startDate,
    endDate,
    selectedDate,
    selectedRange,
    mode,
    setMode,
    setSelectedDate,
    setSelectedRange,
  } = useTimelineStore();
  
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const totalHours = differenceInHours(endDate, startDate);
  const getHourOffset = (date: Date) => differenceInHours(date, startDate);

  const handleSliderChange = (value: number | number[]) => {
    if (Array.isArray(value)) {
      const newStartDate = addHours(startDate, value[0]);
      const newEndDate = addHours(startDate, value[1]);
      setSelectedRange([newStartDate, newEndDate]);
    } else {
      const newDate = addHours(startDate, value);
      setSelectedDate(newDate);
    }
  };

  const sliderValue =
    mode === 'range'
      ? [getHourOffset(selectedRange[0]), getHourOffset(selectedRange[1])]
      : getHourOffset(selectedDate);

  const formattedDate = isClient ? (
    mode === 'single'
      ? format(selectedDate, 'MMM d, yyyy, h:mm a')
      : `${format(selectedRange[0], 'MMM d, h a')} - ${format(
          selectedRange[1],
          'MMM d, h a'
        )}`
    ) : '';

  // Animation logic
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying && isClient) {
      interval = setInterval(() => {
        if (mode === 'single') {
          setSelectedDate(addHours(selectedDate, 1));
        } else {
          // If you want range to animate as well
           const newStart = addHours(selectedRange[0], 1);
           const newEnd = addHours(selectedRange[1], 1);
           if (newEnd <= endDate) {
             setSelectedRange([newStart, newEnd]);
           }
        }
      }, 1000); // Change speed here
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, mode, selectedDate, selectedRange, setSelectedDate, setSelectedRange, endDate, isClient]);


  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 space-y-4">
       <style>{`
        .rc-slider-handle {
          border-color: hsl(var(--primary));
          background-color: hsl(var(--background));
        }
        .rc-slider-track {
          background-color: hsl(var(--primary));
        }
        .rc-slider-rail {
          background-color: hsl(var(--secondary));
        }
        .rc-slider-handle:hover, .rc-slider-handle-dragging  {
            border-color: hsl(var(--primary)) !important;
            box-shadow: 0 0 5px hsl(var(--primary)) !important;
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h3 className="font-semibold text-lg">Timeline Control</h3>
          <RadioGroup
            value={mode}
            onValueChange={(value) => setMode(value as 'single' | 'range')}
            className="flex items-center gap-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="single" id="r1" />
              <Label htmlFor="r1">Single Point</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="range" id="r2" />
              <Label htmlFor="r2">Range</Label>
            </div>
          </RadioGroup>
        </div>
        <div className="flex items-center gap-2">
           <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => handleSliderChange(mode === 'range' ? [Math.max(0, (sliderValue as number[])[0] - 1), Math.max(1, (sliderValue as number[])[1] - 1)] : Math.max(0, (sliderValue as number) - 1))}
          >
            <ChevronsLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? <Pause /> : <Play />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => handleSliderChange(mode === 'range' ? [Math.min(totalHours-1, (sliderValue as number[])[0] + 1), Math.min(totalHours, (sliderValue as number[])[1] + 1)] : Math.min(totalHours, (sliderValue as number) + 1))}
          >
            <ChevronsRight />
          </Button>
          <span className="text-sm text-muted-foreground w-16 text-center">
            {isPlaying ? 'Playing' : 'Paused'}
          </span>
        </div>
      </div>

      <div className="relative pt-2 px-2">
      {isClient && (
        <>
          <Slider
            min={0}
            max={totalHours}
            value={sliderValue}
            onChange={handleSliderChange}
            range={mode === 'range'}
            step={1}
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{format(startDate, 'MMM d, yyyy')}</span>
            <span>{format(endDate, 'MMM d, yyyy')}</span>
          </div>
        </>
      )}
      </div>
       <div className="text-center text-sm font-medium text-primary pt-1 h-5">
          <span>{formattedDate}</span>
        </div>
    </div>
  );
}
