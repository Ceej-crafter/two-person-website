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
  const cream = order.cream === 'none' ? 'no milk or cream' : `${order.cream} ${order.milk === 'almond' ? 'almond milk' : order.milk === 'regular' ? 'regular milk' : 'cream'}`;
  return `${order.quantity} ${order.quantity === 1 ? 'cup' : 'cups'} · ${order.roast} roast · ${cream}`;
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
  const formatDate = (date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const lastDay = end && shiftDate(end, -1, 'day');
  salesCaption.textContent = salesPeriod === 'all' ? 'All time' :
    salesPeriod === 'week' ? `${formatDate(start)} – ${formatDate(lastDay)}` :
    salesPeriod === 'month' ? start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : formatDate(start);
  periodNav.hidden = salesPeriod === 'all';
  nextPeriod.disabled = Boolean(end && end > new Date());
  todayButton.disabled = localDateKey(start) === localDateKey(periodStart(new Date(), salesPeriod));
  document.querySelector('#sales-roasts').innerHTML = groupRows(pickedUp, 'roast', { light: 'Light roast', dark: 'Dark roast' });
  const milkOrders = pickedUp.map((order) => ({ ...order, milkGroup: order.cream === 'none' ? 'none' : order.milk }));
  document.querySelector('#sales-milk').innerHTML = groupRows(milkOrders, 'milkGroup', { regular: 'Regular milk', almond: 'Almond milk', none: 'No milk or cream' });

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
  const active = orders.filter((order) => order.status !== 'complete');
  const completed = orders.filter((order) => order.status === 'complete');
  active.sort((a, b) => Number(b.status === 'arrived') - Number(a.status === 'arrived') || new Date(a.createdAt) - new Date(b.createdAt));
  const ordered = [...active, ...completed.slice(0, 6)];
  count.textContent = `${active.length} active ${active.length === 1 ? 'order' : 'orders'}${completed.length ? ` · ${completed.length} picked up` : ''}`;

  if (!ordered.length) {
    list.innerHTML = '<div class="empty-state"><strong>All caught up.</strong>New coffee orders will show up here.</div>';
    return;
  }

  list.innerHTML = ordered.map((order) => {
    const arrived = order.status === 'arrived';
    const complete = order.status === 'complete';
    const vehicle = [order.color, order.vehicle].filter(Boolean).join(' ');
    const status = complete ? 'Picked up' : arrived ? 'Here now' : 'On the way';
    const statusClass = complete ? 'complete' : arrived ? 'arrived' : '';
    const arrivalNote = arrived && order.arrivedAt ? ` · Arrived ${timeLabel(order.arrivedAt)}` : '';
    const action = complete ? '' : `<button class="complete-button" type="button" data-complete="${escapeHtml(order.id)}">Mark picked up</button>`;
    const motionClass = newlyArrived.has(order.id) ? 'is-new-arrival' : justCompleted.has(order.id) ? 'is-complete-pulse' : '';
    return `<article class="staff-order ${arrived ? 'is-arrived' : ''} ${complete ? 'is-complete' : ''} ${motionClass}">
      <div><h2>${escapeHtml(order.name)} <span class="status-pill ${statusClass}">${status}</span></h2><div class="order-meta">Ordered ${timeLabel(order.createdAt)}${arrivalNote}<br>${escapeHtml(order.arrivalTime ? `Typical arrival ${order.arrivalTime}` : 'Arrival time not given')}</div></div>
      <div class="order-coffee"><strong>${escapeHtml(coffeeLabel(order))}</strong><br>$5 per cup · Total $${order.totalPrice ?? order.quantity * 5}${vehicle ? `<br>Vehicle: ${escapeHtml(vehicle)}` : ''}${order.notes ? `<br>Notes: ${escapeHtml(order.notes)}` : ''}</div>
      <div>${action}</div>
    </article>`;
  }).join('');

  list.querySelectorAll('[data-complete]').forEach((button) => button.addEventListener('click', () => markComplete(button.dataset.complete, button)));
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

async function markComplete(id, button) {
  button.disabled = true;
  button.textContent = 'Saving…';
  try {
    const response = await fetch(`/api/staff/orders/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      headers: { 'X-Staff-Pin': staffPin },
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not update that order.');
    justCompleted.add(id);
    await loadOrders();
  } catch (updateError) {
    error.textContent = updateError.message;
    error.hidden = false;
    animateError(error);
    button.disabled = false;
    button.textContent = 'Mark picked up';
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
    clearInterval(refreshTimer);
    refreshTimer = setInterval(loadOrders, 5000);
  }
}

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

if (staffPin) startBoard(staffPin);
