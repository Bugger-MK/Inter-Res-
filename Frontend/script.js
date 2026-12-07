const openBtn = document.getElementById('get-started');
const loginDialog = document.getElementById('login-dialog');

openBtn.addEventListener('click', () => {
    loginDialog.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
});

loginDialog.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
});

// Close when the dimmed area outside the form is clicked.
// Tracking where the press started stops a text-selection drag
// that ends outside the form from closing it by accident.
let pressStartedOnBackdrop = false;

loginDialog.addEventListener('mousedown', (e) => {
    pressStartedOnBackdrop = e.target === loginDialog;
});

loginDialog.addEventListener('click', (e) => {
    if (pressStartedOnBackdrop && e.target === loginDialog) {
        loginDialog.close();
    }
});

/* Carousel */
const SLIDE_DELAY = 4000; // ms between automatic slides

const carousel = document.querySelector('.carousel');
const slides = carousel.querySelectorAll('.slide');
const dotsBox = carousel.querySelector('.carousel-dots');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let current = 0;
let timer;

const dots = [...slides].map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.addEventListener('click', () => { showSlide(i); startAuto(); });
    dotsBox.append(dot);
    return dot;
});

function showSlide(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === current));
    dots.forEach((d, n) => d.classList.toggle('is-active', n === current));
}

function startAuto() {
    stopAuto();
    if (!reducedMotion.matches) {
        timer = setInterval(() => showSlide(current + 1), SLIDE_DELAY);
    }
}

function stopAuto() {
    clearInterval(timer);
}

carousel.querySelector('.prev').addEventListener('click', () => { showSlide(current - 1); startAuto(); });
carousel.querySelector('.next').addEventListener('click', () => { showSlide(current + 1); startAuto(); });

// Pause while the visitor is hovering or using the carousel
carousel.addEventListener('mouseenter', stopAuto);
carousel.addEventListener('mouseleave', startAuto);
carousel.addEventListener('focusin', stopAuto);
carousel.addEventListener('focusout', startAuto);

showSlide(0);
startAuto();


/* Notifications: calendar + events list */
// Sample events: replace with your own. Dates are YYYY-MM-DD, times HH:MM.
const EVENTS = [
    { date: '2026-12-09', time: '09:00', title: 'Orientation Day' },
    { date: '2026-12-09', time: '14:00', title: 'Library Workshop' },
    { date: '2026-12-14', time: '08:00', title: 'Registration Opens' },
    { date: '2026-12-18', time: '17:00', title: 'End-of-Year Function' },
    { date: '2026-12-23', time: '12:00', title: 'Campus Closes for Holidays' },
    { date: '2027-01-11', time: '08:00', title: 'Campus Reopens' },
    { date: '2027-01-18', time: '09:00', title: 'First-Year Welcome' },
    { date: '2027-01-25', time: '08:00', title: 'Lectures Begin' },
].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (key) => new Date(`${key}T00:00:00`);
const fmt = (date, opts) => date.toLocaleDateString('en-ZA', opts);

const eventsByDate = {};
for (const ev of EVENTS) (eventsByDate[ev.date] ??= []).push(ev);

const todayKey = toKey(new Date());
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();
let selectedKey = todayKey;

const calTitle = document.getElementById('cal-title');
const calDays = document.getElementById('cal-days');
const dayEvents = document.getElementById('day-events');
const eventsTitle = document.getElementById('events-title');
const eventsList = document.getElementById('events-list');

function renderCalendar() {
    calTitle.textContent = fmt(new Date(viewYear, viewMonth, 1), { month: 'long', year: 'numeric' });
    calDays.replaceChildren();

    const offset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // weeks start on Monday
    const total = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < offset; i++) calDays.append(document.createElement('span'));

    for (let d = 1; d <= total; d++) {
        const date = new Date(viewYear, viewMonth, d);
        const key = toKey(date);
        const count = eventsByDate[key]?.length ?? 0;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';
        btn.textContent = d;
        btn.dataset.date = key;
        btn.setAttribute('aria-pressed', key === selectedKey);
        btn.setAttribute('aria-label',
            fmt(date, { day: 'numeric', month: 'long' }) +
            (count ? `, ${count} event${count > 1 ? 's' : ''}` : ''));

        btn.classList.toggle('is-today', key === todayKey);
        btn.classList.toggle('is-selected', key === selectedKey);
        btn.classList.toggle('has-event', count > 0);
        calDays.append(btn);
    }
}

function renderDayEvents() {
    const heading = document.createElement('h4');
    heading.textContent = fmt(parseKey(selectedKey), { weekday: 'long', day: 'numeric', month: 'long' });

    const events = eventsByDate[selectedKey] ?? [];
    let body;
    if (events.length) {
        body = document.createElement('ul');
        for (const ev of events) {
            const li = document.createElement('li');
            li.textContent = `${ev.time} · ${ev.title}`;
            body.append(li);
        }
    } else {
        body = document.createElement('p');
        body.textContent = 'No events on this day.';
    }
    dayEvents.replaceChildren(heading, body);
}

function buildEventItem(ev) {
    const date = parseKey(ev.date);

    const day = document.createElement('strong');
    day.textContent = date.getDate();
    const month = document.createElement('span');
    month.textContent = fmt(date, { month: 'short' });
    const badge = document.createElement('div');
    badge.className = 'event-date';
    badge.append(day, month);

    const name = document.createElement('p');
    name.textContent = ev.title;
    const time = document.createElement('small');
    time.textContent = ev.time;
    const info = document.createElement('div');
    info.append(name, time);

    const li = document.createElement('li');
    li.append(badge, info);
    return li;
}

// Lists events from the first day of the shown month to the end of the next month
function renderEventsList() {
    const first = new Date(viewYear, viewMonth, 1);
    const next = new Date(viewYear, viewMonth + 1, 1);
    const start = toKey(first);
    const end = toKey(new Date(viewYear, viewMonth + 2, 1));

    eventsTitle.textContent =
        `Events: ${fmt(first, { month: 'long', year: 'numeric' })} – ${fmt(next, { month: 'long', year: 'numeric' })}`;

    const items = EVENTS.filter((ev) => ev.date >= start && ev.date < end).map(buildEventItem);
    if (!items.length) {
        const empty = document.createElement('li');
        empty.textContent = 'No events scheduled.';
        items.push(empty);
    }
    eventsList.replaceChildren(...items);
}

function changeMonth(step) {
    const d = new Date(viewYear, viewMonth + step, 1);
    viewYear = d.getFullYear();
    viewMonth = d.getMonth();
    renderCalendar();
    renderEventsList();
}

document.getElementById('cal-prev').addEventListener('click', () => changeMonth(-1));
document.getElementById('cal-next').addEventListener('click', () => changeMonth(1));

calDays.addEventListener('click', (e) => {
    const btn = e.target.closest('.cal-day');
    if (!btn) return;
    selectedKey = btn.dataset.date;
    calDays.querySelectorAll('.cal-day').forEach((b) => {
        b.classList.toggle('is-selected', b === btn);
        b.setAttribute('aria-pressed', b === btn);
    });
    renderDayEvents();
});

renderCalendar();
renderDayEvents();
renderEventsList();