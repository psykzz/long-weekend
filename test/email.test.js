import test from 'node:test';
import assert from 'node:assert/strict';
import { createManagerEmail } from '../src/email.js';
import { date } from '../src/holidays.js';

test('creates a professional manager email with requested leave dates', () => {
  const message = createManagerEmail({
    holidayName: 'St Patrick\'s Day',
    start: date(2026, 3, 14),
    end: date(2026, 3, 17),
    leave: [date(2026, 3, 16)],
    days: 4,
  });
  assert.match(message, /^Subject: Leave request for St Patrick's Day/);
  assert.match(message, /Hi \[Manager's Name\]/);
  assert.match(message, /Monday, 16 March 2026/);
  assert.match(message, /4 consecutive days away/);
  assert.match(message, /Kind regards,\n\[Your Name\]$/);
});

test('creates an email when no additional leave is needed', () => {
  const message = createManagerEmail({
    holidayName: 'Christmas Day',
    start: date(2026, 12, 25),
    end: date(2026, 12, 27),
    leave: [],
    days: 3,
  });
  assert.match(message, /would not need to take any additional leave/);
});
