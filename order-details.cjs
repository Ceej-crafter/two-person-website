const ARRIVAL_TIMES = ['8:00 AM', '8:05 AM', '8:10 AM', '8:15 AM', '8:20 AM', '8:25 AM', '8:30 AM', '8:35 AM', '8:40 AM'];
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

function validTime(value) {
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value) && value <= '08:40';
}

function daySettings(input) {
  const date = text(input.date, 10);
  const opens = text(input.opens || '00:00', 5);
  const cutoff = text(input.cutoff, 5);
  if (!validDate(date)) throw new Error('Choose a valid date.');
  if (!validTime(opens) || !validTime(cutoff) || opens >= cutoff) {
    throw new Error('Choose opening and closing times in order, ending by 8:40 AM.');
  }
  return { date, opens, cutoff, closed: Boolean(input.closed), message: text(input.message, 160) };
}

function defaultDay(date, features = defaultSettings()) {
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  return { date, opens: features.defaultOpens, cutoff: features.defaultCutoff, closed: weekday === 0 || weekday === 6, message: '' };
}

function defaultSettings() {
  return { orderingEnabled: true, weeklyEnabled: true, feedbackEnabled: true, arrivalEnabled: true, demoMode: false,
    defaultOpens: '00:00', defaultCutoff: '08:40',
    stock: { light: true, dark: true, dairy: true, oat: true, cane: true, stevia: true } };
}

function featureSettings(input) {
  const defaults = defaultSettings();
  const result = Object.fromEntries(Object.keys(defaults).filter(key => typeof defaults[key] === 'boolean')
    .map(key => [key, typeof input[key] === 'boolean' ? input[key] : defaults[key]]));
  result.defaultOpens = input.defaultOpens || defaults.defaultOpens;
  result.defaultCutoff = input.defaultCutoff || defaults.defaultCutoff;
  if (!validTime(result.defaultOpens) || !validTime(result.defaultCutoff) || result.defaultOpens >= result.defaultCutoff) {
    throw new Error('Choose opening and closing times in order, ending by 8:40 AM.');
  }
  result.stock = Object.fromEntries(Object.keys(defaults.stock)
    .map(key => [key, typeof input.stock?.[key] === 'boolean' ? input.stock[key] : true]));
  return result;
}

function unavailableItem(order, features) {
  const labels = { light: 'Light roast', dark: 'Dark roast', dairy: 'Dairy cream', oat: 'Oat creamer',
    cane: 'Raw cane sugar', stevia: 'Stevia' };
  const items = [order.roast, order.cream !== 'none' && order.creamType, order.sweetener];
  const missing = items.find(item => item && item !== 'none' && features.stock[item] === false);
  return missing ? labels[missing] + ' is out of stock today.' : '';
}

function availability(settings, now = new Date(), features = defaultSettings()) {
  const clock = schoolClock(now);
  const day = settings || defaultDay(clock.date, features);
  const opens = day.opens || '00:00';
  const cutoff = day.cutoff > '08:40' ? '08:40' : day.cutoff;
  const [hour, minute] = clock.time.split(':').map(Number);
  const currentMinute = hour * 60 + minute;
  const times = features.demoMode ? ARRIVAL_TIMES : ARRIVAL_TIMES.filter(time => minutes(time) > currentMinute);
  let reason = '';
  if (!features.demoMode) {
    if (!features.orderingEnabled) reason = 'Ordering is paused.';
    else if (day.closed) reason = day.message || 'Ordering is closed today.';
    else if (clock.time < opens) reason = 'Ordering opens at ' + opens + ' Pacific.';
    else if (clock.time >= cutoff || !times.length) reason = 'Today’s ordering cutoff has passed.';
  }
  return { date: clock.date, opens, cutoff, closed: Boolean(reason), reason, times: reason ? [] : times,
    features, demoMode: features.demoMode };
}

function safeOrder(input) {
  const name = text(input.name, 50);
  const roast = text(input.roast, 12);
  const cream = text(input.cream, 12);
  const creamType = cream === 'none' ? '' : text(input.creamType, 12);
  const sweetener = text(input.sweetener, 12);
  const rawSweetAmount = text(input.sweetAmount, 12);
  const sweetAmount = ({ light: '1', medium: '2', heavy: '3' })[rawSweetAmount] || rawSweetAmount;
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
  if (!['none', '1', '2', '3'].includes(sweetAmount) ||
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

function scheduleDetails(input) {
  const details = safeOrder(input);
  const selected = Array.isArray(input.weekdays) ? input.weekdays : [input.weekday];
  const weekdays = [...new Set(selected.map(Number))].sort((a, b) => a - b);
  if (!weekdays.length || weekdays.some(day => !Number.isInteger(day) || day < 1 || day > 5)) {
    throw new Error('Choose at least one weekday, Monday through Friday.');
  }
  return { ...details, weekdays, active: input.active !== false };
}

module.exports = { ARRIVAL_TIMES, schoolClock, validDate, daySettings, defaultDay, defaultSettings,
  featureSettings, unavailableItem, availability, safeOrder, scheduleDetails, feedbackDetails };
