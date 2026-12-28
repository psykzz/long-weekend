import './style.css';
import { addDays, COUNTRIES, countryCodeFromSearch, date, detectCountryCode, getBreak, googleTranslateUrl, holidaysForYear, today, translationForCountry } from './holidays.js';
import { busyDays, parseCalendar } from './calendar.js';
import { createManagerEmail } from './email.js';

const list = document.querySelector('#holiday-list');
const status = document.querySelector('#calendar-status');
const removeButton = document.querySelector('#remove-calendar');
const urlInput = document.querySelector('#calendar-url');
const fileInput = document.querySelector('#calendar-file');
const overlay = document.querySelector('#drop-overlay');
const countrySelect = document.querySelector('#country-select');
const countryFooter = document.querySelector('#country-footer');
const translatePage = document.querySelector('#translate-page');
const holidayDescription = document.querySelector('#holiday-description');
const formatter = new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const weekdayFormatter = new Intl.DateTimeFormat('en-IE', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFormatter = new Intl.DateTimeFormat('en-IE', { month: 'short', timeZone: 'UTC' });
let lastYear = today().getUTCFullYear() - 1;
let calendar = null;
let calendarName = '';
let requestId = 0;
let dragDepth = 0;
let selectedCountry = 'IE';

function countryName(code) {
  return COUNTRIES.find((country) => country.code === code)?.name || 'Ireland';
}

function updateTranslationOffer(code) {
  if (!translatePage) return;
  const translation = translationForCountry(code);
  if (!translation) {
    translatePage.hidden = true;
    translatePage.removeAttribute('href');
    return;
  }
  translatePage.hidden = false;
  translatePage.href = googleTranslateUrl(code, location.href);
  translatePage.textContent = `Translate to ${translation.name} ↗`;
  translatePage.setAttribute('aria-label', `Translate this page to ${translation.name}`);
}

function savedCountry() {
  try {
    const saved = localStorage.getItem('long-weekend-country');
    if (COUNTRIES.some((country) => country.code === saved)) return saved;
  } catch {}
  return null;
}

selectedCountry = countryCodeFromSearch(location.search) || savedCountry() || detectCountryCode({
  language: navigator.language,
  languages: navigator.languages,
});
updateTranslationOffer(selectedCountry);

function formatRange(start, end) {
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Copy is not supported by this browser.');
}

async function copyManagerEmail(button, message) {
  try {
    await copyText(message);
    button.classList.add('copied');
    button.textContent = 'Email copied ✓';
    window.setTimeout(() => {
      button.classList.remove('copied');
      button.innerHTML = 'Copy email to manager <span>⧉</span>';
    }, 1800);
  } catch {
    button.textContent = 'Could not copy — please try again';
  }
}

function render() {
  const current = today();
  const firstYear = current.getUTCFullYear();
  const holidays = [];
  for (let year = firstYear; year <= lastYear; year++) holidays.push(...holidaysForYear(year, selectedCountry));
  const allDates = [...holidaysForYear(firstYear - 1, selectedCountry), ...holidays, ...holidaysForYear(lastYear + 1, selectedCountry)].map((item) => item.holiday);
  const name = countryName(selectedCountry);
  countryFooter.textContent = `${name.toUpperCase()}, WITH LOVE ♡`;
  holidayDescription.textContent = `${name} public holidays, with a little extra time off already figured out.`;
  let busy = null;
  if (calendar) {
    try {
      busy = busyDays(calendar, date(firstYear, 1, 1), date(lastYear + 1, 1, 10));
      status.textContent = `${calendarName} added. Check your plans before booking.`;
    } catch (error) {
      status.textContent = `Couldn't check this calendar: ${error.message}`;
    }
  }
  list.replaceChildren();
  let displayedYear = 0;
  for (const item of holidays.filter(({ holiday }) => holiday >= current)) {
    const year = item.holiday.getUTCFullYear();
    if (year !== displayedYear) {
      displayedYear = year;
      const heading = document.createElement('div');
      heading.className = 'year-heading';
      heading.innerHTML = `<span>${year}</span><div></div><small>THE YEAR OF MORE YOU TIME</small>`;
      list.append(heading);
    }
    const trip = getBreak(item.holiday, allDates, busy, current);
    const conflicts = trip.conflicts;
    const leave = trip.leave.length ? trip.leave.map((day) => weekdayFormatter.format(day)).join(', ') : 'No extra days needed';
    const card = document.createElement('article');
    card.className = 'holiday-card';
    card.innerHTML = `
      <div class="date-tile"><span>${monthFormatter.format(item.holiday)}</span><strong>${item.holiday.getUTCDate()}</strong><small>${year}</small></div>
      <div class="card-main"><div class="card-top"><span class="card-label">PUBLIC HOLIDAY</span><span class="card-arrow">↗</span></div>
        <h3>${item.name}</h3><div class="holiday-date">${weekdayFormatter.format(item.holiday)} <span>·</span> ${name}</div>
        <div class="card-divider"></div>
        <div class="trip-details"><div><span class="detail-label">YOUR LONG WEEKEND</span><strong>${formatRange(trip.start, trip.end)}</strong></div><div><span class="detail-label">TAKE OFF</span><strong>${leave}</strong></div><div class="days-pill">${trip.days} days <span>✳</span></div></div>
        <button class="copy-email" type="button" aria-label="Copy email to manager for ${item.name}">Copy email to manager <span>⧉</span></button>
        ${busy ? `<div class="availability ${conflicts ? 'has-conflict' : ''}">${conflicts ? `● &nbsp; Plans on ${conflicts} ${conflicts === 1 ? 'day' : 'days'} of this break` : '✳ &nbsp; No calendar conflicts found'}</div>` : ''}
      </div>`;
    card.querySelector('.copy-email').addEventListener('click', (event) => {
      const message = createManagerEmail({
        holidayName: item.name,
        start: trip.start,
        end: trip.end,
        leave: trip.leave,
        days: trip.days,
      });
      copyManagerEmail(event.currentTarget, message);
    });
    list.append(card);
  }
}

function loadMore() {
  lastYear++;
  render();
}

async function useText(text, name, id) {
  try {
    const parsed = parseCalendar(text);
    busyDays(parsed, today(), addDays(today(), 370));
    if (id !== requestId) return;
    calendar = parsed;
    calendarName = name;
    removeButton.hidden = false;
    render();
  } catch {
    if (id === requestId) status.textContent = 'Could not read that calendar. Please check the file and try again.';
  }
}

async function useFile(file) {
  const id = ++requestId;
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    status.textContent = 'Please choose a calendar smaller than 5 MB.';
    return;
  }
  status.textContent = 'Reading your calendar…';
  try {
    await useText(await file.text(), file.name, id);
  } catch {
    if (id === requestId) status.textContent = 'Could not read that file. Please try again.';
  }
}

async function useUrl(value) {
  const id = ++requestId;
  let url;
  try {
    url = new URL(value.replace(/^webcal:/i, 'https:'));
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error();
  } catch {
    status.textContent = 'Please enter a valid http, https, or webcal calendar URL.';
    return;
  }
  status.textContent = 'Loading your calendar…';
  try {
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error();
    const length = Number(response.headers.get('content-length'));
    if (length > 5 * 1024 * 1024) throw new Error();
    const text = await response.text();
    if (text.length > 5 * 1024 * 1024) throw new Error();
    await useText(text, 'Calendar', id);
  } catch {
    if (id === requestId) status.textContent = 'Could not load that link. The provider may block browser access; try downloading an .ics file instead.';
  }
}

COUNTRIES.forEach((country) => {
  const option = document.createElement('option');
  option.value = country.code;
  option.textContent = country.name;
  countrySelect.append(option);
});
countrySelect.value = selectedCountry;
document.documentElement.dataset.country = selectedCountry;
countrySelect.addEventListener('change', () => {
  selectedCountry = countrySelect.value;
  try { localStorage.setItem('long-weekend-country', selectedCountry); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('country', selectedCountry);
  history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  lastYear = today().getUTCFullYear() - 1;
  loadMore();
  loadMore();
  document.documentElement.dataset.country = selectedCountry;
  updateTranslationOffer(selectedCountry);
});

document.querySelector('#load-more').addEventListener('click', loadMore);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) loadMore();
  }, { rootMargin: '400px' });
  observer.observe(document.querySelector('#load-more-trigger'));
}
document.querySelector('#choose-calendar').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => { if (fileInput.files[0]) useFile(fileInput.files[0]); fileInput.value = ''; });
document.querySelector('#calendar-form').addEventListener('submit', (event) => { event.preventDefault(); useUrl(urlInput.value.trim()); });
removeButton.addEventListener('click', () => { requestId++; calendar = null; calendarName = ''; status.textContent = ''; urlInput.value = ''; removeButton.hidden = true; render(); });
document.addEventListener('paste', (event) => {
  const text = event.clipboardData?.getData('text/plain').trim();
  if (!text) return;
  if (/^BEGIN:VCALENDAR/i.test(text)) { event.preventDefault(); useText(text, 'Pasted calendar', ++requestId); }
  else if (/^(https?:|webcal:)/i.test(text) && event.target !== urlInput) { event.preventDefault(); useUrl(text); }
});
document.addEventListener('dragenter', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragDepth++;
  overlay.hidden = false;
});
document.addEventListener('dragover', (event) => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault(); });
document.addEventListener('dragleave', (event) => { if (event.dataTransfer?.types.includes('Files') && --dragDepth <= 0) { dragDepth = 0; overlay.hidden = true; } });
document.addEventListener('drop', (event) => {
  if (!event.dataTransfer?.files.length) return;
  event.preventDefault();
  dragDepth = 0;
  overlay.hidden = true;
  useFile(event.dataTransfer.files[0]);
});

loadMore();
loadMore();
