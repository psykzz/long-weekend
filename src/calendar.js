import ICAL from 'ical.js';
import { addDays, date } from './holidays.js';

function isBusy(event) {
  const component = event.component;
  return String(component.getFirstPropertyValue('status') || '').toUpperCase() !== 'CANCELLED'
    && String(component.getFirstPropertyValue('transp') || '').toUpperCase() !== 'TRANSPARENT';
}

function civilDay(time, isEnd = false) {
  if (time.isDate) {
    const day = date(time.year, time.month, time.day);
    return isEnd ? addDays(day, -1) : day;
  }
  const value = time.toJSDate();
  if (isEnd) value.setMilliseconds(value.getMilliseconds() - 1);
  return date(value.getFullYear(), value.getMonth() + 1, value.getDate());
}

export function parseCalendar(text) {
  const component = new ICAL.Component(ICAL.parse(text));
  if (component.name !== 'vcalendar') throw new Error('Please choose a valid iCalendar file.');
  ICAL.TimezoneService.reset();
  component.getAllSubcomponents('vtimezone').forEach((zone) => ICAL.TimezoneService.register(zone));
  const components = component.getAllSubcomponents('vevent');
  const exceptions = components.filter((item) => item.hasProperty('recurrence-id'));
  const events = components.filter((item) => !item.hasProperty('recurrence-id')).map((item) => {
    const uid = item.getFirstPropertyValue('uid');
    return new ICAL.Event(item, { exceptions: exceptions.filter((exception) => uid && exception.getFirstPropertyValue('uid') === uid) });
  });
  return { events, exceptions: exceptions.map((item) => new ICAL.Event(item)) };
}

export function busyDays(calendar, from, to) {
  const days = new Set();
  function addEvent(event, start, end) {
    if (!isBusy(event) || !start || !end) return;
    const first = civilDay(start);
    let last = civilDay(end, true);
    if (last < first) last = first;
    for (let day = first < from ? from : first; day <= last && day <= to; day = addDays(day, 1)) {
      days.add(day.getTime());
    }
  }
  for (const event of calendar.events) {
    if (!event.startDate) continue;
    if (!event.isRecurring()) {
      addEvent(event, event.startDate, event.endDate);
      continue;
    }
    const iterator = event.iterator();
    let occurrence;
    let count = 0;
    while ((occurrence = iterator.next())) {
      if (++count > 100000) throw new Error('This calendar has too many recurring events to display.');
      if (civilDay(occurrence) > addDays(to, 2)) break;
      const details = event.getOccurrenceDetails(occurrence);
      addEvent(details.item, details.startDate, details.endDate);
    }
  }
  for (const event of calendar.exceptions) {
    if (event.startDate) addEvent(event, event.startDate, event.endDate);
  }
  return days;
}
