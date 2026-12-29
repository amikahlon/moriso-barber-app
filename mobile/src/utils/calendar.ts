const HEBREW_LOCALE = "he-IL";

/**
 * A date through a hoisted Intl formatter, safely: an invalid date (a missing
 * or malformed value from the server) gives `fallback` instead of throwing.
 * On Hermes, formatting an invalid Date throws a RangeError, which would take
 * the whole screen down with it.
 */
export const formatDate = (
  format: Intl.DateTimeFormat,
  value: Date | string | number | null | undefined,
  fallback = "",
) => {
  if (value === null || value === undefined || value === "") return fallback;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : format.format(date);
};

export const normalizeDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const parseDateKey = (dateString: string) => {
  const [datePart] = dateString.split("T");
  const [year, month, day] = datePart.split("-").map(Number);

  if (!year || !month || !day) {
    return new Date(dateString);
  }

  return new Date(year, month - 1, day, 12, 0, 0, 0);
};

export const getMonthKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}`;

// Hoisted: building an Intl formatter is costly on Hermes, and month labels render in lists.
const monthLabelFormat = new Intl.DateTimeFormat(HEBREW_LOCALE, {
  month: "long",
  year: "numeric",
});

export const getMonthLabel = (date: Date) => formatDate(monthLabelFormat, date);

export const createCalendarCells = (monthDate: Date) => {
  const firstDayOfMonth = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth(),
    1,
    12,
    0,
    0,
    0,
  );
  const lastDayOfMonth = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    0,
    12,
    0,
    0,
    0,
  );
  const cells: (Date | null)[] = [];

  for (let index = 0; index < firstDayOfMonth.getDay(); index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= lastDayOfMonth.getDate(); day += 1) {
    cells.push(
      new Date(monthDate.getFullYear(), monthDate.getMonth(), day, 12, 0, 0, 0),
    );
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
};

export const createCalendarRows = (
  monthDate: Date,
  options: { reverseWeeks?: boolean } = {},
) => {
  const cells = createCalendarCells(monthDate);
  const rows: (Date | null)[][] = [];

  for (let index = 0; index < cells.length; index += 7) {
    const row = cells.slice(index, index + 7);
    rows.push(options.reverseWeeks ? row.reverse() : row);
  }

  return rows;
};
