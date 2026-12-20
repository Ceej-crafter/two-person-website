const form = document.querySelector('#order-form');
const formError = document.querySelector('#form-error');
const successView = document.querySelector('#success-view');
const arrivalSelect = document.querySelector('#arrival-time');
const quantitySelect = document.querySelector('#quantity');
const notice = document.querySelector('#ordering-notice');
const feedbackView = document.querySelector('#feedback-view');
const feedbackForm = document.querySelector('#feedback-form');
let activeOrder = null;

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
    group.querySelector('input').required = show;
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

async function loadAvailability() {
  const submit = form.querySelector('button[type="submit"]');
  try {
    const response = await fetch('/api/availability', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const state = await response.json();
    const previous = arrivalSelect.value;
    arrivalSelect.replaceChildren(new Option('Choose a time', ''));
    state.times.forEach(time => arrivalSelect.add(new Option(time, time)));
    if (state.times.includes(previous)) arrivalSelect.value = previous;
    notice.textContent = state.closed ? state.reason : 'Today’s orders close at ' + displayCutoff(state.cutoff) + '.';
    notice.hidden = false;
    notice.classList.toggle('is-closed', state.closed);
    form.hidden = state.closed;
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
    document.querySelector('#feedback-link').href = '/?feedback=' + encodeURIComponent(activeOrder.id);
    form.hidden = true;
    notice.hidden = true;
    document.querySelector('.panel-heading').hidden = true;
    successView.hidden = false;
  } catch (error) {
    formError.textContent = error.message || 'We couldn’t connect. Please try again.';
    formError.hidden = false;
    animateError(formError);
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
    const response = await fetch('/api/orders/' + encodeURIComponent(activeOrder.id) + '/arrived', { method: 'POST' });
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
if (feedbackId) {
  form.hidden = true;
  document.querySelector('.panel-heading').hidden = true;
  feedbackView.hidden = false;
  feedbackForm.addEventListener('submit', async event => {
    event.preventDefault();
    const result = document.querySelector('#feedback-result');
    const button = feedbackForm.querySelector('button');
    button.disabled = true;
    try {
      const response = await fetch('/api/orders/' + encodeURIComponent(feedbackId) + '/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(feedbackForm))),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Feedback could not be saved.');
      result.textContent = 'Thanks! Your feedback has been saved.';
      feedbackForm.reset();
    } catch (error) {
      result.textContent = error.message || 'Please try again.';
    } finally {
      result.hidden = false;
      button.disabled = false;
    }
  });
} else {
  loadAvailability();
  setInterval(() => { if (!activeOrder) loadAvailability(); }, 60000);
}
