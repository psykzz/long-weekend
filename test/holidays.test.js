import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES, date, detectCountryCode, getBreak, holidaysForYear } from '../src/holidays.js';

const iso = (value) => value.toISOString().slice(0, 10);

test('calculates Irish public holidays and substitute days', () => {
  const holidays = Object.fromEntries(holidaysForYear(2022).map(({ name, holiday }) => [name, iso(holiday)]));
  assert.equal(holidays["New Year's Day"], '2022-01-03');
  assert.equal(holidays['Easter Monday'], '2022-04-18');
  assert.equal(holidays['Christmas Day'], '2022-12-27');
  assert.equal(holidays["St Stephen's Day"], '2022-12-26');
  assert.equal(holidays['October Bank Holiday'], '2022-10-31');
  assert.equal(iso(holidaysForYear(2030).find((item) => item.name === "St Brigid's Day").holiday), '2030-02-01');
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
  assert.equal(unitedStates.find(({ name }) => name === 'Independence Day').holiday.getUTCDate(), 3);
  assert.ok(unitedStates.some(({ name }) => name === 'Thanksgiving'));
  const unitedKingdom = holidaysForYear(2026, 'GB');
  assert.ok(unitedKingdom.some(({ name }) => name === 'Spring Bank Holiday'));
  assert.equal(iso(unitedKingdom.find(({ name }) => name === 'Spring Bank Holiday').holiday), '2026-05-25');
});

test('detects countries from locale or timezone and otherwise defaults to Ireland', () => {
  assert.equal(detectCountryCode({ language: 'en-US' }), 'US');
  assert.equal(detectCountryCode({ locale: 'de-DE' }), 'DE');
  assert.equal(detectCountryCode({ timeZone: 'Australia/Sydney' }), 'AU');
  assert.equal(detectCountryCode({ language: 'xx-YY' }), 'IE');
  assert.ok(COUNTRIES.some(({ code }) => code === 'IE'));
});
