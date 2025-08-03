import { subDays, addHours, format, startOfDay } from 'date-fns';

const today = startOfDay(new Date());
const startDate = subDays(today, 15);

export const formatLabel = (value: number) => {
    const date = addHours(startDate, value);
    return format(date, "MMM d, HH:00");
};
