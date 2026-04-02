import { format, getMonth, getYear, startOfMonth, endOfMonth, subMonths, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';

export const getFinancialYear = (date: Date = new Date()): string => {
  const month = getMonth(date);
  const year = getYear(date);
  if (month >= 3) { // April or later
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
};

export const getMonthYearString = (date: Date = new Date()): string => {
  return format(date, 'yyyy-MM');
};

export const isFestivalSeason = (date: Date = new Date()): boolean => {
  const month = getMonth(date);
  // October (9), November (10), March (2)
  return month === 9 || month === 10 || month === 2;
};
