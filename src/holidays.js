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

function usObserved(value) {
  const weekday = value.getUTCDay();
  return addDays(value, weekday === 6 ? -1 : weekday === 0 ? 1 : 0);
}

function pairedBankHolidays(year, firstMonth, firstDay, secondMonth, secondDay) {
  const first = date(year, firstMonth, firstDay);
  const second = date(year, secondMonth, secondDay);
  let firstObserved = observed(first);
  let secondObserved = observed(second);
  if (firstObserved.getTime() === secondObserved.getTime()) {
    if (first.getUTCDay() === 0) firstObserved = addDays(firstObserved, 1);
    else secondObserved = addDays(secondObserved, 1);
  }
  return [firstObserved, secondObserved];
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

function easterSunday(year) {
  return addDays(easterMonday(year), -1);
}

function nthWeekday(year, month, weekday, n) {
  const first = date(year, month, 1);
  return addDays(first, (weekday - first.getUTCDay() + 7) % 7 + (n - 1) * 7);
}

function lastWeekday(year, month, weekday) {
  const last = date(year, month + 1, 0);
  return addDays(last, -((last.getUTCDay() - weekday + 7) % 7));
}

export const COUNTRIES = [
  { code: 'IE', name: 'Ireland' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' },
  { code: 'ES', name: 'Spain' },
  { code: 'NL', name: 'Netherlands' },
];

export function detectCountryCode(options = {}) {
  const hasExplicitLocale = Object.prototype.hasOwnProperty.call(options, 'language')
    || Object.prototype.hasOwnProperty.call(options, 'locale')
    || Object.prototype.hasOwnProperty.call(options, 'languages');
  const hasExplicitTimeZone = Object.prototype.hasOwnProperty.call(options, 'timeZone');
  const locale = options.language || options.locale || (typeof navigator !== 'undefined' && !hasExplicitLocale && !hasExplicitTimeZone
    ? navigator.language || navigator.languages?.[0]
    : '');
  const region = /[-_]([A-Z]{2})(?:[-_]|$)/i.exec(String(locale));
  const code = region?.[1]?.toUpperCase();
  if (COUNTRIES.some((country) => country.code === code)) return code;

  const timeZone = options.timeZone || (typeof Intl !== 'undefined'
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : '');
  const timezoneCountries = {
    'Europe/Dublin': 'IE', 'Europe/London': 'GB', 'Europe/France': 'FR', 'Europe/Paris': 'FR',
    'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Amsterdam': 'NL',
    'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
    'America/Toronto': 'CA', 'America/Vancouver': 'CA',
    'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU',
    'Pacific/Auckland': 'NZ',
  };
  return timezoneCountries[timeZone] || 'IE';
}

function irishHolidays(year) {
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

function unitedKingdomHolidays(year) {
  const [christmas, boxing] = pairedBankHolidays(year, 12, 25, 12, 26);
  return [
    ["New Year's Day", observed(date(year, 1, 1))],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Easter Monday', easterMonday(year)],
    ['Early May Bank Holiday', firstMonday(year, 5)],
    ['Spring Bank Holiday', lastWeekday(year, 5, 1)],
    ['Summer Bank Holiday', lastWeekday(year, 8, 1)],
    ['Christmas Day', christmas],
    ['Boxing Day', boxing],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function unitedStatesHolidays(year) {
  return [
    ["New Year's Day", usObserved(date(year, 1, 1))],
    ['Martin Luther King Jr. Day', nthWeekday(year, 1, 1, 3)],
    ['Presidents’ Day', nthWeekday(year, 2, 1, 3)],
    ['Memorial Day', lastWeekday(year, 5, 1)],
    ['Juneteenth', usObserved(date(year, 6, 19))],
    ['Independence Day', usObserved(date(year, 7, 4))],
    ['Labor Day', firstMonday(year, 9)],
    ['Columbus Day', nthWeekday(year, 10, 1, 2)],
    ['Veterans Day', usObserved(date(year, 11, 11))],
    ['Thanksgiving', nthWeekday(year, 11, 4, 4)],
    ['Christmas Day', usObserved(date(year, 12, 25))],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function canadaHolidays(year) {
  return [
    ["New Year's Day", observed(date(year, 1, 1))],
    ['Family Day', nthWeekday(year, 2, 1, 3)],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Victoria Day', nthWeekday(year, 5, 1, 3)],
    ['Canada Day', observed(date(year, 7, 1))],
    ['Labour Day', firstMonday(year, 9)],
    ['Thanksgiving', nthWeekday(year, 10, 1, 2)],
    ['Remembrance Day', observed(date(year, 11, 11))],
    ['Christmas Day', observed(date(year, 12, 25))],
    ['Boxing Day', observed(date(year, 12, 26))],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function australiaHolidays(year) {
  const [christmas, boxing] = pairedBankHolidays(year, 12, 25, 12, 26);
  return [
    ["New Year's Day", observed(date(year, 1, 1))],
    ['Australia Day', observed(date(year, 1, 26))],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Easter Monday', easterMonday(year)],
    ['Anzac Day', observed(date(year, 4, 25))],
    ['King’s Birthday', nthWeekday(year, 6, 1, 2)],
    ['Christmas Day', christmas],
    ['Boxing Day', boxing],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function newZealandHolidays(year) {
  const [newYear, dayAfterNewYear] = pairedBankHolidays(year, 1, 1, 1, 2);
  const [christmas, boxing] = pairedBankHolidays(year, 12, 25, 12, 26);
  return [
    ["New Year's Day", newYear],
    ['Day after New Year’s Day', dayAfterNewYear],
    ['Waitangi Day', observed(date(year, 2, 6))],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Easter Monday', easterMonday(year)],
    ['Anzac Day', observed(date(year, 4, 25))],
    ['King’s Birthday', firstMonday(year, 6)],
    ['Labour Day', nthWeekday(year, 10, 1, 4)],
    ['Christmas Day', christmas],
    ['Boxing Day', boxing],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function franceHolidays(year) {
  return [
    ["New Year's Day", date(year, 1, 1)],
    ['Easter Monday', easterMonday(year)],
    ['Labour Day', date(year, 5, 1)],
    ['Victory in Europe Day', date(year, 5, 8)],
    ['Ascension Day', addDays(easterSunday(year), 39)],
    ['Whit Monday', addDays(easterSunday(year), 50)],
    ['Bastille Day', date(year, 7, 14)],
    ['Assumption of Mary', date(year, 8, 15)],
    ['All Saints’ Day', date(year, 11, 1)],
    ['Armistice Day', date(year, 11, 11)],
    ['Christmas Day', date(year, 12, 25)],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function germanyHolidays(year) {
  return [
    ["New Year's Day", date(year, 1, 1)],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Easter Monday', easterMonday(year)],
    ['Labour Day', date(year, 5, 1)],
    ['Ascension Day', addDays(easterSunday(year), 39)],
    ['Whit Monday', addDays(easterSunday(year), 50)],
    ['German Unity Day', date(year, 10, 3)],
    ['Christmas Day', date(year, 12, 25)],
    ['Boxing Day', date(year, 12, 26)],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function spainHolidays(year) {
  return [
    ["New Year's Day", date(year, 1, 1)],
    ['Good Friday', addDays(easterSunday(year), -2)],
    ['Labour Day', date(year, 5, 1)],
    ['Assumption of Mary', date(year, 8, 15)],
    ['National Day', date(year, 10, 12)],
    ['All Saints’ Day', date(year, 11, 1)],
    ['Constitution Day', date(year, 12, 6)],
    ['Immaculate Conception', date(year, 12, 8)],
    ['Christmas Day', date(year, 12, 25)],
  ].map(([name, holiday]) => ({ name, holiday }));
}

function netherlandsHolidays(year) {
  return [
    ["New Year's Day", date(year, 1, 1)],
    ['Easter Monday', easterMonday(year)],
    ['King’s Day', date(year, 4, 27)],
    ['Ascension Day', addDays(easterSunday(year), 39)],
    ['Whit Monday', addDays(easterSunday(year), 50)],
    ['Christmas Day', date(year, 12, 25)],
    ['Boxing Day', date(year, 12, 26)],
  ].map(([name, holiday]) => ({ name, holiday }));
}

export function holidaysForYear(year, countryCode = 'IE') {
  const code = COUNTRIES.some((country) => country.code === countryCode) ? countryCode : 'IE';
  const providers = {
    IE: irishHolidays, GB: unitedKingdomHolidays, US: unitedStatesHolidays,
    CA: canadaHolidays, AU: australiaHolidays, NZ: newZealandHolidays,
    FR: franceHolidays, DE: germanyHolidays, ES: spainHolidays, NL: netherlandsHolidays,
  };
  return providers[code](year).sort((a, b) => a.holiday - b.holiday);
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
