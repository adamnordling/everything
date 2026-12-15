const two = (n: number): string => String(n).padStart(2, '0');

/** "MM-DD" in the visitor's own time zone. */
export const monthDayKey = (d: Date): string => `${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** "YYYY-MM-DD" in the visitor's own time zone; toISOString would give the UTC day. */
export const localDateKey = (d = new Date()): string => `${String(d.getFullYear())}-${monthDayKey(d)}`;
