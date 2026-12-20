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
      field('Every week on', 'weekday', days.map((day, i) => [i, day])) +
      field('Pickup time', 'arrivalTime', times.map(time => [time, time])) +
      field('Roast', 'roast', [['light', 'Light roast'], ['dark', 'Dark roast']]) +
      field('Creamer amount', 'cream', [['none', 'None'], ['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']]) +
      field('Creamer type', 'creamType', [['dairy', 'Dairy cream'], ['oat', 'Oat creamer']]) +
      field('Sweetener', 'sweetener', [['none', 'None'], ['cane', 'Raw cane sugar'], ['stevia', 'Stevia']]) +
      field('Sweetener amount', 'sweetAmount', [['light', 'Light'], ['medium', 'Medium'], ['heavy', 'Heavy']]) +
      field('Cups', 'quantity', [1, 2, 3, 4].map(n => [n, String(n)])) +
      field('Vehicle type', 'vehicle', ['', 'Sedan', 'SUV', 'Minivan', 'Truck', 'Hatchback', 'Other'].map(v => [v, v || 'Choose type'])) +
      field('Vehicle color', 'color', ['', 'Black', 'White', 'Gray', 'Silver', 'Blue', 'Red', 'Green', 'Brown', 'Beige', 'Other'].map(v => [v, v || 'Choose color'])) +
      '</div><label class="field-block notes-label"><span class="field-label">Notes</span><textarea class="text-input notes-input" name="notes" maxlength="300" rows="2"></textarea></label>';
    const form = container.closest('form');
    form.addEventListener('change', event => {
      sync(form);
      const message = missing(read(form), getStock());
      if (message && event.target.matches('select')) notice(message, event.target);
    });
    sync(form);
  }

  function sync(form) {
    const cream = form.elements.cream.value !== 'none';
    const sweet = form.elements.sweetener.value !== 'none';
    form.elements.creamType.closest('label').hidden = !cream;
    form.elements.sweetAmount.closest('label').hidden = !sweet;
    if (!form.elements.creamType.value) form.elements.creamType.value = 'dairy';
    if (!form.elements.sweetAmount.value) form.elements.sweetAmount.value = 'light';
  }

  function read(form) {
    const value = Object.fromEntries(new FormData(form));
    value.weekday = Number(value.weekday);
    value.quantity = Number(value.quantity);
    if (value.cream === 'none') value.creamType = '';
    if (value.sweetener === 'none') value.sweetAmount = 'none';
    return value;
  }

  function fill(form, values) {
    for (const [key, value] of Object.entries(values)) {
      if (form.elements[key] && value !== null && value !== undefined) form.elements[key].value = String(value);
    }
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
