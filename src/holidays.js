import Holidays from 'date-holidays';

const DAY = 86400000;

export function date(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(value, days) {
  return new Date(value.getTime() + days * DAY);
}

export const COUNTRIES = [
  { code: 'AT', name: 'Austria' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BG', name: 'Bulgaria' },
  { code: 'HR', name: 'Croatia' },
  { code: 'CY', name: 'Cyprus' },
  { code: 'CZ', name: 'Czechia' },
  { code: 'DK', name: 'Denmark' },
  { code: 'EE', name: 'Estonia' },
  { code: 'FI', name: 'Finland' },
  { code: 'FR', name: 'France' },
  { code: 'DE', name: 'Germany' },
  { code: 'GR', name: 'Greece' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IE', name: 'Ireland' },
  { code: 'IT', name: 'Italy' },
  { code: 'LV', name: 'Latvia' },
  { code: 'LT', name: 'Lithuania' },
  { code: 'LU', name: 'Luxembourg' },
  { code: 'MT', name: 'Malta' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'RO', name: 'Romania' },
  { code: 'SK', name: 'Slovakia' },
  { code: 'SI', name: 'Slovenia' },
  { code: 'ES', name: 'Spain' },
  { code: 'SE', name: 'Sweden' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
];

export const COUNTRY_TRANSLATIONS = {
  AT: { code: 'de', name: 'German' },
  BE: { code: 'nl', name: 'Dutch' },
  BG: { code: 'bg', name: 'Bulgarian' },
  HR: { code: 'hr', name: 'Croatian' },
  CY: { code: 'el', name: 'Greek' },
  CZ: { code: 'cs', name: 'Czech' },
  DK: { code: 'da', name: 'Danish' },
  EE: { code: 'et', name: 'Estonian' },
  FI: { code: 'fi', name: 'Finnish' },
  FR: { code: 'fr', name: 'French' },
  DE: { code: 'de', name: 'German' },
  GR: { code: 'el', name: 'Greek' },
  HU: { code: 'hu', name: 'Hungarian' },
  IT: { code: 'it', name: 'Italian' },
  LV: { code: 'lv', name: 'Latvian' },
  LT: { code: 'lt', name: 'Lithuanian' },
  LU: { code: 'lb', name: 'Luxembourgish' },
  MT: { code: 'mt', name: 'Maltese' },
  NL: { code: 'nl', name: 'Dutch' },
  PL: { code: 'pl', name: 'Polish' },
  PT: { code: 'pt', name: 'Portuguese' },
  RO: { code: 'ro', name: 'Romanian' },
  SK: { code: 'sk', name: 'Slovak' },
  SI: { code: 'sl', name: 'Slovenian' },
  ES: { code: 'es', name: 'Spanish' },
  SE: { code: 'sv', name: 'Swedish' },
};

export function translationForCountry(countryCode) {
  return COUNTRY_TRANSLATIONS[String(countryCode).toUpperCase()] || null;
}

export function googleTranslateUrl(countryCode, pageUrl = '') {
  const translation = translationForCountry(countryCode);
  if (!translation) return null;
  const target = pageUrl || (typeof location !== 'undefined' ? location.href : '');
  return `https://translate.google.com/translate?sl=en&tl=${translation.code}&u=${encodeURIComponent(target)}`;
}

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
    'Europe/Vienna': 'AT', 'Europe/Brussels': 'BE', 'Europe/Sofia': 'BG',
    'Europe/Zagreb': 'HR', 'Asia/Nicosia': 'CY', 'Europe/Prague': 'CZ',
    'Europe/Copenhagen': 'DK', 'Europe/Tallinn': 'EE', 'Europe/Helsinki': 'FI',
    'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Athens': 'GR',
    'Europe/Budapest': 'HU', 'Europe/Dublin': 'IE', 'Europe/Rome': 'IT',
    'Europe/Riga': 'LV', 'Europe/Vilnius': 'LT', 'Europe/Luxembourg': 'LU',
    'Europe/Malta': 'MT', 'Europe/Amsterdam': 'NL', 'Europe/Warsaw': 'PL',
    'Europe/Lisbon': 'PT', 'Europe/Bucharest': 'RO', 'Europe/Bratislava': 'SK',
    'Europe/Ljubljana': 'SI', 'Europe/Madrid': 'ES', 'Europe/Stockholm': 'SE',
    'Europe/London': 'GB',
    'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
    'America/Toronto': 'CA', 'America/Vancouver': 'CA',
    'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU',
    'Pacific/Auckland': 'NZ',
  };
  return timezoneCountries[timeZone] || 'IE';
}

export function countryCodeFromSearch(search = '') {
  const value = new URLSearchParams(search).get('country')?.trim();
  if (!value) return null;
  const normalized = value.toUpperCase();
  const country = COUNTRIES.find((item) =>
    item.code === normalized || item.name.toUpperCase() === normalized);
  return country?.code || null;
}

export function holidaysForYear(year, countryCode = 'IE') {
  const code = COUNTRIES.some((country) => country.code === countryCode) ? countryCode : 'IE';
  const holidays = new Holidays(code);
  holidays.setLanguages(['en']);
  return holidays.getHolidays(year)
    .filter((holiday) => holiday.type === 'public' || holiday.type === 'bank')
    .map((holiday) => {
      const [day] = String(holiday.date).split(' ');
      const [yearPart, monthPart, dayPart] = day.split('-').map(Number);
      return { name: holiday.name, holiday: date(yearPart, monthPart, dayPart) };
    })
    .filter((holiday, index, all) => all.findIndex((item) =>
      item.name === holiday.name && item.holiday.getTime() === holiday.holiday.getTime()) === index)
    .sort((a, b) => a.holiday - b.holiday);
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
