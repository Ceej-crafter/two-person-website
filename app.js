const form = document.querySelector('#order-form');
const formError = document.querySelector('#form-error');
const successView = document.querySelector('#success-view');
const arrivalSelect = document.querySelector('#arrival-time');
const quantitySelect = document.querySelector('#quantity');
const notice = document.querySelector('#ordering-notice');
const feedbackView = document.querySelector('#feedback-view');
const feedbackForm = document.querySelector('#feedback-form');
let activeOrder = null;
let features = { stock: {} };
const weeklyOpen = document.querySelector('#weekly-open');
const weeklyView = document.querySelector('#weekly-view');
const weeklyForm = document.querySelector('#weekly-form');
let currentSchedule = null;

function unavailableChoice(input) {
  if (['roast', 'creamType', 'sweetener'].includes(input.name) && features.stock?.[input.value] === false) {
    return GrauerSchedules.missing({
      roast: input.name === 'roast' ? input.value : '',
      cream: input.name === 'creamType' ? 'light' : 'none',
      creamType: input.name === 'creamType' ? input.value : '',
      sweetener: input.name === 'sweetener' ? input.value : 'none',
    }, features.stock);
  }
  if (input.name === 'cream' && input.value !== 'none' && features.stock?.dairy === false && features.stock?.oat === false) {
    return 'All creamers are out of stock today.';
  }
  return '';
}

function applyFeatures(next) {
  features = next;
  form.querySelectorAll('input[type="radio"]').forEach(input => {
    const missing = unavailableChoice(input);
    const label = input.closest('label');
    label?.classList.toggle('out-of-stock', Boolean(missing));
    input.setAttribute('aria-disabled', String(Boolean(missing)));
    input.disabled = Boolean(missing);
    if (label) label.title = missing || '';
    if (missing && input.checked) input.checked = false;
  });
  updateCards();
  weeklyOpen.hidden = !features.weeklyEnabled || Boolean(activeOrder) || !weeklyView.hidden;
  document.querySelector('#arrival-callout').hidden = !features.arrivalEnabled;
}

function selected(name) {
  return form.querySelector('input[name="' + name + '"]:checked')?.value;
}

function updateCards() {
  form.querySelectorAll('.choice-card, .cream-option').forEach(label => {
    label.classList.toggle('selected', Boolean(label.querySelector('input')?.checked));
  });
  for (const [id, show] of [
    ['milk-group', Boolean(selected('cream') && selected('cream') !== 'none')],
    ['sweet-group', Boolean(selected('sweetener') && selected('sweetener') !== 'none')],
  ]) {
    const group = document.getElementById(id);
    group.hidden = !show;
    group.disabled = !show;
    group.querySelectorAll('input').forEach(input => { input.required = show; });
    if (!show) group.querySelectorAll('input').forEach(input => { input.checked = false; });
  }
}

function price() {
  const total = Number(quantitySelect.value) * 5;
  document.querySelector('#price-summary').textContent = '$5 per cup · Total $' + total;
  form.querySelector('.primary-button span:first-child').textContent = 'Place order · $' + total;
}

function coffeeLabel(order) {
  const cream = order.cream === 'none' ? 'No creamer' :
    order.cream + ' ' + (order.creamType === 'oat' ? 'oat creamer' : 'dairy cream');
  const sweet = order.sweetener === 'none' ? 'No sweetener' :
    order.sweetAmount + ' ' + (order.sweetener === 'cane' ? 'raw cane sugar' : 'stevia');
  return order.quantity + (order.quantity === 1 ? ' cup' : ' cups') + ' · ' + order.roast + ' roast · ' + cream + ' · ' + sweet;
}

function animateError(element) {
  element.classList.remove('error-pop');
  void element.offsetWidth;
  element.classList.add('error-pop');
}

async function copyPageLink(link) {
  try {
    await navigator.clipboard.writeText(link.href);
    GrauerSchedules.notice('Link copied.');
  } catch {
    window.prompt('Copy this link to keep it:', link.href);
  }
}

document.querySelector('#copy-feedback-link').addEventListener('click', () => copyPageLink(document.querySelector('#feedback-link')));
document.querySelector('#copy-schedule-link').addEventListener('click', () => copyPageLink(document.querySelector('#weekly-manage-link')));

async function loadAvailability() {
  const submit = form.querySelector('button[type="submit"]');
  try {
    const response = await fetch('/api/availability', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const state = await response.json();
    applyFeatures(state.features);
    const previous = arrivalSelect.value;
    arrivalSelect.replaceChildren(new Option('Choose a time', ''));
    state.times.forEach(time => arrivalSelect.add(new Option(time, time)));
    if (state.times.includes(previous)) arrivalSelect.value = previous;
    notice.textContent = state.demoMode ? 'Demo mode · orders are for practice only.' :
      state.closed ? state.reason : 'Today’s orders close at ' + displayCutoff(state.cutoff) + ' Pacific.';
    notice.hidden = false;
    notice.classList.toggle('is-closed', state.closed);
    form.hidden = state.closed || !weeklyView.hidden || Boolean(activeOrder);
    submit.disabled = state.closed;
  } catch {
    notice.textContent = 'Ordering is temporarily unavailable. Please try again shortly.';
    notice.hidden = false;
    notice.classList.add('is-closed');
    form.hidden = true;
    submit.disabled = true;
  }
}

function displayCutoff(value) {
  const [hour, minute] = value.split(':').map(Number);
  return (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}

form.addEventListener('change', updateCards);
quantitySelect.addEventListener('change', price);
document.querySelector('#notes').addEventListener('input', event => {
  document.querySelector('#notes-count').textContent = event.target.value.length + ' / 300';
});
updateCards();
price();

form.addEventListener('submit', async event => {
  event.preventDefault();
  formError.hidden = true;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.querySelector('span:first-child').textContent = 'Sending order…';
  const details = Object.fromEntries(new FormData(form));
  if (!details.roast) {
    GrauerSchedules.notice('Choose an available roast.', form.querySelector('.roast-grid'));
    submit.disabled = false;
    price();
    return;
  }
  details.quantity = Number(details.quantity);
  details.sweetAmount = details.sweetener === 'none' ? 'none' : details.sweetAmount;
  try {
    const response = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(details),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Your order could not be sent.');
    activeOrder = result.order;
    document.querySelector('#success-name').textContent = activeOrder.name;
    const vehicle = [activeOrder.color, activeOrder.vehicle].filter(Boolean).join(' ');
    const summary = document.querySelector('#order-summary');
    summary.replaceChildren();
    for (const line of [coffeeLabel(activeOrder), 'Pickup ' + activeOrder.arrivalTime,
      '$5 per cup · Total $' + activeOrder.totalPrice, vehicle && 'Vehicle: ' + vehicle,
      activeOrder.notes && 'Notes: ' + activeOrder.notes].filter(Boolean)) {
      const row = document.createElement('div');
      row.textContent = line;
      summary.append(row);
    }
    document.querySelector('#feedback-link').href = '/?feedback=' + encodeURIComponent(activeOrder.id) + (activeOrder.demo ? '&demo=1' : '');
    document.querySelector('#success-copy').textContent = activeOrder.demo ? 'This practice order appears on the demo staff board.' : 'We’ve sent your order to the counter. Pay when you pick it up.';
    document.querySelector('#feedback-link').hidden = features.feedbackEnabled === false;
    document.querySelector('#copy-feedback-link').hidden = features.feedbackEnabled === false;
    document.querySelector('#feedback-prompt').hidden = features.feedbackEnabled === false;
    weeklyOpen.hidden = true;
    form.hidden = true;
    notice.hidden = true;
    document.querySelector('.panel-heading').hidden = true;
    successView.hidden = false;
  } catch (error) {
    formError.textContent = error.message || 'We couldn’t connect. Please try again.';
    formError.hidden = false;
    animateError(formError);
    GrauerSchedules.notice(error.message || 'Please try again.', submit);
    loadAvailability();
  } finally {
    submit.disabled = false;
    price();
  }
});

document.querySelector('#arrived-button').addEventListener('click', async event => {
  if (!activeOrder) return;
  const button = event.currentTarget;
  const result = document.querySelector('#arrival-result');
  button.disabled = true;
  result.hidden = true;
  try {
    const response = await fetch('/api/orders/' + encodeURIComponent(activeOrder.id) + '/arrived' + (activeOrder.demo ? '?demo=1' : ''), { method: 'POST' });
    if (!response.ok) throw new Error();
    result.textContent = 'Thanks! The team has been notified you’re here.';
    result.classList.remove('is-error');
    button.textContent = 'Sent ✓';
  } catch {
    result.textContent = 'Couldn’t notify the team. Please try again.';
    result.classList.add('is-error');
    button.disabled = false;
  }
  result.hidden = false;
});

document.querySelector('#new-order').addEventListener('click', () => {
  form.reset();
  updateCards();
  document.querySelector('#notes-count').textContent = '0 / 300';
  document.querySelector('.panel-heading').hidden = false;
  successView.hidden = true;
  document.querySelector('#arrival-result').hidden = true;
  document.querySelector('#arrived-button').disabled = false;
  document.querySelector('#arrived-button').textContent = 'I’m here';
  activeOrder = null;
  price();
  loadAvailability();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

const feedbackId = new URLSearchParams(location.search).get('feedback');
const scheduleId = new URLSearchParams(location.search).get('schedule');
let scheduleDemo = new URLSearchParams(location.search).get('demo') === '1';

function openWeekly() {
  if (!weeklyForm.dataset.mounted) {
    GrauerSchedules.mount(document.querySelector('#weekly-fields'), () => features.stock);
    weeklyForm.dataset.mounted = 'true';
  }
  form.hidden = true;
  notice.hidden = true;
  weeklyOpen.hidden = true;
  document.querySelector('.panel-heading').hidden = true;
  weeklyView.hidden = false;
}

function showSchedule(schedule) {
  currentSchedule = schedule;
  scheduleDemo = Boolean(schedule.demo);
  GrauerSchedules.fill(weeklyForm, schedule);
  document.querySelector('#weekly-manage').hidden = false;
  document.querySelector('#weekly-pause').textContent = schedule.active ? 'Pause schedule' : 'Resume schedule';
  const link = document.querySelector('#weekly-manage-link');
  link.href = '/?schedule=' + encodeURIComponent(schedule.id) + (scheduleDemo ? '&demo=1' : '');
  link.hidden = false;
  document.querySelector('#copy-schedule-link').hidden = false;
}

weeklyOpen.addEventListener('click', () => {
  openWeekly();
  scheduleDemo = Boolean(features.demoMode);
});
document.querySelector('#weekly-back').addEventListener('click', () => { location.href = '/'; });
weeklyForm.addEventListener('submit', async event => {
  event.preventDefault();
  const details = GrauerSchedules.read(weeklyForm);
  if (!details.weekdays.length) return GrauerSchedules.notice('Choose at least one weekday.', weeklyForm.querySelector('.schedule-days'));
  const missing = GrauerSchedules.missing(details, features.stock);
  if (missing) return GrauerSchedules.notice(missing, weeklyForm.querySelector('button[type="submit"]'));
  const result = document.querySelector('#weekly-result');
  const button = weeklyForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const url = currentSchedule ? '/api/schedules/' + encodeURIComponent(currentSchedule.id) + (scheduleDemo ? '?demo=1' : '') : '/api/schedules';
    const response = await fetch(url, { method: currentSchedule ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(details) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save the schedule.');
    showSchedule(data.schedule);
    history.replaceState(null, '', document.querySelector('#weekly-manage-link').href);
    result.textContent = 'Weekly schedule saved. Keep the management link for later.';
  } catch (error) {
    result.textContent = error.message;
    GrauerSchedules.notice(error.message, button);
  } finally {
    result.hidden = false;
    button.disabled = false;
  }
});
document.querySelector('#weekly-pause').addEventListener('click', async event => {
  if (!currentSchedule) return;
  try {
    const response = await fetch('/api/schedules/' + currentSchedule.id + (scheduleDemo ? '?demo=1' : ''), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !currentSchedule.active }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    showSchedule(data.schedule);
    GrauerSchedules.notice(data.schedule.active ? 'Schedule resumed.' : 'Schedule paused.');
  } catch (error) { GrauerSchedules.notice(error.message, event.currentTarget); }
});
document.querySelector('#weekly-delete').addEventListener('click', async event => {
  if (!currentSchedule || !confirm('Delete this weekly schedule? Existing orders will remain.')) return;
  try {
    const response = await fetch('/api/schedules/' + currentSchedule.id + (scheduleDemo ? '?demo=1' : ''), { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    location.href = '/';
  } catch (error) { GrauerSchedules.notice(error.message, event.currentTarget); }
});

async function loadSchedule() {
  openWeekly();
  try {
    const response = await fetch('/api/schedules/' + encodeURIComponent(scheduleId) + (scheduleDemo ? '?demo=1' : ''));
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    showSchedule(data.schedule);
  } catch (error) {
    weeklyForm.hidden = true;
    GrauerSchedules.notice(error.message);
  }
}
if (feedbackId) {
  form.hidden = true;
  document.querySelector('.panel-heading').hidden = true;
  feedbackView.hidden = false;
  fetch('/api/availability').then(response => response.json()).then(state => {
    if (state.features?.feedbackEnabled === false) {
      feedbackForm.hidden = true;
      const result = document.querySelector('#feedback-result');
      result.textContent = 'Feedback is currently paused.';
      result.hidden = false;
    }
  }).catch(() => {});
  feedbackForm.addEventListener('submit', async event => {
    event.preventDefault();
    const result = document.querySelector('#feedback-result');
    const button = feedbackForm.querySelector('button');
    button.disabled = true;
    try {
      const response = await fetch('/api/orders/' + encodeURIComponent(feedbackId) + '/feedback' + (scheduleDemo ? '?demo=1' : ''), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(feedbackForm))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Feedback could not be saved.');
      feedbackForm.reset();
      feedbackView.hidden = true;
      document.querySelector('#feedback-confirmation').hidden = false;
      document.body.classList.add('feedback-confirmed');
      document.querySelector('#feedback-confirmation-title').focus();
    } catch (error) {
      result.textContent = error.message || 'Please try again.';
      result.hidden = false;
      GrauerSchedules.notice(result.textContent, button);
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector('#more-feedback').addEventListener('click', () => {
    document.body.classList.remove('feedback-confirmed');
    document.querySelector('#feedback-confirmation').hidden = true;
    feedbackView.hidden = false;
    document.querySelector('#feedback-result').hidden = true;
    feedbackForm.querySelector('select').focus();
  });
} else if (scheduleId) {
  loadAvailability().then(loadSchedule);
} else {
  loadAvailability();
  setInterval(() => { if (!activeOrder) loadAvailability(); }, 60000);
}
