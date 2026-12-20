const gate = document.querySelector('#staff-form');
const pinInput = document.querySelector('#staff-pin');
const error = document.querySelector('#staff-error');
const board = document.querySelector('#board');
const list = document.querySelector('#order-list');
const count = document.querySelector('#order-count');
const refreshStatus = document.querySelector('#refresh-status');
const salesDate = document.querySelector('#sales-date');
const salesTotal = document.querySelector('#sales-total');
const salesCaption = document.querySelector('#sales-caption');
const salesOrders = document.querySelector('#sales-orders');
const salesCups = document.querySelector('#sales-cups');
const salesAverage = document.querySelector('#sales-average');
const periodNav = document.querySelector('#period-nav');
const previousPeriod = document.querySelector('#sales-prev');
const nextPeriod = document.querySelector('#sales-next');
const todayButton = document.querySelector('#sales-today');
const periodButtons = [...document.querySelectorAll('[data-period]')];
let salesPeriod = 'day';
let latestOrders = [];
const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
let staffPin = sessionStorage.getItem('grauer-grounds-staff-pin') || '';
let refreshTimer = null;
let previousArrivals = new Set();
const newlyArrived = new Set();
const justCompleted = new Set();

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function animateError(element) {
  element.classList.remove('error-pop');
  void element.offsetWidth;
  element.classList.add('error-pop');
}

function timeLabel(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

function coffeeLabel(order) {
  const type = order.creamType === 'oat' ? 'oat creamer' : order.creamType === 'dairy' ? 'dairy cream' :
    order.milk === 'almond' ? 'almond milk' : order.milk === 'regular' ? 'regular milk' : 'cream';
  const cream = order.cream === 'none' ? 'no creamer' : `${order.cream} ${type}`;
  const sweet = !order.sweetener ? '' : order.sweetener === 'none' ? ' · no sweetener' :
    ` · ${order.sweetAmount} ${order.sweetener === 'cane' ? 'raw cane sugar' : 'stevia'}`;
  return `${order.quantity} ${order.quantity === 1 ? 'cup' : 'cups'} · ${order.roast} roast · ${cream}${sweet}`;
}

function schoolClock(value = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(value).map(part => [part.type, part.value]));
  return { date: parts.year + '-' + parts.month + '-' + parts.day, minute: Number(parts.hour) * 60 + Number(parts.minute) };
}

function pickupMinute(time) {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time || '');
  return match ? (Number(match[1]) % 12 + (match[3] === 'PM' ? 12 : 0)) * 60 + Number(match[2]) : 1440;
}

function orderDay(order) {
  return order.orderDate || schoolClock(new Date(order.createdAt)).date;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function shiftDate(date, amount, unit) {
  const result = new Date(date);
  if (unit === 'month') {
    result.setDate(1);
    result.setMonth(result.getMonth() + amount);
  } else {
    result.setDate(result.getDate() + amount * (unit === 'week' ? 7 : 1));
  }
  return result;
}

function periodStart(date, period) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (period === 'week') result.setDate(result.getDate() - (result.getDay() + 6) % 7);
  if (period === 'month') result.setDate(1);
  return result;
}

function orderAmount(order) {
  return Number(order.totalPrice ?? Number(order.quantity || 0) * 5);
}

function groupRows(orders, key, labels) {
  const groups = new Map();
  for (const order of orders) {
    const label = labels[order[key]] || 'Not recorded';
    const group = groups.get(label) || { cups: 0, total: 0 };
    group.cups += Number(order.quantity || 0);
    group.total += orderAmount(order);
    groups.set(label, group);
  }
  return [...groups].sort((a, b) => b[1].total - a[1].total).map(([label, group]) =>
    `<div class="sales-group"><span>${escapeHtml(label)} <small>· ${group.cups} cups</small></span><strong>${money.format(group.total)}</strong></div>`
  ).join('') || '<p class="chart-empty">No pickups in this period.</p>';
}

function renderSales(orders) {
  const anchor = dateFromKey(salesDate.value || localDateKey(new Date()));
  const start = periodStart(anchor, salesPeriod);
  const end = salesPeriod === 'all' ? null : shiftDate(start, 1, salesPeriod);
  const pickedUp = orders.filter((order) => {
    if (order.status !== 'complete' || !order.completedAt) return false;
    const date = new Date(order.completedAt);
    return !Number.isNaN(date.getTime()) && (salesPeriod === 'all' || (date >= start && date < end));
  });
  const cups = pickedUp.reduce((sum, order) => sum + Number(order.quantity || 0), 0);
  const total = pickedUp.reduce((sum, order) => sum + orderAmount(order), 0);
  salesTotal.textContent = money.format(total);
  salesOrders.textContent = String(pickedUp.length);
  salesCups.textContent = String(cups);
  salesAverage.textContent = money.format(pickedUp.length ? total / pickedUp.length : 0);
  const paid = orders.filter(order => {
    if (!order.paidAt) return false;
    const date = new Date(order.paidAt);
    return salesPeriod === 'all' || (date >= start && date < end);
  }).reduce((sum, order) => sum + orderAmount(order), 0);
  const unpaid = pickedUp.filter(order => !order.paidAt).reduce((sum, order) => sum + orderAmount(order), 0);
  document.querySelector('#sales-paid').textContent = money.format(paid);
  document.querySelector('#sales-unpaid').textContent = money.format(unpaid);
  const formatDate = (date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const lastDay = end && shiftDate(end, -1, 'day');
  salesCaption.textContent = salesPeriod === 'all' ? 'All time' :
    salesPeriod === 'week' ? `${formatDate(start)} – ${formatDate(lastDay)}` :
    salesPeriod === 'month' ? start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : formatDate(start);
  periodNav.hidden = salesPeriod === 'all';
  nextPeriod.disabled = Boolean(end && end > new Date());
  todayButton.disabled = localDateKey(start) === localDateKey(periodStart(new Date(), salesPeriod));
  document.querySelector('#sales-roasts').innerHTML = groupRows(pickedUp, 'roast', { light: 'Light roast', dark: 'Dark roast' });
  const milkOrders = pickedUp.map((order) => ({ ...order, milkGroup: order.cream === 'none' ? 'none' : order.creamType || order.milk }));
  document.querySelector('#sales-milk').innerHTML = groupRows(milkOrders, 'milkGroup', { dairy: 'Dairy cream', oat: 'Oat creamer', regular: 'Regular milk', almond: 'Almond milk', none: 'No creamer' });

  const buckets = new Map();
  for (const order of pickedUp) {
    const date = new Date(order.completedAt);
    const key = salesPeriod === 'day' ? String(date.getHours()).padStart(2, '0') :
      salesPeriod === 'all' ? localDateKey(date).slice(0, 7) : localDateKey(date);
    buckets.set(key, (buckets.get(key) || 0) + orderAmount(order));
  }
  const chart = document.querySelector('#sales-chart');
  if (!buckets.size) {
    chart.innerHTML = '<p class="chart-empty">No pickups in this period.</p>';
    return;
  }
  const maximum = Math.max(...buckets.values(), 1);
  chart.innerHTML = [...buckets].sort((a, b) => a[0].localeCompare(b[0])).map(([key, amount]) => {
    const label = salesPeriod === 'day' ? `${key}:00` : salesPeriod === 'all' ?
      dateFromKey(`${key}-01`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) :
      dateFromKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `<div class="chart-row"><span>${escapeHtml(label)}</span><progress max="${maximum}" value="${amount}" aria-label="${escapeHtml(label)} sales"></progress><strong>${money.format(amount)}</strong></div>`;
  }).join('');
}

function renderOrders(orders) {
  latestOrders = orders;
  renderSales(orders);
  renderHistory();
  renderSlots(orders);
  const active = orders.filter((order) => order.status !== 'complete');
  const completed = orders.filter((order) => order.status === 'complete');
  active.sort((a, b) => orderDay(a).localeCompare(orderDay(b)) ||
    pickupMinute(a.arrivalTime) - pickupMinute(b.arrivalTime) || new Date(a.createdAt) - new Date(b.createdAt));
  const ordered = [...active, ...completed.slice(0, 12)];
  const clock = schoolClock();
  const feedback = orders.filter(order => order.feedback).sort((a, b) =>
    b.feedback.submittedAt.localeCompare(a.feedback.submittedAt));
  document.querySelector('#feedback-list').innerHTML = feedback.map(order =>
    `<article class="feedback-entry"><strong>${escapeHtml(order.name)} · ${order.feedback.rating}/5</strong><p>${escapeHtml(order.feedback.notes || 'No comments')}</p><small>${escapeHtml(new Date(order.feedback.submittedAt).toLocaleDateString())}</small></article>`
  ).join('') || '<p class="chart-empty">Feedback will appear here after pickup.</p>';
  count.textContent = `${active.length} active ${active.length === 1 ? 'order' : 'orders'}${completed.length ? ` · ${completed.length} picked up` : ''}`;

  if (!ordered.length) {
    list.innerHTML = '<div class="empty-state"><strong>All caught up.</strong>New coffee orders will show up here.</div>';
    return;
  }

  list.innerHTML = ordered.map((order) => {
    const arrived = order.status === 'arrived';
    const complete = order.status === 'complete';
    const vehicle = [order.color, order.vehicle].filter(Boolean).join(' ');
    const minutesAway = pickupMinute(order.arrivalTime) - clock.minute;
    const today = orderDay(order) === clock.date;
    const overdue = !complete && (orderDay(order) < clock.date || (today && minutesAway < 0));
    const upcoming = !complete && today && minutesAway >= 0 && minutesAway <= 10;
    const status = complete ? 'Delivered' : order.readyAt ? 'Ready' : arrived ? 'Here now' : 'To prepare';
    const statusClass = complete ? 'complete' : arrived ? 'arrived' : '';
    const arrivalNote = arrived && order.arrivedAt ? ` · Arrived ${timeLabel(order.arrivedAt)}` : '';
    const actions = [
      !complete && !order.readyAt && ['ready', 'Mark ready'],
      !complete && ['delivered', 'Mark delivered'],
      order.paidAt ? ['unpaid', 'Mark unpaid'] : ['paid', 'Mark paid'],
    ].filter(Boolean).map(([action, label]) =>
      `<button class="complete-button" type="button" data-order="${escapeHtml(order.id)}" data-action="${action}">${label}</button>`
    ).join('') + (complete ? `<a class="complete-button feedback-share" href="/?feedback=${encodeURIComponent(order.id)}" target="_blank" rel="noopener">Feedback link</a>` : '');
    const motionClass = newlyArrived.has(order.id) ? 'is-new-arrival' : justCompleted.has(order.id) ? 'is-complete-pulse' : '';
    return `<article class="staff-order ${arrived ? 'is-arrived' : ''} ${complete ? 'is-complete' : ''} ${upcoming ? 'is-upcoming' : ''} ${overdue ? 'is-overdue' : ''} ${motionClass}">
      <div><h2>${escapeHtml(order.name)} <span class="status-pill ${statusClass}">${status}</span></h2><div class="order-meta"><strong>${escapeHtml(order.arrivalTime || 'No pickup time')}</strong> · ${escapeHtml(orderDay(order))}${upcoming ? ' · Due soon' : overdue ? ' · Overdue' : ''}<br>Ordered ${timeLabel(order.createdAt)}${arrivalNote}</div></div>
      <div class="order-coffee"><strong>${escapeHtml(coffeeLabel(order))}</strong><br>$5 per cup · Total $${order.totalPrice ?? order.quantity * 5}<br><strong>${order.paidAt ? 'Paid' : 'Unpaid'}</strong>${vehicle ? `<br>Vehicle: ${escapeHtml(vehicle)}` : ''}${order.notes ? `<br>Notes: ${escapeHtml(order.notes)}` : ''}</div>
      <div class="order-actions">${actions}</div>
    </article>`;
  }).join('');

  list.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => updateOrder(button)));
  newlyArrived.clear();
  justCompleted.clear();
}

async function loadOrders() {
  try {
    const response = await fetch('/api/staff/orders', { headers: { 'X-Staff-Pin': staffPin }, cache: 'no-store' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not load the board.');
    const arrivals = new Set(result.orders.filter((order) => order.status === 'arrived').map((order) => order.id));
    const newArrival = [...arrivals].some((id) => !previousArrivals.has(id));
    for (const id of arrivals) if (!previousArrivals.has(id)) newlyArrived.add(id);
    if (newArrival && previousArrivals.size) document.title = '☕ Arrival · Pickup board';
    else document.title = 'Staff board | Grauer Grounds';
    previousArrivals = arrivals;
    renderOrders(result.orders);
    refreshStatus.textContent = `Updated ${timeLabel(new Date().toISOString())} · refreshes every 5 sec`;
  } catch (loadError) {
    refreshStatus.textContent = 'Not connected';
    if (loadError.message.includes('PIN')) {
      sessionStorage.removeItem('grauer-grounds-staff-pin');
      staffPin = '';
      board.hidden = true;
      gate.hidden = false;
    }
    error.textContent = loadError.message;
    error.hidden = false;
    animateError(error);
  }
}

async function updateOrder(button) {
  button.disabled = true;
  const label = button.textContent;
  button.textContent = 'Saving…';
  try {
    const response = await fetch(`/api/staff/orders/${encodeURIComponent(button.dataset.order)}/action`, {
      method: 'POST',
      headers: { 'X-Staff-Pin': staffPin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: button.dataset.action }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not update that order.');
    if (button.dataset.action === 'delivered') justCompleted.add(button.dataset.order);
    await loadOrders();
  } catch (updateError) {
    error.textContent = updateError.message;
    error.hidden = false;
    animateError(error);
    button.disabled = false;
    button.textContent = label;
  }
}

async function startBoard(pin) {
  staffPin = pin;
  error.hidden = true;
  await loadOrders();
  if (!staffPin) return;
  if (error.hidden) {
    sessionStorage.setItem('grauer-grounds-staff-pin', staffPin);
    gate.hidden = true;
    board.hidden = false;
    await loadDay();
    clearInterval(refreshTimer);
    refreshTimer = setInterval(loadOrders, 5000);
  }
}

const dayForm = document.querySelector('#day-form');
const dayDate = document.querySelector('#day-date');
const dayCutoff = document.querySelector('#day-cutoff');
const dayClosed = document.querySelector('#day-closed');
const dayMessage = document.querySelector('#day-message');
const dayResult = document.querySelector('#day-result');
dayDate.value = schoolClock().date;

async function loadDay() {
  dayResult.hidden = true;
  try {
    const response = await fetch('/api/staff/day?date=' + encodeURIComponent(dayDate.value), {
      headers: { 'X-Staff-Pin': staffPin }, cache: 'no-store',
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    dayCutoff.value = data.day.cutoff;
    dayClosed.checked = data.day.closed;
    dayMessage.value = data.day.message;
  } catch (error) {
    dayResult.textContent = error.message || 'Could not load daily settings.';
    dayResult.hidden = false;
  }
}

dayDate.addEventListener('change', loadDay);
dayForm.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const response = await fetch('/api/staff/day', {
      method: 'POST', headers: { 'X-Staff-Pin': staffPin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: dayDate.value, cutoff: dayCutoff.value,
        closed: dayClosed.checked, message: dayMessage.value }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save settings.');
    dayResult.textContent = 'Daily settings saved.';
  } catch (error) {
    dayResult.textContent = error.message || 'Could not save settings.';
  }
  dayResult.hidden = false;
});

gate.addEventListener('submit', async (event) => {
  event.preventDefault();
  await startBoard(pinInput.value.trim());
});

salesDate.value = localDateKey(new Date());
salesDate.max = localDateKey(new Date());
salesDate.addEventListener('change', () => {
  if (!salesDate.value || salesDate.value > salesDate.max) salesDate.value = localDateKey(new Date());
  renderSales(latestOrders);
});
periodButtons.forEach((button) => button.addEventListener('click', () => {
  salesPeriod = button.dataset.period;
  periodButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  renderSales(latestOrders);
}));
function movePeriod(direction) {
  const start = periodStart(dateFromKey(salesDate.value), salesPeriod);
  const next = shiftDate(start, direction, salesPeriod);
  salesDate.value = localDateKey(next > new Date() ? new Date() : next);
  renderSales(latestOrders);
}
previousPeriod.addEventListener('click', () => movePeriod(-1));
nextPeriod.addEventListener('click', () => movePeriod(1));
todayButton.addEventListener('click', () => {
  salesDate.value = localDateKey(new Date());
  renderSales(latestOrders);
});


const tabs = [...document.querySelectorAll('[data-tab]')];
function selectTab(tab) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById('panel-' + item.dataset.tab).hidden = !selected;
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
});

function renderSlots(orders) {
  const today = schoolClock().date;
  const slots = new Map();
  for (const order of orders) {
    if (order.status === 'complete' || orderDay(order) !== today) continue;
    const time = order.arrivalTime || 'No pickup time';
    const slot = slots.get(time) || { orders: 0, cups: 0 };
    slot.orders++;
    slot.cups += Number(order.quantity || 0);
    slots.set(time, slot);
  }
  document.querySelector('#slot-list').innerHTML = [...slots].sort((a, b) => pickupMinute(a[0]) - pickupMinute(b[0]))
    .map(([time, slot]) => '<div class="slot-chip"><strong>' + escapeHtml(time) + '</strong><span>' +
      slot.cups + (slot.cups === 1 ? ' cup' : ' cups') + ' · ' + slot.orders +
      (slot.orders === 1 ? ' order' : ' orders') + '</span></div>').join('') ||
    '<p class="chart-empty">No active cups due today.</p>';
}

const historyFields = ['search', 'date', 'cream', 'sweet', 'cups', 'payment', 'sort']
  .map(name => document.querySelector('#history-' + name));
const historyMore = document.querySelector('#history-more');
let historyLimit = 25;

function renderHistory() {
  const [search, date, cream, sweet, cups, payment, sort] = historyFields.map(field => field.value);
  const term = search.trim().toLowerCase();
  const matches = latestOrders.filter(order => {
    const creamType = order.cream === 'none' ? 'none' : order.creamType || 'legacy';
    return (!term || [order.name, order.notes, order.vehicle, order.color].join(' ').toLowerCase().includes(term)) &&
      (!date || orderDay(order) === date) && (!cream || creamType === cream) &&
      (!sweet || order.sweetener === sweet) && (!cups || Number(order.quantity) === Number(cups)) &&
      (!payment || (payment === 'paid') === Boolean(order.paidAt));
  });
  matches.sort((a, b) => {
    if (sort === 'cups') return Number(b.quantity) - Number(a.quantity) || b.createdAt.localeCompare(a.createdAt);
    if (sort === 'pickup') return orderDay(a).localeCompare(orderDay(b)) ||
      pickupMinute(a.arrivalTime) - pickupMinute(b.arrivalTime);
    return b.createdAt.localeCompare(a.createdAt);
  });
  document.querySelector('#history-count').textContent = matches.length + (matches.length === 1 ? ' matching order' : ' matching orders');
  document.querySelector('#history-list').innerHTML = matches.slice(0, historyLimit).map(order =>
    '<article class="history-card"><h3>' + escapeHtml(order.name) + ' · ' + Number(order.quantity) +
    (Number(order.quantity) === 1 ? ' cup' : ' cups') + '</h3><p>' + escapeHtml(coffeeLabel(order)) +
    '</p><p>' + escapeHtml(orderDay(order)) + ' · ' + escapeHtml(order.arrivalTime || 'No pickup time') +
    ' · ' + (order.status === 'complete' ? 'Delivered' : order.readyAt ? 'Ready' : 'Active') +
    ' · ' + (order.paidAt ? 'Paid' : 'Unpaid') + ' · $' + orderAmount(order) + '</p>' +
    (order.notes ? '<p>Notes: ' + escapeHtml(order.notes) + '</p>' : '') + '</article>'
  ).join('') || '<p class="chart-empty">No orders match these filters.</p>';
  historyMore.hidden = matches.length <= historyLimit;
}

historyFields.forEach(field => field.addEventListener('input', () => {
  historyLimit = 25;
  renderHistory();
}));
historyMore.addEventListener('click', () => {
  historyLimit += 25;
  renderHistory();
});

if (staffPin) startBoard(staffPin);
