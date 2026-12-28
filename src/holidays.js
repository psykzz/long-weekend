const DAY = 86400000;

export function date(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(value, days) {
  return new Date(value.getTime() + days * DAY);
}

function firstMonday(year, month) {
  const first = date(year, month, 1);
  return addDays(first, (8 - first.getUTCDay()) % 7);
}

function observed(value) {
  const weekday = value.getUTCDay();
  return addDays(value, weekday === 6 ? 2 : weekday === 0 ? 1 : 0);
}

function easterMonday(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return addDays(date(year, month, ((h + l - 7 * m + 114) % 31) + 1), 1);
}

export function holidaysForYear(year) {
  const christmas = date(year, 12, 25);
  const stephens = date(year, 12, 26);
  let christmasObserved = observed(christmas);
  let stephensObserved = observed(stephens);
  if (christmasObserved.getTime() === stephensObserved.getTime()) {
    if (christmas.getUTCDay() === 0) christmasObserved = addDays(christmasObserved, 1);
    else stephensObserved = addDays(stephensObserved, 1);
  }
  const februaryFirst = date(year, 2, 1);
  return [
    ["New Year's Day", observed(date(year, 1, 1))],
    ["St Brigid's Day", februaryFirst.getUTCDay() === 5 ? februaryFirst : firstMonday(year, 2)],
    ["St Patrick's Day", observed(date(year, 3, 17))],
    ["Easter Monday", easterMonday(year)],
    ["May Bank Holiday", firstMonday(year, 5)],
    ["June Bank Holiday", firstMonday(year, 6)],
    ["August Bank Holiday", firstMonday(year, 8)],
    ["October Bank Holiday", addDays(date(year, 10, 31), -((date(year, 10, 31).getUTCDay() + 6) % 7))],
    ["Christmas Day", christmasObserved],
    ["St Stephen's Day", stephensObserved],
  ].map(([name, holiday]) => ({ name, holiday })).sort((a, b) => a.holiday - b.holiday);
}

export function getBreak(holiday, publicHolidays = [], busy = null, notBefore = null) {
  const weekday = holiday.getUTCDay();
  const before = weekday <= 3 ? (weekday === 1 ? 3 : weekday + 1) : 0;
  const after = weekday === 5 ? 3 : weekday === 4 ? 3 : 0;
  const holidayTimes = new Set(publicHolidays.map((day) => day.getTime()));
  holidayTimes.add(holiday.getTime());
  const options = [[addDays(holiday, -before), addDays(holiday, after)]];
  if (weekday === 1) options.push([addDays(holiday, -2), addDays(holiday, 1)]);
  if (weekday === 3) options.push([holiday, addDays(holiday, 4)]);
  if (weekday === 5) options.push([addDays(holiday, -1), addDays(holiday, 2)]);
  const trips = options.map(([start, end]) => {
    const leave = [];
    let conflicts = 0;
    for (let day = start; day <= end; day = addDays(day, 1)) {
      if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6 && !holidayTimes.has(day.getTime())) leave.push(day);
      if (busy?.has(day.getTime())) conflicts++;
    }
    return { start, end, leave, conflicts, days: Math.round((end - start) / DAY) + 1 };
  });
  const bookable = trips.filter((trip) => !notBefore || trip.leave.every((day) => day >= notBefore));
  const candidates = bookable.length ? bookable : trips;
  if (busy) {
    candidates.sort((a, b) => a.conflicts - b.conflicts || a.leave.length - b.leave.length);
  }
  return candidates[0];
}

export function today() {
  const now = new Date();
  return date(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
