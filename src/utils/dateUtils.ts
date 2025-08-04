import { format as formatDate, addDays, differenceInDays } from 'date-fns';

export const format = (date: Date, formatString: string) => {
  return formatDate(date, formatString);
};

export { addDays, differenceInDays };
