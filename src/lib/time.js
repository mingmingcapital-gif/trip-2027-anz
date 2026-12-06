const formatters = new Map();

function formatter(timeZone) {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(timeZone, fmt);
  }
  return fmt;
}

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function zonedParts(date, timeZone) {
  const bag = {};
  for (const part of formatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') bag[part.type] = part.value;
  }
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  const minute = Number(bag.minute);
  const year = Number(bag.year);
  const month = Number(bag.month);
  const day = Number(bag.day);
  return {
    year,
    month,
    day,
    hour,
    minute,
    date: `${year}-${pad(month)}-${pad(day)}`,
    minutes: hour * 60 + minute,
  };
}

function zoneOffsetMs(instant, timeZone) {
  const parts = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
  return asUtc - instant.getTime();
}

/** Wall-clock date + HH:MM in a timezone, as a UTC Date. */
export function zonedToUtc(dateISO, hm, timeZone) {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = hm.split(':').map(Number);
  const wallAsUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  let utc = new Date(wallAsUtc.getTime() - zoneOffsetMs(wallAsUtc, timeZone));
  utc = new Date(wallAsUtc.getTime() - zoneOffsetMs(utc, timeZone));
  return utc;
}

export function nowClock(timeZone, instant = new Date()) {
  const parts = zonedParts(instant, timeZone);
  return {
    hhmm: `${pad(parts.hour)}:${pad(parts.minute)}`,
    minutes: parts.minutes,
    date: parts.date,
  };
}

export function formatHm(hm) {
  const [h, m] = hm.split(':');
  return `${h}:${m}`;
}

export function minutesToHm(total) {
  const day = Math.floor(total / (24 * 60));
  const mins = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const label = `${pad(hh)}:${pad(mm)}`;
  return day > 0 ? `翌日 ${label}` : label;
}

export function formatDuration(min) {
  const n = Math.round(min);
  if (n < 60) return `${n} 分`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} 小時 ${m} 分` : `${h} 小時`;
}

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];

/** Weekday character for a real calendar date. 2027-11-11 is Thursday, so 「四」. */
export function weekdayChar(dateISO) {
  const [year, month, day] = dateISO.split('-').map(Number);
  return WEEKDAY[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

export function formatTripDate(dateISO) {
  const [, month, day] = dateISO.split('-');
  return `${Number(month)}/${Number(day)}（${weekdayChar(dateISO)}）`;
}

export function weekdayLabel(dateISO) {
  return `（${weekdayChar(dateISO)}）`;
}

export function monthDayLabel(dateISO) {
  return formatTripDate(dateISO);
}

/** Add weekdays to month/day mentions such as 11/13, without touching times like 11:50. */
export function annotateDates(text) {
  return String(text ?? '').replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?![\d/（])/g, (full, month, day) => {
    const monthNum = Number(month);
    const dayNum = Number(day);
    const probe = new Date(Date.UTC(2027, monthNum - 1, dayNum));
    if (probe.getUTCFullYear() !== 2027 || probe.getUTCMonth() + 1 !== monthNum || probe.getUTCDate() !== dayNum) {
      return full;
    }
    return formatTripDate(`2027-${pad(monthNum)}-${pad(dayNum)}`);
  });
}
