const ARRIVAL_TIMES = ['8:10 AM', '8:15 AM', '8:20 AM', '8:25 AM', '8:30 AM', '8:35 AM', '8:40 AM'];
const SCHOOL_ZONE = 'America/Los_Angeles';

function text(value, max = 80) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function schoolClock(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHOOL_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(now).map(part => [part.type, part.value]));
  return { date: parts.year + '-' + parts.month + '-' + parts.day,
    time: parts.hour + ':' + parts.minute, weekday: parts.weekday };
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value + 'T12:00:00Z')) &&
    new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
}

function minutes(time) {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time);
  return match ? (Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0)) * 60 + Number(match[2]) : -1;
}

function daySettings(input) {
  const date = text(input.date, 10);
  const cutoff = text(input.cutoff, 5);
  if (!validDate(date)) throw new Error('Choose a valid date.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(cutoff) || cutoff > '08:35') {
    throw new Error('Choose a cutoff at or before 8:35 AM.');
  }
  return { date, cutoff, closed: Boolean(input.closed), message: text(input.message, 160) };
}

function defaultDay(date) {
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  return { date, cutoff: '08:00', closed: weekday === 0 || weekday === 6, message: '' };
}

function availability(settings, now = new Date()) {
  const clock = schoolClock(now);
  const day = settings || defaultDay(clock.date);
  const [hour, minute] = clock.time.split(':').map(Number);
  const currentMinute = hour * 60 + minute;
  const cutoffMinute = Number(day.cutoff.slice(0, 2)) * 60 + Number(day.cutoff.slice(3));
  const times = ARRIVAL_TIMES.filter(time => minutes(time) >= currentMinute + 5);
  const closed = day.closed || currentMinute >= cutoffMinute || !times.length;
  const reason = day.closed ? (day.message || 'Ordering is closed today.') :
    closed ? 'Today’s ordering cutoff has passed.' : '';
  return { date: clock.date, cutoff: day.cutoff, closed, reason, times: closed ? [] : times };
}

function safeOrder(input) {
  const name = text(input.name, 50);
  const roast = text(input.roast, 12);
  const cream = text(input.cream, 12);
  const creamType = cream === 'none' ? '' : text(input.creamType, 12);
  const sweetener = text(input.sweetener, 12);
  const sweetAmount = text(input.sweetAmount, 12);
  const quantity = Number(input.quantity);
  const vehicle = text(input.vehicle, 20);
  const color = text(input.color, 20);
  const arrivalTime = text(input.arrivalTime, 20);
  const notes = text(input.notes, 300);
  if (!name) throw new Error('Add your name so we know who to look for.');
  if (!['light', 'dark'].includes(roast)) throw new Error('Choose a roast.');
  if (!['none', 'light', 'medium', 'heavy'].includes(cream)) throw new Error('Choose a creamer amount.');
  if (cream !== 'none' && !['dairy', 'oat'].includes(creamType)) throw new Error('Choose dairy cream or oat creamer.');
  if (!['none', 'cane', 'stevia'].includes(sweetener)) throw new Error('Choose a sweetener.');
  if (!['none', 'light', 'medium', 'heavy'].includes(sweetAmount) ||
      (sweetener === 'none') !== (sweetAmount === 'none')) throw new Error('Choose a sweetener amount.');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 4) throw new Error('Choose between 1 and 4 cups.');
  if (vehicle && !['Sedan', 'SUV', 'Minivan', 'Truck', 'Hatchback', 'Other'].includes(vehicle)) throw new Error('Choose a vehicle type from the list.');
  if (color && !['Black', 'White', 'Gray', 'Silver', 'Blue', 'Red', 'Green', 'Brown', 'Beige', 'Other'].includes(color)) throw new Error('Choose a vehicle color from the list.');
  if (!ARRIVAL_TIMES.includes(arrivalTime)) throw new Error('Choose a pickup time.');
  return { name, roast, cream, creamType, sweetener, sweetAmount, quantity, vehicle, color, arrivalTime, notes };
}

function feedbackDetails(input) {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Choose a rating from 1 to 5.');
  return { rating, notes: text(input.notes, 500), submittedAt: new Date().toISOString() };
}

module.exports = { ARRIVAL_TIMES, schoolClock, validDate, daySettings, defaultDay, availability, safeOrder, feedbackDetails };
