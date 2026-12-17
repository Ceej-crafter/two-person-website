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
  const cream = order.cream === 'none' ? 'no cream' : `${order.cream} cream`;
  return `${order.quantity} ${order.quantity === 1 ? 'cup' : 'cups'} · ${order.roast} roast · ${cream}`;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function renderSales(orders) {
  const selectedDay = salesDate.value || localDateKey(new Date());
  const pickedUp = orders.filter((order) => order.status === 'complete' && order.completedAt && localDateKey(new Date(order.completedAt)) === selectedDay);
  const cups = pickedUp.reduce((sum, order) => sum + Number(order.quantity || 0), 0);
  const total = pickedUp.reduce((sum, order) => sum + Number(order.totalPrice ?? (Number(order.quantity || 0) * 5)), 0);
  salesTotal.textContent = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(total);
  salesOrders.textContent = String(pickedUp.length);
  salesCups.textContent = String(cups);
  const today = localDateKey(new Date());
  salesCaption.textContent = selectedDay === today ? "Today's total" : new Date(`${selectedDay}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function renderOrders(orders) {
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
salesDate.addEventListener('change', loadOrders);

if (staffPin) startBoard(staffPin);
