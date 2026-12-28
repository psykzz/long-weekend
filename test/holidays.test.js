import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COUNTRIES, countryCodeFromSearch, date, detectCountryCode, getBreak, googleTranslateUrl, holidaysForYear, translationForCountry } from '../src/holidays.js';

const iso = (value) => value.toISOString().slice(0, 10);

test('uses generic SEO text before a country is detected', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.equal(description, 'Make the most of public holidays and find your next long weekend.');
  assert.doesNotMatch(description, /Ireland/i);
});

test('calculates Irish public holidays', () => {
  const holidays = Object.fromEntries(holidaysForYear(2022).map(({ name, holiday }) => [name, iso(holiday)]));
  assert.equal(holidays["New Year’s Day"], '2022-01-01');
  assert.equal(holidays['Easter Monday'], '2022-04-18');
  assert.equal(holidays['Christmas Day'], '2022-12-25');
  assert.equal(holidays['St. Stephen’s Day'], '2022-12-26');
  assert.equal(holidays['Last Monday in October'], '2022-10-31');
});

test('suggests a four-day weekend and excludes other public holidays from leave', () => {
  const monday = getBreak(date(2026, 5, 4));
  assert.equal(iso(monday.start), '2026-05-01');
  assert.equal(iso(monday.end), '2026-05-04');
  assert.deepEqual(monday.leave.map(iso), ['2026-05-01']);
  const christmas = getBreak(date(2026, 12, 28), [date(2026, 12, 25), date(2026, 12, 28)]);
  assert.deepEqual(christmas.leave, []);
  const thursday = getBreak(date(2027, 3, 17));
  assert.equal(thursday.days, 5);
  assert.deepEqual(thursday.leave.map(iso), ['2027-03-15', '2027-03-16']);
});

test('chooses a clearer alternative and avoids leave days in the past', () => {
  const holiday = date(2026, 5, 4);
  const busy = new Set([date(2026, 5, 1).getTime()]);
  const clearer = getBreak(holiday, [], busy);
  assert.equal(iso(clearer.start), '2026-05-02');
  assert.deepEqual(clearer.leave.map(iso), ['2026-05-05']);
  const late = getBreak(holiday, [], null, date(2026, 5, 2));
  assert.deepEqual(late.leave.map(iso), ['2026-05-05']);
});

test('supports country-specific public holidays', () => {
  const unitedStates = holidaysForYear(2026, 'US');
  assert.equal(unitedStates.find(({ name }) => name === 'Independence Day').holiday.getUTCDate(), 4);
  assert.ok(unitedStates.some(({ name }) => name === 'Thanksgiving Day'));
  const unitedKingdom = holidaysForYear(2026, 'GB');
  assert.ok(unitedKingdom.some(({ name }) => name.toLowerCase().includes('spring bank holiday')));
  assert.equal(iso(unitedKingdom.find(({ name }) => name.toLowerCase().includes('spring bank holiday')).holiday), '2026-05-25');
  const estonia = holidaysForYear(2026, 'EE');
  assert.equal(iso(estonia.find(({ name }) => name === 'Independence Day').holiday), '2026-02-24');
  assert.equal(iso(estonia.find(({ name }) => name === 'Victory Day').holiday), '2026-06-23');
  assert.equal(iso(estonia.find(({ name }) => name === 'Midsummer Day').holiday), '2026-06-24');
});

test('detects countries from locale or timezone and otherwise defaults to Ireland', () => {
  assert.equal(detectCountryCode({ language: 'en-US' }), 'US');
  assert.equal(detectCountryCode({ locale: 'de-DE' }), 'DE');
  assert.equal(detectCountryCode({ timeZone: 'Australia/Sydney' }), 'AU');
  assert.equal(detectCountryCode({ locale: 'et-EE' }), 'EE');
  assert.equal(detectCountryCode({ timeZone: 'Europe/Tallinn' }), 'EE');
  assert.equal(detectCountryCode({ language: 'xx-YY' }), 'IE');
  assert.ok(COUNTRIES.some(({ code }) => code === 'IE'));
});

test('reads a supported country override from the URL', () => {
  assert.equal(countryCodeFromSearch('?country=EE'), 'EE');
  assert.equal(countryCodeFromSearch('?country=estonia'), 'EE');
  assert.equal(countryCodeFromSearch('?country=XX'), null);
  assert.equal(countryCodeFromSearch(''), null);
});

test('offers Google Translate only for countries with a non-English page language', () => {
  assert.equal(translationForCountry('EE')?.code, 'et');
  assert.equal(translationForCountry('DE')?.name, 'German');
  assert.equal(translationForCountry('IE'), null);
  assert.equal(translationForCountry('US'), null);
  assert.equal(
    googleTranslateUrl('FR', 'https://example.com/?country=FR'),
    'https://translate.google.com/translate?sl=en&tl=fr&u=https%3A%2F%2Fexample.com%2F%3Fcountry%3DFR'
  );
  assert.equal(googleTranslateUrl('US', 'https://example.com'), null);
});

test('includes every EU member country', () => {
  const euCodes = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
  assert.deepEqual(COUNTRIES.filter(({ code }) => euCodes.includes(code)).map(({ code }) => code).sort(), euCodes.sort());
  for (const code of euCodes) assert.ok(holidaysForYear(2026, code).length > 0);
});
