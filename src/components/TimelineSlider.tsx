'use client';
import { Slider } from '@/components/ui/slider';
import { useTimelineStore } from '@/store/useTimelineStore';
import { format, addDays } from 'date-fns';

const TimelineSlider = () => {
  const { startDate, endDate, selectedDate, setSelectedDate } = useTimelineStore();

  const totalDays = (endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24);
  const selectedDay = (selectedDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24);

  const handleSliderChange = (value: number[]) => {
    const newDate = addDays(startDate, value[0]);
    setSelectedDate(newDate);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between text-sm">
        <span className="font-medium">Timeline</span>
        <span className="text-muted-foreground">
          {format(selectedDate, 'MMM d, yyyy')}
        </span>
      </div>
      <Slider
        value={[selectedDay]}
        max={totalDays}
        step={1}
        onValueChange={handleSliderChange}
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{format(startDate, 'MMM d')}</span>
        <span>{format(endDate, 'MMM d')}</span>
      </div>
    </div>
  );
};

export default TimelineSlider;
