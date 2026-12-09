const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const WEEKDAY_LABELS = {
  sun: 'Sun',
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
};

export const ORDERED_WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

export function getTodayString() {
  return formatLocalDate(new Date());
}

export function addDays(dateStr, days) {
  const date = parseLocalDate(dateStr) || new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function getWeekdayKey(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return 'mon';
  return WEEKDAY_KEYS[date.getDay()];
}

export function getWeekdayLabel(key) {
  return WEEKDAY_LABELS[key] || key;
}

/**
 * Returns 7 local YYYY-MM-DD dates for the Monday-to-Sunday week containing anchorDateStr.
 */
export function getWeekDates(anchorDateStr = getTodayString()) {
  const date = parseLocalDate(anchorDateStr) || new Date();
  const dayIndex = date.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMonday = dayIndex === 0 ? -6 : 1 - dayIndex;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return formatLocalDate(d);
  });
}

export function formatDisplayDate(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr) {
  const date = parseLocalDate(dateStr);
  if (!date) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function daysUntil(dateStr) {
  const target = parseLocalDate(dateStr);
  const today = parseLocalDate(getTodayString());
  if (!target || !today) return null;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target - today) / msPerDay);
}

export function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs > 0 && rem > 0) return `${hrs}h ${rem}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${rem}m`;
}

export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatTimeRange(startTime, durationMinutes) {
  const startMins = timeToMinutes(startTime);
  const endMins = startMins + (Number(durationMinutes) || 0);
  const endH = String(Math.floor(endMins / 60)).padStart(2, '0');
  const endM = String(endMins % 60).padStart(2, '0');
  return `${startTime} – ${endH}:${endM}`;
}

export function doTimeRangesOverlap(startA, durationA, startB, durationB) {
  const aStart = timeToMinutes(startA);
  const aEnd = aStart + (Number(durationA) || 0);
  const bStart = timeToMinutes(startB);
  const bEnd = bStart + (Number(durationB) || 0);
  return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

/**
 * Finds the earliest non-overlapping HH:MM slot on dateStr for durationMinutes.
 * Prefers keeping a buffer around existing sessions, falling back to tight packing if needed.
 */
export function findNextOpenTimeSlot(
  dateStr,
  durationMinutes,
  existingTasks = [],
  {
    earliestMinutes = 9 * 60,
    latestMinutes = 22 * 60,
    breakMinutes = 15,
    excludeTaskId = null,
  } = {}
) {
  const duration = Number(durationMinutes) || 60;
  const dayTasks = existingTasks.filter(
    (t) => t.date === dateStr && t.id !== excludeTaskId
  );

  for (const buffer of [breakMinutes, 0]) {
    for (
      let candidate = earliestMinutes;
      candidate + duration <= latestMinutes;
      candidate += 15
    ) {
      const candidateTime = minutesToTime(candidate);
      const hasConflict = dayTasks.some((task) => {
        const taskStart = Math.max(0, timeToMinutes(task.startTime) - buffer);
        const taskDur = (Number(task.durationMinutes) || 0) + buffer * 2;
        return doTimeRangesOverlap(
          candidateTime,
          duration,
          minutesToTime(taskStart),
          taskDur
        );
      });
      if (!hasConflict) {
        return candidateTime;
      }
    }
  }

  return null;
}
