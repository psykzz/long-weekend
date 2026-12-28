# Long Weekend

A small, static guide to upcoming public holidays and the time off that can turn them into a longer break. It uses the `date-holidays` package for public-holiday data, supports all 27 EU countries plus several existing countries, detects a likely country from your browser locale/timezone, defaults to Ireland, and lets you choose another supported country.

```sh
npm install
npm run dev
```

Run `npm test` for the date and calendar checks and `npm run build` to generate the static site in `dist/`. Deploy the contents of `dist/` to a static host.

To force a country for testing, add a `country` query parameter, for example `http://localhost:5173/?country=EE` or `http://localhost:5173/?country=Estonia`. The override takes priority over saved and detected countries.
You can also switch countries from the "MADE FOR" selector in the header. Choosing a country updates the page and its `country` query parameter.

Add an iCalendar (`.ics` or `.ical`) file using the calendar panel, drop it anywhere on the page, or paste a calendar URL anywhere on the page. A `webcal://` URL is requested over HTTPS. Calendar URLs must allow cross-origin browser requests; if a provider blocks them, download the file instead. Calendar contents are processed in the browser and are not saved or sent to an application server. Removing or refreshing the page clears the calendar.

The calendar overlay checks days with events across each suggested break, including recurring and all-day events, and prefers a less busy alternative where one is available. It is a planning aid, not a guarantee of availability. Timed events are shown in the browser's local time zone; calendars should include timezone definitions for named time zones. Public-holiday dates use the usual Irish observed bank-holiday dates, which can differ from an individual's statutory entitlement.
