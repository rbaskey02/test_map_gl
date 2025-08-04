'use client';
import { useState } from 'react';
import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { useTimelineStore } from '@/store/useTimelineStore';
import { format, differenceInHours, addHours } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

const TimelineSlider = () => {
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

  const renderTooltip = (date: Date) => (
    <div className="text-xs p-1 rounded bg-background border border-border shadow-lg">
      {format(date, 'MMM d, h a')}
    </div>
  );

  return (
    <div className="space-y-4 p-4 rounded-lg bg-card">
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
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-sm">Timeline Control</h3>
        <RadioGroup
          defaultValue="single"
          onValueChange={(value) => setMode(value as 'single' | 'range')}
          className="flex items-center gap-4"
          value={mode}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="single" id="r1" />
            <Label htmlFor="r1" className="text-xs">Single</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="range" id="r2" />
            <Label htmlFor="r2" className="text-xs">Range</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="px-2 pt-4">
        <Slider
          min={0}
          max={totalHours}
          value={sliderValue}
          onChange={handleSliderChange}
          range={mode === 'range'}
          step={1}
          handleStyle={{
            borderColor: 'hsl(var(--primary))',
            backgroundColor: 'hsl(var(--background))',
            opacity: 1,
          }}
          trackStyle={{ backgroundColor: 'hsl(var(--primary))' }}
          railStyle={{ backgroundColor: 'hsl(var(--secondary))' }}
          
        />
      </div>

      <div className="flex justify-between text-xs text-muted-foreground pt-2">
        <span>{format(startDate, 'MMM d')}</span>
        <span>{format(endDate, 'MMM d')}</span>
      </div>
      <div className="text-center text-sm font-medium text-primary pt-1">
        {mode === 'single' && format(selectedDate, 'MMM d, yyyy, h:mm a')}
        {mode === 'range' && (
          <span>
            {format(selectedRange[0], 'MMM d, h a')} - {format(selectedRange[1], 'MMM d, h a')}
          </span>
        )}
      </div>
    </div>
  );
};

export default TimelineSlider;
