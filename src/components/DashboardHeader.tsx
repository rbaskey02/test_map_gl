'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, Play, Pause, Square, ChevronLeft, ChevronRight } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';


export default function DashboardHeader() {
  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(2024, 0, 1),
    to: addDays(new Date(2024, 0, 1), 4),
  });
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">Time Period</span>
                </div>
                 <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date"
                        variant={"outline"}
                        className="w-[260px] justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date?.from ? (
                          date.to ? (
                            <>
                              {format(date.from, "LLL d, y")} - {format(date.to, "LLL d, y")}
                            </>
                          ) : (
                            format(date.from, "LLL d, y")
                          )
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from}
                        selected={date}
                        onSelect={setDate}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                </Popover>
                <Button variant="outline" size="sm" className="h-9">
                    {date?.to && date?.from ? `${addDays(date.to, 1 - Number(date.from)).getDate()} days` : '5 days'}
                </Button>
            </div>
            <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ChevronLeft/>
                </Button>
                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsPlaying(!isPlaying)}>
                    {isPlaying ? <Pause /> : <Play />}
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ChevronRight/>
                </Button>
                <span className="text-sm text-muted-foreground">{isPlaying ? 'Playing' : 'Paused'}</span>
            </div>
        </div>
         <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
                <Select defaultValue="day">
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Time Unit" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="day">Time Unit: Day</SelectItem>
                        <SelectItem value="week">Time Unit: Week</SelectItem>
                        <SelectItem value="month">Time Unit: Month</SelectItem>
                    </SelectContent>
                </Select>
            </div>
             <div className="flex items-center gap-4">
                <RadioGroup defaultValue="range" className="flex items-center gap-4">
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
        </div>

        <div className="relative pt-2">
            <Slider defaultValue={[20]} max={100} step={1} />
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>Jan 1, 2024</span>
                <span>Jan 1, 2024 - Jan 5, 2024</span>
                <span>Dec 30, 2024</span>
            </div>
        </div>
    </div>
  );
}
