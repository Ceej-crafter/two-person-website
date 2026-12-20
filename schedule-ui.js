(function () {
  const times = ['8:00 AM', '8:05 AM', '8:10 AM', '8:15 AM', '8:20 AM', '8:25 AM', '8:30 AM', '8:35 AM', '8:40 AM'];
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const labels = { light: 'Light roast', dark: 'Dark roast', dairy: 'Dairy cream', oat: 'Oat creamer',
    cane: 'Raw cane sugar', stevia: 'Stevia' };

  function notice(message, element) {
    if (element) {
      element.classList.remove('error-pop');
      void element.offsetWidth;
      element.classList.add('error-pop');
    }
    let popup = document.querySelector('#notice-popup');
    if (!popup) {
      popup = document.createElement('div');
      popup.id = 'notice-popup';
      popup.className = 'notice-popup';
      popup.setAttribute('role', 'status');
      document.body.append(popup);
    }
    popup.textContent = message;
    popup.classList.add('visible');
    clearTimeout(notice.timer);
    notice.timer = setTimeout(() => popup.classList.remove('visible'), 3200);
  }

  function field(label, name, options) {
    return '<label class="field-block"><span class="field-label">' + label + '</span><select class="text-input" name="' + name + '">' +
      options.map(([value, title]) => '<option value="' + value + '">' + title + '</option>').join('') + '</select></label>';
  }

  function mount(container, getStock = () => null) {
    container.innerHTML = '<label class="field-block"><span class="field-label">Pickup name</span><input class="text-input" name="name" maxlength="50" required></label>' +
      '<div class="field-row schedule-fields">' +
      '<fieldset class="schedule-days"><legend class="field-label">Every week on</legend><div class="day-choices">' +
      days.slice(1, 6).map((day, i) => '<label><input type="checkbox" name="weekdays" value="' + (i + 1) + '"><span>' + day.slice(0, 3) + '</span></label>').join('') + '</div></fieldset>' +
      field('Pickup time', 'arrivalTime', times.map(time => [time, time])) +
      field('Roast', 'roast', [['light', 'Light roast'], ['dark', 'Dark roast']]) +
      field('Creamer amount', 'cream', [['none', 'None'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']]) +
      field('Creamer type', 'creamType', [['dairy', 'Dairy cream'], ['oat', 'Oat creamer']]) +
      field('Sweetener', 'sweetener', [['none', 'None'], ['cane', 'Raw cane sugar'], ['stevia', 'Stevia']]) +
      '<fieldset class="schedule-sweet-amount"><legend class="field-label">Sweetener amount</legend><div class="day-choices">' +
      [1, 2, 3].map(n => '<label><input type="radio" name="sweetAmount" value="' + n + '"><span>' + n + '</span></label>').join('') + '</div></fieldset>' +
      field('Cups', 'quantity', [1, 2, 3, 4].map(n => [n, String(n)])) +
      field('Vehicle type', 'vehicle', ['', 'Sedan', 'SUV', 'Minivan', 'Truck', 'Hatchback', 'Other'].map(v => [v, v || 'Choose type'])) +
      field('Vehicle color', 'color', ['', 'Black', 'White', 'Gray', 'Silver', 'Blue', 'Red', 'Green', 'Brown', 'Beige', 'Other'].map(v => [v, v || 'Choose color'])) +
      '</div><label class="field-block notes-label"><span class="field-label">Notes</span><textarea class="text-input notes-input" name="notes" maxlength="300" rows="2"></textarea></label>';
    const form = container.closest('form');
    form.grauerStock = getStock;
    form.addEventListener('change', () => sync(form));
    sync(form);
  }

  function sync(form) {
    const cream = form.elements.cream.value !== 'none';
    const sweet = form.elements.sweetener.value !== 'none';
    form.elements.creamType.closest('label').hidden = !cream;
    form.querySelector('.schedule-sweet-amount').hidden = !sweet;
    form.querySelectorAll('[name="sweetAmount"]').forEach(input => { input.required = sweet; input.disabled = !sweet; });
    if (!form.elements.creamType.value) form.elements.creamType.value = 'dairy';
    const stock = form.grauerStock?.() || {};
    for (const name of ['roast', 'creamType', 'sweetener']) {
      const select = form.elements[name];
      for (const option of select.options) {
        const unavailable = stock[option.value] === false;
        option.dataset.title ||= option.textContent;
        option.textContent = option.dataset.title + (unavailable ? ' · Out of stock' : '');
        option.disabled = unavailable && !option.selected;
      }
      select.closest('label').classList.toggle('out-of-stock', stock[select.value] === false);
    }
  }

  function read(form) {
    const value = Object.fromEntries(new FormData(form));
    value.weekdays = new FormData(form).getAll('weekdays').map(Number);
    value.quantity = Number(value.quantity);
    if (value.cream === 'none') value.creamType = '';
    if (value.sweetener === 'none') value.sweetAmount = 'none';
    return value;
  }

  function fill(form, values) {
    for (const [key, value] of Object.entries(values)) {
      if (key === 'weekdays' || key === 'weekday' || key === 'sweetAmount') continue;
      if (form.elements[key] && value !== null && value !== undefined) form.elements[key].value = String(value);
    }
    const weekdays = values.weekdays || [values.weekday];
    form.querySelectorAll('[name="weekdays"]').forEach(input => { input.checked = weekdays.includes(Number(input.value)); });
    form.elements.sweetAmount.value = ({ light: '1', medium: '2', heavy: '3' })[values.sweetAmount] || values.sweetAmount || '';
    sync(form);
  }

  function missing(value, stock) {
    if (!stock) return '';
    const items = [value.roast, value.cream !== 'none' && value.creamType, value.sweetener];
    const item = items.find(key => key && key !== 'none' && stock[key] === false);
    return item ? labels[item] + ' is out of stock today.' : '';
  }

  window.GrauerSchedules = { mount, read, fill, sync, missing, notice, days, times };
})();
