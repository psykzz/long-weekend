const emailDateFormatter = new Intl.DateTimeFormat('en-IE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function createManagerEmail({ holidayName, start, end, leave = [], days }) {
  const range = emailDateFormatter.format(start) === emailDateFormatter.format(end)
    ? emailDateFormatter.format(start)
    : `${emailDateFormatter.format(start)} to ${emailDateFormatter.format(end)}`;
  const leaveText = leave.length
    ? `I would also like to request leave on ${leave.map((day) => emailDateFormatter.format(day)).join(', ')}.`
    : 'I would not need to take any additional leave for this break.';

  return `Subject: Leave request for ${holidayName}

Hi [Manager's Name],

I am planning to take time off from ${range}, in connection with the ${holidayName} public holiday.

${leaveText} This would give me ${days} consecutive days away.

Please let me know if these dates work or if you need any further information.

Kind regards,
[Your Name]`;
}
