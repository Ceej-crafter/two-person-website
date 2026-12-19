const form = document.querySelector('#order-form');
const formError = document.querySelector('#form-error');
const successView = document.querySelector('#success-view');
const arrivalSelect = document.querySelector('#arrival-time');
const arrivedButton = document.querySelector('#arrived-button');
const arrivalResult = document.querySelector('#arrival-result');
const quantitySelect = document.querySelector('#quantity');
const priceSummary = document.querySelector('#price-summary');
const notesInput = document.querySelector('#notes');
const notesCount = document.querySelector('#notes-count');
const milkGroup = document.querySelector('#milk-group');
let activeOrder = null;

for (const time of ['8:10 AM', '8:15 AM', '8:20 AM', '8:25 AM', '8:30 AM', '8:35 AM', '8:40 AM']) {
  const option = document.createElement('option');
  option.value = time;
  option.textContent = time;
  arrivalSelect.append(option);
}

function setSelectedCards() {
  document.querySelectorAll('.choice-card, .cream-option').forEach((label) => {
    const input = label.querySelector('input');
    label.classList.toggle('selected', Boolean(input?.checked));
  });
}

function updateMilkChoice() {
  const amount = form.querySelector('input[name="cream"]:checked')?.value;
  const needsMilk = Boolean(amount && amount !== 'none');
  milkGroup.hidden = !needsMilk;
  milkGroup.disabled = !needsMilk;
  milkGroup.querySelector('input').required = needsMilk;
  if (!needsMilk) milkGroup.querySelectorAll('input').forEach((input) => { input.checked = false; });
  setSelectedCards();
}

form.querySelectorAll('input[name="cream"]').forEach((input) => input.addEventListener('change', updateMilkChoice));
updateMilkChoice();

document.querySelectorAll('.choice-card input, .cream-option input').forEach((input) => {
  input.addEventListener('change', setSelectedCards);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function coffeeLabel(order) {
  const cream = order.cream === 'none' ? 'no milk or cream' : `${order.cream} ${order.milk === 'almond' ? 'almond milk' : order.milk === 'regular' ? 'regular milk' : 'cream'}`;
  return `${order.quantity} ${order.quantity === 1 ? 'cup' : 'cups'} · ${order.roast} roast · ${cream}`;
}

function updatePrice() {
  const total = Number(quantitySelect.value) * 5;
  priceSummary.textContent = `$5 per cup · Total $${total}`;
  form.querySelector('.primary-button span:first-child').textContent = `Place order · $${total}`;
}

function animateError(element) {
  element.classList.remove('error-pop');
  void element.offsetWidth;
  element.classList.add('error-pop');
}

quantitySelect.addEventListener('change', updatePrice);
updatePrice();
notesInput.addEventListener('input', () => {
  notesCount.textContent = `${notesInput.value.length} / 300`;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.hidden = true;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.querySelector('span:first-child').textContent = 'Sending order…';
  const values = new FormData(form);
  const details = Object.fromEntries(values.entries());
  details.quantity = Number(details.quantity);

  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Your order could not be sent.');
    activeOrder = result.order;
    document.querySelector('#success-name').textContent = activeOrder.name;
    const vehicle = [activeOrder.color, activeOrder.vehicle].filter(Boolean).join(' ');
    const time = activeOrder.arrivalTime ? `Usually arrives around ${escapeHtml(activeOrder.arrivalTime)}.` : '';
    const price = activeOrder.totalPrice ?? activeOrder.quantity * 5;
    const notes = activeOrder.notes ? `<br>Notes: ${escapeHtml(activeOrder.notes)}` : '';
    document.querySelector('#order-summary').innerHTML = `<strong>Your coffee</strong><br>${escapeHtml(coffeeLabel(activeOrder))}<br>$5 per cup · Total $${price}${time ? `<br>${time}` : ''}${vehicle ? `<br>Looking for: ${escapeHtml(vehicle)}` : ''}${notes}`;
    form.hidden = true;
    document.querySelector('.panel-heading').hidden = true;
    successView.hidden = false;
  } catch (error) {
    formError.textContent = error.message || 'We couldn’t connect. Please try again.';
    formError.hidden = false;
    animateError(formError);
  } finally {
    submit.disabled = false;
    updatePrice();
  }
});

arrivedButton.addEventListener('click', async () => {
  if (!activeOrder) return;
  arrivedButton.disabled = true;
  arrivedButton.textContent = 'Sending…';
  arrivalResult.hidden = true;
  try {
    const response = await fetch(`/api/orders/${encodeURIComponent(activeOrder.id)}/arrived`, { method: 'POST' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'We couldn’t send that yet.');
    arrivalResult.textContent = 'Thanks! The team has been notified you’re here.';
    arrivalResult.classList.remove('is-error');
    arrivalResult.hidden = false;
    arrivedButton.textContent = 'Sent ✓';
  } catch (error) {
    arrivalResult.textContent = error.message || 'We couldn’t connect. Please try again.';
    arrivalResult.hidden = false;
    arrivalResult.classList.add('is-error');
    animateError(arrivalResult);
    arrivedButton.disabled = false;
    arrivedButton.textContent = 'Try again';
  }
});

document.querySelector('#new-order').addEventListener('click', () => {
  form.reset();
  updateMilkChoice();
  notesCount.textContent = '0 / 300';
  form.hidden = false;
  document.querySelector('.panel-heading').hidden = false;
  successView.hidden = true;
  arrivalResult.hidden = true;
  arrivalResult.classList.remove('is-error', 'error-pop');
  arrivedButton.disabled = false;
  arrivedButton.textContent = 'I’m here';
  activeOrder = null;
  updatePrice();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
