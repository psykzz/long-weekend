import test from 'node:test';
import assert from 'node:assert/strict';
import { busyDays, parseCalendar } from '../src/calendar.js';
import { date } from '../src/holidays.js';

test('matches recurring and all-day events, respecting exceptions and free events', () => {
  const calendar = parseCalendar(`BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:weekly
DTSTART;VALUE=DATE:20260501
DTEND;VALUE=DATE:20260502
RRULE:FREQ=WEEKLY;COUNT=4
EXDATE;VALUE=DATE:20260508
END:VEVENT
BEGIN:VEVENT
UID:weekly
RECURRENCE-ID;VALUE=DATE:20260515
DTSTART;VALUE=DATE:20260516
DTEND;VALUE=DATE:20260517
END:VEVENT
BEGIN:VEVENT
UID:free
DTSTART;VALUE=DATE:20260502
DTEND;VALUE=DATE:20260503
TRANSP:TRANSPARENT
END:VEVENT
END:VCALENDAR`);
  const busy = busyDays(calendar, date(2026, 5, 1), date(2026, 5, 31));
  assert.deepEqual([...busy].sort(), [1, 16, 22].map((day) => date(2026, 5, day).getTime()).sort());
});

test('handles exclusive end dates and rejects non-calendar data', () => {
  const calendar = parseCalendar(`BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:holiday
DTSTART;VALUE=DATE:20261225
DTEND;VALUE=DATE:20261228
END:VEVENT
END:VCALENDAR`);
  assert.deepEqual([...busyDays(calendar, date(2026, 12, 24), date(2026, 12, 29))], [25, 26, 27].map((day) => date(2026, 12, day).getTime()));
  assert.throws(() => parseCalendar('not a calendar'));
});
